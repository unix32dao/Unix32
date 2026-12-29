# Unix32 (U32) 安全说明与威胁模型

> 适用范围：BSC 测试网（chainId 97）阶段的合约 `src/Unix32.sol`、部署流程、官网 u32-site 以及社区渠道。
> 本文是内部自查，**不是审计报告**。主网前仍需独立审计。最后更新：2026-12-18（UTC+8）。

## 1. 合约现状（一句话）

固定总量 2,147,483,647 U32，只在构造函数里铸造一次；无 owner、无管理员、无 mint、无 burn、无税、无暂停、无黑名单、不可升级（无 proxy / delegatecall / selfdestruct）；向 0x0、0x…dEaD 和合约自身转账一律 revert。基于 OpenZeppelin 5.6.1 的 ERC20 + ERC20Permit。

**没有任何特权角色，所以"项目方跑路改合约"类风险在合约层不存在；剩下的风险主要在合约之外：钓鱼、假币、假网站、授权盗币、域名/前端被劫持、冒充管理员。**

## 2. 自动化检查结果（2026-12-18）

| 检查 | 结果 |
|---|---|
| Foundry 测试 | **41/41 通过**：基础 19 项（`test/Unix32.t.sol`）+ 安全 22 项（`test/Unix32.Security.t.sol`，fuzz 每项 1000 次，invariant 256 轮 × 50 步 = 12,800 次随机调用） |
| Invariant | 总量恒定；所有持有人余额之和 = 总量；0x0 / dEaD / 合约地址余额永远为 0，任何向它们的转账都失败 |
| Slither 0.11（102 个检测器，排除 lib/test/script） | **0 个发现** |
| 字节码扫描 | 运行时代码中没有 SELFDESTRUCT / DELEGATECALL / CALLCODE |
| BSC 测试网 fork 演练 | 用真实测试钱包 keystore 部署，4 个余额与总量精确一致；向 3 个禁止地址转账均 revert；mint/burn/owner 调用均失败 |

新增安全测试覆盖：零金额转账（允许、无变化；但零金额发往禁止地址仍 revert）、自转账（余额不变）、超额自转账 revert、无限授权（max uint）不递减、有限授权精确递减（fuzz）、无授权 transferFrom revert、transferFrom 到禁止地址 revert 且不消耗授权、approve(0x0) revert、approve 不移动代币、approve 抢跑行为（标准 ERC-20 行为，已文档化）、"先归零再设置"模式、不存在 increase/decreaseAllowance、permit 重放与过期被拒、chainId 变化导致 DOMAIN_SEPARATOR 变化（防跨链重放）、随机未知函数选择器无法铸造/销毁（fuzz）、向合约直接打 BNB 失败、转账无税精确记账（fuzz）。

## 3. 合约层攻击面

| 攻击 | 是否适用 | 说明 / 防护 |
|---|---|---|
| 增发 / 后门 mint | 否 | `_mint` 只在构造函数调用；无 owner；fuzz 测试验证任何未知选择器都不能改总量；日志器对"部署交易以外的 mint"发 critical 告警 |
| 销毁导致总量变化 | 否 | `_update` 拒绝 to=0x0，OZ 中唯一减少总量的路径被关闭 |
| 升级 / 自毁 / 代理替换 | 否 | 非代理合约，字节码无 DELEGATECALL / SELFDESTRUCT |
| 重入 | 否 | ERC-20 无外部回调（不是 ERC-777），无 ETH 发送 |
| 整数溢出 | 否 | Solidity 0.8 内置检查；总量 2.1e27 远小于 2^256 |
| 税 / 黑名单 / 暂停 / 蜜罐 | 否 | 代码里没有这些逻辑；fuzz 验证收款方精确收到全部数量 |
| approve 抢跑（N→M 时被花掉 N+M） | ERC-20 通病 | OZ v5 去掉了 increase/decreaseAllowance。防护：前端只请求**精确数量**授权；改额度时先设为 0；或用 permit（EIP-2612）一次性签名 |
| permit 签名钓鱼 | 是（用户侧） | permit 是链下签名，钓鱼站可骗用户签出授权而不花 gas。防护：前端和社区教育"不要在陌生网站签 Permit"；官网明确展示签名内容 |
| permit 重放 / 跨链重放 | 否 | nonce + deadline + 含 chainId 的 EIP-712 域，测试已覆盖 |
| 误转到合约地址 / dEaD | 已阻止 | 转账 revert，代币不会被锁死 |
| 误转到其它合约（如 router）| 无法阻止 | ERC-20 通病，转给不支持的合约会卡住；前端提示"只转给钱包地址" |
| 构造参数错误 | 部署时风险 | 构造函数强制总和 = 2,147,483,647、无零金额、无禁止地址；部署脚本只允许 chainId 97/31337 并校验 4 个余额；先不带 --broadcast 模拟 |
| 部署者私钥泄露 | 低影响 | 部署者部署后没有任何权限、不持币；但仍用加密 keystore |

