# Unix32 日志方案（LOGGING_zh.md）

> 目标：所有关键动作都有日志，出问题能快速定位。时间统一用 **UTC+8**（ISO 8601，带 +08:00）。最后更新 2026-12-18。

## 1. 链上事件日志器（已实现）

位置：`tools/logger/u32_event_logger.py`（Python 3 + web3.py 7，**只读**，从不签名或发交易）。

### 运行
```bash
# 测试网（部署后）
cp tools/logger/logger.config.example.json tools/logger/logger.config.json   # 填 token 和 from_block（部署区块）
/workspace/tx-src/venv/bin/python tools/logger/u32_event_logger.py --config tools/logger/logger.config.json
# 命令行参数（覆盖配置）
python u32_event_logger.py --rpc <RPC> --token <合约地址> --from-block <区块> --out-dir logs/testnet \
  --large-threshold 10000000 --known-spender <白名单合约> [--once] [--no-failed-scan]
```
- 连接到 chainId 56 时默认拒绝运行（本套件仅测试网）。
- 断点续跑：`state.json` 记录下一个区块和部署（创世 mint）交易哈希。
- RPC 失败自动重试（指数退避 1s→60s），错误写入 `errors-YYYY-MM-DD.jsonl`，进程不退出。
- 按 `chunk_blocks`（默认 2000）分段拉 `eth_getLogs`，可设 `confirmations` 等待确认数。

### 输出文件（out_dir 下，按 UTC+8 日期分文件）
| 文件 | 内容 |
|---|---|
| `events-YYYY-MM-DD.jsonl` | 每条 Transfer / Approval：区块时间、记录时间、区块号、交易哈希、logIndex、from/to 或 owner/spender、数量（wei 和整数）、地址标签 |
| `anomalies-YYYY-MM-DD.jsonl` | 异常：类型、级别、详情 |
| `failed_txs-YYYY-MM-DD.jsonl` | 发给合约但 revert 的交易（发送者、函数选择器） |
| `summary-YYYY-MM-DD.json` | 每日汇总：转账数、授权数、成交量、独立地址、最大一笔、各类异常计数、首末区块 |
| `errors-YYYY-MM-DD.jsonl` | RPC / 处理错误 |
| `state.json` | 续跑状态 |

### 异常类型
| 类型 | 级别 | 触发条件 |
|---|---|---|
| `LARGE_TRANSFER` | warn | 单笔 ≥ 阈值（默认 1,000 万 U32，可配） |
| `BLOCKED_RECIPIENT_TX` | warn | revert 的 transfer/transferFrom 试图发往 0x0 / dEaD / 合约自身 |
| `UNKNOWN_CONTRACT_APPROVAL` | warn | 授权给不在白名单（known_spenders）里的**合约**地址 |
| `UNLIMITED_APPROVAL` | info | 授权额度 ≥ 2^255（无限授权） |
| `FAILED_TOKEN_TX` | info | 其它 revert 的合约交易 |
| `MINT_AFTER_DEPLOY` | critical | 部署交易之外出现 from=0x0 的 Transfer（理论上不可能） |
| `TRANSFER_TO_BLOCKED_SUCCEEDED` | critical | 成功转到禁止地址（理论上不可能） |

### 已测试
- 本地 anvil：部署 → 普通转账 → 5,000 万大额转账 → 授权给白名单 router → 无限授权给未知合约 → 向 dEaD 和合约自身各发一笔（强制 gas，链上 revert）。日志器正确记录 8 个事件，并报出 LARGE_TRANSFER、UNKNOWN_CONTRACT_APPROVAL、UNLIMITED_APPROVAL、BLOCKED_RECIPIENT_TX ×2；部署时 4 笔 mint 被识别为创世分配，不误报。
- RPC 不可用时持续重试、不崩溃（已测）。
- BSC 测试网 fork：用新测试钱包部署后，日志器从部署区块开始读取，记录 4 笔分配，并报出 3 次 BLOCKED_RECIPIENT_TX。

### 后续可加（未做）
- 异常推送到 Telegram（只推 warn/critical；用单独的告警机器人，不用 @unix32bot）。
- 多 RPC 轮换；systemd / Windows 计划任务常驻。

## 2. 前端日志规范（待实现，本次未改网站）

### 原则
- **绝不记录**：私钥、助记词、签名原文、完整 permit 数据、IP 以外的个人信息；钱包地址只记录**截断形式**（0x1234…abcd）或哈希，除非用户主动提交反馈。
- 日志先写浏览器内存环形缓冲（最多 500 条），出错时可一键导出 JSON 给支持；如上报服务器，只上报匿名化字段并在隐私说明中写明，遵守 cookie 同意结果。
- 时间：`new Date()` 转为 UTC+8 ISO 字符串；同时记录 `ts_ms`。

### 统一字段
`{ ts, ts_ms, session_id(随机), level(debug|info|warn|error), event, page, chain_id, wallet(截断), wallet_type(metamask|walletconnect|coinbase|...), app_version(构建哈希), details{} }`

### 事件清单
| event | 级别 | 时机 / details |
|---|---|---|
| `app_load` | info | 页面加载；app_version、语言、是否检测到注入钱包 |
| `wallet_connect_start` / `wallet_connect_ok` / `wallet_connect_fail` | info/info/warn | 连接钱包；fail 记录错误码（4001 用户拒绝、-32002 请求挂起等） |
| `wallet_disconnect` / `account_changed` | info | 断开、切换账户（只记截断地址） |
| `chain_mismatch` | warn | 当前 chainId ≠ 97；记录实际 chainId |
| `chain_switch_request` / `chain_switch_ok` / `chain_switch_fail` | info/info/warn | wallet_switchEthereumChain / addEthereumChain 结果 |
| `tx_prepare` | info | 构建交易前：函数名、目标合约（必须等于官方地址，否则 error 并阻止） |
| `tx_sent` | info | 用户签名后：tx hash、函数名、gas 估计 |
| `tx_confirmed` | info | 回执 status=1：区块号、gasUsed、耗时 ms |
| `tx_failed` | error | 回执 status=0 或签名被拒或超时；revert 原因（如 TransferToUnusableAddress） |
| `signature_request` | warn | 任何 typed-data / permit 签名请求（官网本不该发起，出现即异常） |
| `rpc_error` | error | RPC 超时、HTTP 错误、限流；记录 RPC 主机名（不带 key）、方法、错误码、重试次数 |
| `rpc_failover` | warn | 切换到备用 RPC |
| `contract_check_fail` | error | 启动时校验合约地址的 code hash / totalSupply 与预期不符（防 RPC 欺骗或配置被篡改） |
| `ui_error` | error | React ErrorBoundary 捕获的异常（只记 message 和组件栈前 1KB） |
| `csp_violation` | warn | CSP report（通过 report-to 收集，见 SECURITY_zh.md） |

### 实现建议
- 一个 `src/lib/logger.js`：`log(level, event, details)`，封装截断/脱敏；wagmi 的 `useAccount`、`useChainId`、`useWaitForTransactionReceipt` 回调里调用。
- 设置页/页脚加"导出诊断日志"按钮。
- 服务器端（如有）：Nginx/托管平台访问日志保留 30 天；CSP 报告单独收集。
