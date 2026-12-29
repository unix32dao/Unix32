# TimeXQuant / TXQ 网站与合约审查 + Unix32 重新设计（草案）

> 仅做静态审查：没有运行压缩包里的任何脚本、没有 npm install、没有部署任何合约、没有碰任何钱包或私钥。
> 链上数据只做了只读查询（BSC 测试网公共 RPC）。

## 1. 网站概况

- 压缩包 `TX.7z`（约 195MB）解压后约 814MB、68,787 个文件，根目录 `TX/TimeXQuant`。
- 体积来源：`node_modules` 590MB（68,257 个文件）、`.git` 76MB（历史里也提交了 node_modules/dist）、`dist` 71MB（打包产物）、`public` 65MB（字体 47MB + 图片 17MB）、`raw-images` 9MB、`src` 只有 3.2MB（91 个文件）。去掉 node_modules / dist / .git 后不到 80MB。
- 技术栈：React 18 + Vite 6 + Tailwind 3 + react-router 7 + i18next（约 50 种语言）+ wagmi 2 / viem 2 / ethers 6 + jsPDF（白皮书 PDF）。
- 页面路由（`src/router.jsx`）：首页 `/`（Home.jsx，含 MaxUnixTimeDisplay 2038 倒计时）、`/about`、`/contact`、`/community`、`/privacy-policy`、`/whitepaper`、`/whitepaper/html`、`/technical-docs`、`/purchase`（USDT 购买 TXQ）、`/governance`（TXQG 提案投票）、`/network-help`。
- 项目定位：TimeXQuant（TXQ），总量 2,147,483,647（= 2^31−1，32 位 Unix 时间上限 / 2038 问题），USDT 认购 + 阶梯涨价 + 买就送 + 治理。
- Web3：wagmi（injected 钱包 + 可选 WalletConnect）。`src/config/network.js` 支持 Arbitrum One(42161，默认)、BSC(56)、BSC 测试网(97)。合约地址读环境变量 `VITE_CONTRACT_ADDRESS / VITE_USDT_ADDRESS / VITE_TXQG_ADDRESS`（目前留空，`VITE_PAYMENT_CONFIG_CONFIRMED=false`，购买功能关闭）。
- ABI：`src/abi/TXQ.json`（=TXQ.js）、`TXQG.json`（=TXQG.js）、USDT / BEP20 等。
- 链上（BSC 测试网，只读）：
  - `0xC63f1E2C5159B0a21E3ebc9baaa074deA0CaD50A`（白皮书写的 TXQ 地址）：UUPS 代理，与 `TXQ.json` ABI 吻合，owner 是一个普通钱包 EOA `0x039bcce5…7a81a`，而且 founder / ecosystem / community 钱包都是同一个地址。
  - `0x99317814F4a9E90F6B14C235813e67e0ad8cf886`（旧 .env 里的地址）：另一个 UUPS 代理，有 multiSig / developmentFund 字段，是 TimeXQuant 的另一个版本（参数与压缩包里的 .sol 不同：销售 40%，价格 0.06）。
  - BSC 主网和 Arbitrum 上这两个地址都没有代码，即没有主网部署。
- 密钥检查：没有发现私钥、助记词、付费 API Key。`.env` 被提交进了 git（提交 0b2522a2），里面是 WalletConnect Project ID、测试网合约/USDT 地址、公共 RPC，都属于前端公开信息，风险低；建议之后不要再把 .env 放进 git。
- 前端问题：`TimeXQuant.sol` 与前端用的 ABI 不一致（前端调用 `purchaseTokens(uint256)` 和 `incentiveDistributed`，这是 TXQ 合约）；Governance 页对 TXQG 调用 `balanceOf`，但 TXQG ABI 里没有这个函数；FAQ 写最低 10 TXQ，TimeXQuant.sol 是 100 TXQ；白皮书分配（空投15/公售20/团队5/市场15/安全10/投资人15/开发10/法务10）与两个合约（30/30/20/10/10 和 30/20/20/20/10）都对不上。

## 2. TimeXQuant.sol 审查（来源：git 仓库 HEAD 里的 TimeXQuant.sol，工作目录里已被删除）

Solidity ^0.8.29，OpenZeppelin Upgradeable 4.x（用了 `security/` 路径和 `safeApprove`，OZ 5 已删除，所以只能用 4.9 编译）。UUPS 可升级 ERC-20，名称 TimeXQuant / TXQ，初始化时一次性铸造 2,147,483,647 枚，之后没有 mint 函数。
用 solc 0.8.29 + OZ 4.9.6 编译通过，但不开优化器时合约 24,875 字节，超过 24KB 部署上限。Slither 报 13 条（下面已合并）。