## 4. 现实中更常见的攻击（无 owner 代币的主要风险）

### 4.1 假币 / 同名克隆
- **攻击**：任何人都能部署 name=Unix32、symbol=U32 的合约，在 DEX 建池骗人买。
- **防护**：官网、X、Telegram 频道置顶只公布**一个**经 BscScan 验证的合约地址（带 EIP-55 校验和，含复制按钮和 BscScan 链接）；网站显示"认准合约地址，名称可伪造"；BscScan 申请 Token 信息更新（主网时）；社区机器人对发出的非官方合约地址自动警告。

### 4.2 钓鱼网站 / 仿冒域名
- **攻击**：unix32-claim.com、un1x32.com、unix32.org 被仿冒，诱导连接钱包签名。
- **防护**：唯一对外域名 unix32.com（unix32.org 仅内部，不对外宣传）；预先注册常见拼写变体（可选、有成本）；网站和频道反复声明"我们没有空投领取页、不会私信你"；对仿冒站提交到 MetaMask phishing-detect、Google Safe Browsing、ChainAbuse。

### 4.3 授权盗币（approval drain）
- **攻击**：钓鱼站让用户 approve 无限额度或签 Permit / Permit2，然后转走代币。
- **防护**：官网**不需要**用户授权 U32（不做预售、不做 USDT 购买）；如以后有交互，只请求精确数量；页面教育用 revoke.cash / BscScan Token Approval Checker 定期撤销；日志器对"授权给未知合约""无限授权"告警。

### 4.4 上线时蜜罐 / 假池 / 狙击
- **攻击**：别人抢先用假币建池；狙击机器人在加池同一区块抢买；假"官方池"链接。
- **防护**：测试阶段不加池；主网加池时由 LP 钱包**一次性**完成（加池即开放，无"开启交易"开关，避免被抢跑开关）；初始价格事先公布；只在官网公布真实 Pair 地址；LP 代币锁仓并公开链接；提醒用户设置合理滑点；我们的代币本身无税、无黑名单，不可能是蜜罐——用户可用 honeypot 检测工具自查。

### 4.5 前端供应链攻击（npm 依赖、CDN）
- **攻击**：被投毒的 npm 包（2025 年 9 月 debug/chalk 等包被投毒，用于替换钱包收款地址）、被篡改的 CDN 脚本。
- **现状（npm audit，只读，2026-12-18）**：84 个已知漏洞（critical 6 / high 38 / moderate 31 / low 9）。critical 来自 `vite`、`jspdf`、`sha.js`/`pbkdf2`（node-polyfills 链）、`imagemin-webp` 链（cross-spawn、decompress）；直接依赖中 `dompurify`、`react-router-dom`、`postcss`、`vite` 有可直接升级的修复。已核对：本地安装的 `debug` 为 4.3.7/4.4.0 等，**不是**被投毒的 4.4.2；网站 `index.html` 只加载本地打包的 `/src/main.jsx`，没有外部 CDN 脚本。
- **防护**：
  1. 锁定依赖：用 `package-lock.json` + `npm ci`，依赖版本写死（去掉 ^），新增依赖要人工审阅；开启 `npm config set ignore-scripts true` 构建（必要时白名单）。
  2. 升级：先 `npm audit fix`（非破坏性），再逐个评估 vite 6→最新、jspdf、dompurify、react-router-dom；`imagemin*`、`sharp` 只是构建期图片压缩工具，可移出生产构建或换成离线一次性脚本；`jspdf` 如未使用建议删除。
  3. 删除不需要的钱包/旧逻辑依赖（旧 TXQ 预售/USDT 购买代码、i18n 中仍有 "Approve USDT" 文案，应清理），依赖越少攻击面越小。
  4. 不使用外部 CDN；如必须，用固定版本 + SRI（`integrity`）+ `crossorigin`。
  5. 构建在干净环境（CI）完成，产物哈希记录在发布日志里。
  6. 开启 GitHub Dependabot / `npm audit` 定期检查。

