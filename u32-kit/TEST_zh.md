# Unix32 (U32) 测试清单（BSC 测试网 97）

每项打勾并记录交易哈希 / 截图。全部在测试网进行，**不要**使用主网或真实资金。

## A. 本地（部署前）
- [ ] `forge build` 无错误
- [ ] `forge test -vv`：41 passed / 0 failed（基础 19 + 安全 22；fuzz 每项 1000 次、invariant 256 轮 × 50 步）——2026-12-18 已在 box 上跑通
- [ ] `slither .`（排除 lib/test/script）：0 个发现——2026-12-18 已跑
- [ ] `bash sim/fork_testnet_wallets.sh`：用 testnet-wallets 测试钱包在 fork 上部署，4 个余额精确、禁止地址转账 revert、日志器报警正常——2026-12-18 已跑通
- [ ] `bash sim/local_anvil.sh`：总量 2,147,483,647 ×1e18；4 个角色余额正确；转账成功；转给 0x…dEaD 被拒
- [ ] （可选，测试阶段跳过）`bash sim/fork_bsc_testnet.sh`：加池、双向兑换成功，总量不变

## B. 部署
- [ ] 部署者是专用测试钱包（keystore / ledger / interactive），没有任何私钥写进文件
- [ ] 不带 `--broadcast` 模拟成功，日志中 4 个余额正确
- [ ] 广播成功，记录合约地址：________________，交易哈希：________________
- [ ] 部署交易日志里有 4 条 `Allocation` 事件，标签为 LP / COMMUNITY / ECOSYSTEM / OPS

## C. 余额核对（BscScan “Read Contract” 或 cast）
`cast call <T> "balanceOf(address)(uint256)" <地址> --rpc-url $BSC_TESTNET_RPC_URL`
- [ ] LP_HOLDER = 1,073,741,824 U32
- [ ] COMMUNITY_POOL = 751,619,276 U32
- [ ] ECO_TREASURY = 279,172,874 U32
- [ ] OPS_TREASURY = 42,949,673 U32
- [ ] 四项之和 = totalSupply = 2,147,483,647 U32（2147483647000000000000000000 wei）
- [ ] decimals = 18，name = Unix32，symbol = U32
- [ ] 部署者地址余额 = 0（团队 0%）

## D. 无管理权限
- [ ] BscScan “Write Contract” 只有：transfer / approve / transferFrom / permit（没有 mint、burn、owner、pause、setFee、upgrade）
- [ ] 合约不是代理（BscScan 没有 “Read/Write as Proxy”）

## E. 转账
- [ ] 从社区池地址转 1,000 U32 给测试地址 A，A 收到正好 1,000（无税）
- [ ] 转账后 totalSupply 不变
- [ ] 余额不足的转账失败

## F. approve / transferFrom
- [ ] A approve B 500 U32，`allowance(A,B)` = 500
- [ ] B `transferFrom(A, C, 200)` 成功，allowance 剩 300
- [ ] B 再转 400 失败（超出额度）

## G. permit（EIP-2612）
- [ ] 用 MetaMask 签 EIP-712 permit（或 `forge test --match-test testPermit` 的流程），他人提交 `permit` 后 allowance 生效
- [ ] 同一签名再次提交失败（nonce 已用）
- [ ] `DOMAIN_SEPARATOR`、`nonces(A)` 可读

## H. 禁止地址（保证总量不减少）
- [ ] 转给 `0x0000000000000000000000000000000000000000` 失败
- [ ] 转给 `0x000000000000000000000000000000000000dEaD` 失败（错误 TransferToUnusableAddress）
- [ ] 转给合约自身地址失败
- [ ] 以上操作后 totalSupply 仍为 2,147,483,647 U32

## I. PancakeSwap 测试网
- [ ] LP 地址 approve Router（`0xD99D1c33F9fC3444f8101754aBC46c52416550D1`）
- [ ] `addLiquidityETH` 成功；`factory.getPair(U32, WBNB)` 返回交易对地址：________________
- [ ] `getReserves` 与投入数量一致；LP 地址持有 LP 代币
- [ ] 小额 tBNB → U32 兑换成功，收到数量合理（无税）
- [ ] 小额 U32 → tBNB 兑换成功
- [ ] 兑换后 totalSupply 不变
- [ ] （可选）PancakeSwap 网页能否显示测试网池子：是 / 否

## J. BscScan
- [ ] `forge verify-contract` 成功，Code 页显示已验证（绿色勾）
- [ ] Token 页面显示总量、持有人、转账记录
- [ ] 构造参数解码显示正确的标签、地址、数量

## K. 钱包
- [ ] MetaMask 手动“导入代币”（合约地址）显示 U32 / 18 位
- [ ] 网站“添加 U32 到钱包”按钮（wallet_watchAsset）弹窗并添加成功

## L. 前端（u32-site，VITE_CHAIN_ID=97 + 合约地址）
- [ ] 首页 2038 倒计时正常走动；标题、导航、页脚均为 Unix32 / U32
- [ ] 导航里没有“治理”；访问 `/governance` 显示站内错误/未找到页
- [ ] “U32 代币信息”页：名称、符号、精度、总量（链上读取值与 2,147,483,647 一致）、合约地址、复制按钮
- [ ] “在 BscScan 查看”跳到 testnet.bscscan.com 对应 token 页
- [ ] “去 PancakeSwap 交易”打开 `pancakeswap.finance/swap?chain=bscTestnet&outputCurrency=<地址>`
- [ ] 分配表：50% / 35% / 13% / 2% / 团队 0%，合计 2,147,483,647
- [ ] 连接钱包后显示地址和 U32 余额；网络不对时提示切换
- [ ] 白皮书页分配表为新比例；下载的 PDF 文件名为 `U32-Whitepaper_<语言>.pdf`
- [ ] 全站搜索不到 0.1% 税、分红/被动收入、KYC 领 20 枚、核心团队成员名单、合作伙伴 Logo
- [ ] 中英文切换正常；手机宽度（390px）布局正常
- [ ] 已知遗留：部分图片里画着 “TXQ / TIMEXQUANT” 字样（首页、关于页、购买页插图、logo 等），需要重新出图


## Z. 日志与安全（2026-12-18 新增）
- [ ] 部署后按 LOGGING_zh.md 启动 `tools/logger/u32_event_logger.py`，from_block 填部署区块
- [ ] 日志 `events-*.jsonl` 中出现 4 笔创世分配（不报 LARGE_TRANSFER）
- [ ] 故意发一笔到 0x…dEaD（`--gas-limit 100000` 强制上链）→ `anomalies-*.jsonl` 出现 BLOCKED_RECIPIENT_TX
- [ ] 无限授权给一个未知合约 → 出现 UNKNOWN_CONTRACT_APPROVAL + UNLIMITED_APPROVAL
- [ ] 对照 SECURITY_zh.md 第 5 节逐项检查前端加固