| 严重度 | 问题 |
|---|---|
| 严重 | 购买价格公式错误：`cost = amount × price × 10^dec / 1e18`，price 本身已是 18 位小数，多乘了 10^18，任何购买都会因 USDT 不足而失败（前端用的是 /1e36）。销售功能实际不可用。 |
| 高 | 升级权限交给外部合约 `votingAddress.isUpgradeApproved()`：只是一个全局布尔值，不绑定具体新实现；治理合约不在仓库里，谁控制它谁就能把代币换成任意代码（增发、冻结、转走所有 USDT）。 |
| 高 | 募集的 USDT 只能通过 `injectLiquidity` 流出，但 `routerAddress` 从未设置、没有设置函数，而且把 `lockLPTokens` 错误地调用在 router 上，资金会永久卡死（除非升级，而升级见上一条）。 |
| 高 | 分红功能是空的：`pendingRewards` 从来没有被写入，`claimRewards` 永远领不到；税收进合约的 TXQ（rewardPool）也没有任何分配途径。 |
| 中 | 税只在 `transfer` 收，`transferFrom` 不收；暂停也只拦 `transfer`。可轻易绕过；转账带税会让 DEX/CEX 集成出问题。 |
| 中 | multiSig 可以 `pause` 冻结持币人之间的转账（中心化风险，类似蜜罐特征）。 |
| 中 | 团队 10% 初始化时直接打到 developmentFund，没有链上锁仓（白皮书说锁 10 年）。 |
| 中 | 买就送的锁仓起点只记录第一次购买时间：先小额买一次，90 天后再大额买，赠送部分立即全部解锁。 |
| 中 | `updateDevelopmentShare`：治理开关一旦为 true，任何人都能调用，可把开发基金分成改到 100%。 |
| 低 | 推荐奖励可自己开小号刷（相当于折扣）；推荐人余额不足时整笔购买 revert，而不是跳过奖励。 |
| 低 | 跨阶段的大额购买整单按开始价格计算；销售、赠送、推荐都从同一个合约余额出，没有分池记账；COMMUNITY_INCENTIVE 20% 没有对应逻辑。 |
| 低 | 实现合约没有 `_disableInitializers()`；没有 storage gap；初始化参数没有零地址检查；0.8 下 SafeMath 多余；`safeApprove` 已弃用；addLiquidity 的 min 设为 0（可被夹）。 |

## 3. TXQ.sol 审查（源码不在压缩包里）

压缩包和 git 历史里都没有 `TXQ.sol`，只有它的 ABI（`src/abi/TXQ.json`）。以下根据 ABI + BSC 测试网已部署代理 `0xC63f…D50A` 的只读数据分析，没有源码，无法逐行审计、无法编译或跑 Slither。

- 结构：OZ 5 可升级 ERC-20 + OwnableUpgradeable + Pausable + UUPS。总量 2,147,483,647；销售 30%、激励 20%、社区 20%、生态 20%、创始人 10%（锁 5 年，之后每 30 天释放）。初始价 0.05 USDT，每卖 100 万枚涨 0.005。测试网已卖 300 枚，送出 90 枚（买就送约 30%）。
- 管理员权限（全部在一个普通钱包手里，不是多签）：

| 严重度 | 问题 |
|---|---|
| 严重 | `upgradeToAndCall` 由 owner 控制：一个私钥就能把合约换成任意逻辑（增发、冻结、没收余额）。 |
| 高 | `withdrawUSDT(amount)`：owner 可以随时提走全部募集资金，没有托管、没有锁、没有用途限制（典型跑路风险）。 |
| 高 | owner = 创始人钱包 = 生态钱包 = 社区钱包：没有职责分离，一个私钥丢了就全没了。 |
| 中 | `pause/unpause`：owner 可能冻结转账（取决于源码里 pause 覆盖范围，需看源码确认）。 |
| 中 | 前端写最低购买 10 TXQ、价格/小数位换算需要和合约逐项核对；README 也写了“部署前必须一起核验”。 |
| 信息 | 需要拿到 TXQ.sol 源码（或在 BscScan 验证源码）才能确认有没有隐藏的 mint、黑名单、转账限制等。 |

## 4. Unix32 重新设计（草案：`unix32/Unix32.sol`）

原则：代币本身越简单越安全，把“销售、锁仓、治理”拆到独立、可单独审计的合约里。

- 标准：ERC-20，OpenZeppelin 5.6.1（ERC20 + ERC20Burnable + ERC20Permit），Solidity 0.8.28。
- 名称 Unix32；符号 **U32（建议，待你确认）**；18 位小数。
- 总量固定 2,147,483,647 枚（沿用 2^31−1 的主题，建议），只在部署时铸造一次，按 `recipients[] / amounts[]` 一次性分配，总和必须正好等于总量，否则部署失败。
- **去掉的东西**：owner/管理员、增发、暂停、黑名单、转账税、可升级代理、提币函数、合约内销售和分红。部署后没有任何人能改规则或动别人的币。
- **保留的意图，用标准组件实现**：
  - 团队/投资人锁仓 → 分配到 OpenZeppelin `VestingWallet`（链上线性释放，官方代码）。
  - 金库/生态 → Gnosis Safe 多签（例如 3/5）。
  - USDT 认购 → 如果真的需要，另写一个独立销售合约（固定价格或阶梯价、硬顶、募集 USDT 直接进多签、无法改价），单独审计。
  - 治理 → 需要的话以后用 OZ Governor + ERC20Votes（目前草案没加，避免复杂度）。
- 编译：solc 0.8.28 + OZ 5.6.1 编译通过，无警告；运行时字节码约 3.9KB；Slither 0 条问题。
- 注意：solc 0.8.28 默认 EVM 版本 cancun，BSC 和 Arbitrum 现在都支持；部署到其他链前要确认。

## 5. 需要你决定的事

1. 链：Arbitrum One（网站当前默认）、BSC，还是别的？
2. 符号：U32 还是别的？
3. 总量：沿用 2,147,483,647，还是改？小数位用 18（标准）吗？
4. 分配比例：白皮书和两个旧合约三套数字都不一样，要定一套最终方案。
5. 转账税：建议不要（草案为零税）。如果一定要，会加回中心化和 DEX 兼容问题。
6. 增发：草案为固定总量、永不增发。是否同意？
7. 管理权：草案没有 owner。金库是否用多签（几人、几签）？
8. 锁仓：团队/投资人/安全/开发等各锁多久、多久释放一次？
9. 是否需要链上 USDT 认购合约和治理合约（需要另外写并单独审计）？
10. 正式部署前建议找第三方审计；我不会部署任何东西，也不会碰钱包。