### 4.6 DNS / 域名劫持
- **攻击**：注册商账户被盗或社工，DNS 被改到恶意服务器。
- **防护**：注册商开启 2FA（硬件密钥优先）+ 注册商锁（clientTransferProhibited）；DNS 托管开启 DNSSEC；邮箱（注册商找回用）也开 2FA；HSTS（含 preload）；监控 DNS 记录变化与证书透明度日志（crt.sh）；网站显示的合约地址同时在 X / Telegram 置顶，用户可交叉核对。

### 4.7 RPC 欺骗
- **攻击**：恶意或被劫持的 RPC 返回假余额、假交易状态，或用户被引导添加恶意网络。
- **防护**：前端只用官方 RPC（bsc-testnet-dataseed.bnbchain.org 等）并写死 chainId；连接时校验 `eth_chainId`；关键数据（合约代码哈希、总量）可用两个 RPC 交叉校验；"添加网络"按钮只提供官方参数；日志器配置 2 个以上 RPC 备用。

### 4.8 Telegram 诈骗机器人 / 冒充管理员
- **攻击**：仿冒频道 @Unix32_official、仿冒机器人、冒充管理员私信"客服""空投""钱包验证"。
- **防护**：频道简介和置顶写明"官方只有 @Unix32 与 @unix32bot，管理员从不私信，永不索要私钥/助记词/签名"；群组开启入群验证（防机器人）、禁止新成员发链接；机器人只回复公开信息（官方地址、链接），**永远不处理私钥或签名**；管理员账号开 2FA、隐藏手机号；定期举报仿冒账号。

### 4.9 X 账号被盗
- **防护**：@unix32founder 开 2FA（硬件密钥/验证器，不用短信）；绑定邮箱单独保护；发布合约地址后置顶，地址变更必须多渠道同时确认（实际上地址永远不会变——合约不可升级，任何"迁移/新合约"公告都可视为诈骗）。

## 5. 前端加固清单（待做，本任务未改网站文件）

1. **CSP**（通过托管平台响应头）：`default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self' https://bsc-testnet-dataseed.bnbchain.org https://*.walletconnect.com wss://*.walletconnect.com wss://*.walletconnect.org; frame-ancestors 'none'; base-uri 'self'; form-action 'self'`（按实际使用的 RPC / WalletConnect 域名调整，先用 Report-Only 观察）。
2. 其他响应头：`Strict-Transport-Security: max-age=63072000; includeSubDomains; preload`、`X-Content-Type-Options: nosniff`、`Referrer-Policy: strict-origin-when-cross-origin`、`Permissions-Policy: camera=(), microphone=(), geolocation=()`、`X-Frame-Options: DENY`。
3. **SRI**：任何外部脚本/样式（目前没有）都加 `integrity`。
4. **锁定依赖**：见 4.5。
5. **合约地址展示**：首页和代币页显示经验证的合约地址（EIP-55 校验和格式）、一键复制、BscScan 链接、"认准此地址"提示；地址写在代码常量里，与 X/Telegram 置顶一致。
6. **授权警告**：网站不需要用户授权 U32；任何签名/授权弹窗前显示提示"Unix32 官网不会要求你授权或签署 Permit"。
7. **链校验**：连接钱包后检查 chainId，不是 97（测试阶段）就提示切换并禁用交互按钮。
8. `dangerouslySetInnerHTML` 出现在 FAQSection / About / Whitepaper 等页面：确认内容只来自本地静态文件并经 DOMPurify（需升级到已修复版本）清洗。
9. 去掉 `vite.config` 中 `process.env: '{}'` 以外不必要的 Node polyfills，减少依赖链（sha.js / pbkdf2 critical 来自这里）。
10. 发布前跑 `npm audit --omit=dev`，只看生产依赖。

## 6. 运维与响应

- 链上：`tools/logger/u32_event_logger.py` 持续记录 Transfer / Approval，异常写入 `anomalies-YYYY-MM-DD.jsonl`（见 LOGGING_zh.md）。
- 发现仿冒：记录证据 → 频道置顶警告 → 举报（Telegram、X、MetaMask phishing、ChainAbuse）。
- 发现前端被篡改：立即下线/回滚到上一个已知哈希的构建，频道公告"暂停使用网站，核对合约地址"。
- 合约本身不可修改，**没有"紧急暂停"**：这是设计选择（Code is Law），所以事前预防和公开透明最重要。
