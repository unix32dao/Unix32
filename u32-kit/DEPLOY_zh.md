# Unix32 (U32) — BSC 测试网（chainId 97）部署手册

> **只用于测试网。** 本套件的 `script/Deploy.s.sol` 在 chainId 56（BSC 主网）上会直接 `revert`，防止误发主网。
> **测试阶段（2026-12-18 起）：不加 PancakeSwap 流动性。** 50% LP 份额直接打到 `u32-lp` 测试钱包，部署脚本里没有任何 LP / Router 步骤；加池是单独的可选脚本 `script/AddLiquidity.s.sol`，必须设置 `ADD_LIQUIDITY=true` 才会执行。
> **测试钱包已创建**：见 `testnet-wallets/ADDRESSES.md`（只列地址；加密 keystore + 600 权限密码文件在同目录，已加入 .gitignore；TESTNET ONLY，永远不要往这些地址打主网资产）。
> **永远不要把私钥、助记词写进任何文件、聊天或 .env。** 下面所有签名都走 Foundry 加密 keystore（`cast wallet import`）、硬件钱包（`--ledger`）或运行时手动输入（`--interactive`）。
> **不要使用 anvil / Hardhat 默认测试账户（0xf39F…、0x7099… 等）。** 它们的私钥是公开的，BSC 测试网上这些地址已被 EIP-7702 委托给“清扫”合约，打进去的 tBNB 会被立刻转走（本次 fork 模拟已实测到）。

## 0. 目录

```
u32-kit/
  src/Unix32.sol            最终合约（固定供应 2,147,483,647，无 owner/mint/burn/税，不可升级）
  test/Unix32.t.sol         Foundry 基础测试（19 项）
  test/Unix32.Security.t.sol 安全/攻击测试（22 项：fuzz + 3 条 invariant）
  script/Deploy.s.sol       部署脚本（读取 4 个接收地址，默认 50/35/13/2；只允许 chainId 97 / 31337；无 LP 步骤）
  script/AddLiquidity.s.sol 可选：PancakeSwap 加池（默认跳过，需 ADD_LIQUIDITY=true）
  testnet-wallets/          测试钱包（加密 keystore，不进 git），ADDRESSES.md 列地址
  .env.testnet              已填好 4 个测试接收地址的环境文件（只有地址）
  tools/logger/             链上事件日志器（Transfer/Approval → JSONL + 每日汇总 + 异常告警）
  sim/fork_testnet_wallets.sh 用新测试钱包在 fork 上完整演练部署 + 攻击检查 + 日志器
  .env.example              环境变量模板（不含任何密钥）
  sim/local_anvil.sh        本地 anvil（chainId 97）部署演练
  sim/fork_bsc_testnet.sh   fork BSC 测试网，模拟 PancakeSwap 加池子 + 双向兑换
```

## 1. 安装 Foundry（Windows）

推荐 **WSL2 + Ubuntu**（最省心）：

1. 管理员 PowerShell：`wsl --install`，重启后打开 “Ubuntu”。
2. 在 Ubuntu 里：
   ```bash
   sudo apt update && sudo apt install -y git curl jq
   curl -L https://foundry.paradigm.xyz | bash
   source ~/.bashrc
   foundryup
   forge --version   # 本套件用 1.10.x 测试通过
   ```
3. 把 `u32-kit` 文件夹复制进 WSL（例如 `~/u32-kit`），然后：
   ```bash
   cd ~/u32-kit
   forge build
   forge test -vv     # 应显示 41 passed, 0 failed（19 基础 + 22 安全）
   ```

> 也可以用 Git Bash 运行同样的 `curl … | bash` + `foundryup`，或按官方文档在 PowerShell 安装（https://www.getfoundry.sh/introduction/installation）。
> `lib/` 里已经带了 OpenZeppelin 5.6.1 和 forge-std；若丢失，执行 `forge install OpenZeppelin/openzeppelin-contracts@v5.6.1 foundry-rs/forge-std`。

## 2. 准备测试钱包和 tBNB

1. **已完成**：部署者 + 4 个接收地址（LP、社区池、生态金库、运营金库）已用 `cast wallet new` 生成，见 `testnet-wallets/ADDRESSES.md`。只需给**部署者**领 tBNB（不加池的话 LP 钱包不需要 tBNB）。
2. MetaMask 添加 BSC Testnet：
   - RPC：`https://bsc-testnet-dataseed.bnbchain.org`（备用 `https://bsc-testnet.bnbchain.org`）
   - Chain ID：`97`，符号：`tBNB`，浏览器：`https://testnet.bscscan.com`
3. 领取 tBNB（官方水龙头页面）：https://docs.bnbchain.org/bnb-smart-chain/developers/faucet/
   - 官方在线水龙头 / Discord / Telegram 机器人 `@bnbchain_official_bot`，每天最多约 0.3 tBNB。
   - 部署实测 **1,147,927 gas**（fork 实测，2026-12-18）：≈0.0012 tBNB @1 gwei、≈0.0023 @2 gwei，**领 0.01–0.05 tBNB 就足够**部署 + 若干测试转账。
   - 大多数水龙头需要浏览器 + 验证码，且常要求该钱包在**主网**有少量 BNB（防薅）。测试钱包主网余额为 0，所以可能需要你用自己的钱包在水龙头领一点，再转给部署者地址。

### 关于 Safe 多签
- **Safe 官方前端不支持 BSC 测试网（97）**：Safe 配置服务对 chainId 97 返回 404（已实测）；对 BSC 主网（56）支持。
- 所以：**测试网**用普通测试钱包代替“生态金库/运营金库”；**主网**时再在 https://app.safe.global 的 BNB Chain 上创建 Safe（建议 2/3 或 3/5），把 Safe 地址填进 `ECO_TREASURY` / `OPS_TREASURY`。

## 3. 配置 .env（只放公开信息）

```bash
cp .env.example .env
nano .env
```
填写：
```
BSC_TESTNET_RPC_URL=https://bsc-testnet-dataseed.bnbchain.org
BSCSCAN_API_KEY=你的 Etherscan/BscScan API key（第 6 步用，不是钱包私钥）
LP_HOLDER=0x...
COMMUNITY_POOL=0x...
ECO_TREASURY=0x...
OPS_TREASURY=0x...
# 可选（整币数量，不是 wei；四项之和必须 = 2,147,483,647）
# AMOUNT_LP=1073741824
# AMOUNT_COMMUNITY=751619276
# AMOUNT_ECO=279172874
# AMOUNT_OPS=42949673
```
然后：`set -a; source .env; set +a`

> 测试网可直接用已填好的 `.env.testnet`：`set -a; source .env.testnet; set +a`（再填 `BSCSCAN_API_KEY`）。

默认分配（合约构造参数，部署时可改，部署后永远不能改）：

| 角色 | 比例 | 数量（U32） |
|---|---|---|
| LP（测试阶段：直接给 u32-lp 测试钱包，不加池） | 50% | 1,073,741,824 |
| 社区空投/活动池 | 35% | 751,619,276 |
| 公开生态金库（主网用 Safe） | 13% | 279,172,874 |
| 运营金库（主网用 Safe） | 2% | 42,949,673 |
| 团队 | 0% | 0 |
| 合计 | 100% | 2,147,483,647 |

## 4. 先在本地演练（可选，但建议）

```bash
bash sim/local_anvil.sh          # 本地 anvil（chainId 97）部署并检查余额
bash sim/fork_testnet_wallets.sh # 推荐：用 testnet-wallets 里的真实测试钱包（keystore 签名）在 fork 上完整部署 + 余额核对 + 攻击检查 + 日志器
bash sim/fork_bsc_testnet.sh     # 可选：fork 测试网，模拟 PancakeSwap 加池 + 兑换（只在本地 fork 里发交易）
```

## 5. 部署到 BSC 测试网（由你自己签名）

**方式 0：用已生成的测试钱包 keystore（当前测试阶段用这个）**
```bash
set -a; source .env.testnet; set +a
# 先不加 --broadcast 模拟一遍，确认 4 个余额
forge script script/Deploy.s.sol:Deploy --rpc-url "$BSC_TESTNET_RPC_URL" \
  --keystore testnet-wallets/u32-deployer --password-file testnet-wallets/.password --sender "$DEPLOYER"
# 确认无误后再加 --broadcast
forge script script/Deploy.s.sol:Deploy --rpc-url "$BSC_TESTNET_RPC_URL" \
  --keystore testnet-wallets/u32-deployer --password-file testnet-wallets/.password --sender "$DEPLOYER" --broadcast
```

**方式 A：加密 keystore（自己的钱包）**
```bash
cast wallet import u32-deployer --interactive   # 在终端里粘贴测试私钥并设置密码；文件加密存放在 ~/.foundry/keystores
cast wallet list
forge script script/Deploy.s.sol:Deploy \
  --rpc-url "$BSC_TESTNET_RPC_URL" \
  --account u32-deployer \
  --sender <部署者地址> \
  --broadcast
```

**方式 B：硬件钱包** —— 把 `--account u32-deployer` 换成 `--ledger --sender <地址>`（必要时加 `--mnemonic-derivation-paths "m/44'/60'/0'/0/0"`）。

**方式 C：一次性手输** —— 用 `--interactive` 代替 `--account`，运行时提示输入，不落盘。

先不加 `--broadcast` 跑一遍就是“模拟”，确认日志里 4 个余额正确再广播。
部署成功后：合约地址打印在日志中，也记录在 `broadcast/Deploy.s.sol/97/run-latest.json`。

## 6. 在 BscScan 测试网验证源码

1. 在 https://etherscan.io/myapikey 注册并创建 API Key（Etherscan API V2 一个 key 通用于 BscScan；Etherscan 说明“合约验证/源码接口对所有套餐（含免费）都可用”）。
2. 验证：
```bash
ARGS=$(cast abi-encode "constructor(string[],address[],uint256[])" \
  "[LP,COMMUNITY,ECOSYSTEM,OPS]" \
  "[$LP_HOLDER,$COMMUNITY_POOL,$ECO_TREASURY,$OPS_TREASURY]" \
  "[1073741824,751619276,279172874,42949673]")
forge verify-contract <合约地址> src/Unix32.sol:Unix32 \
  --chain 97 \
  --verifier etherscan \
  --etherscan-api-key "$BSCSCAN_API_KEY" \
  --constructor-args "$ARGS" \
  --compiler-version 0.8.28 \
  --watch
```
（如改了 AMOUNT_*，第三个数组要同步修改。也可在部署命令里直接加 `--verify`。）
3. 打开 `https://testnet.bscscan.com/address/<合约地址>#code`，应显示绿色勾，并可在 “Read Contract” 看到 name/symbol/totalSupply。

## 7. （可选，当前跳过）在 PancakeSwap V2（测试网）加流动性

> **测试阶段不做这一步**（加池需要真实成本，用户已决定先不搞）。部署脚本不会自动加池。以后需要时二选一：
> - 脚本：`ADD_LIQUIDITY=true U32_TOKEN=<地址> LP_TOKENS=1000000 LP_BNB_WEI=50000000000000000 forge script script/AddLiquidity.s.sol:AddLiquidity --rpc-url $R --keystore testnet-wallets/u32-lp --password-file testnet-wallets/.password --broadcast`（只 approve 精确数量，不给无限授权；不设 ADD_LIQUIDITY 时只打印 "skipping"）
> - 或下面的 cast 手动命令。

PancakeSwap 官方文档列出的 **BSC 测试网 V2 地址**（https://developer.pancakeswap.finance/contracts/v2/addresses ，并已链上核对：router.factory() 与 router.WETH() 返回值一致）：

| 合约 | 地址 |
|---|---|
| Router V2 | `0xD99D1c33F9fC3444f8101754aBC46c52416550D1` |
| Factory V2 | `0x6725F303b657a9451d8BA641348b6761A6CC7a17` |
| WBNB | `0xae13d989daC2f0dEbFf460aC112a837C89BAa7cd` |

PancakeSwap 网页对测试网的支持**未能确认**（可能不显示测试网池子），所以下面给出 cast 命令（由 **LP 地址** 签名）：

```bash
ROUTER=0xD99D1c33F9fC3444f8101754aBC46c52416550D1
FACTORY=0x6725F303b657a9451d8BA641348b6761A6CC7a17
WBNB=0xae13d989daC2f0dEbFf460aC112a837C89BAa7cd
T=<U32 合约地址>
R=$BSC_TESTNET_RPC_URL
DL=$(( $(date +%s) + 1200 ))
# 例：1,000,000 U32 + 0.05 tBNB（测试网只用小额）
AMT=1000000000000000000000000
cast send $T "approve(address,uint256)" $ROUTER $AMT --rpc-url $R --account u32-lp
cast send $ROUTER "addLiquidityETH(address,uint256,uint256,uint256,address,uint256)" \
  $T $AMT 0 0 $LP_HOLDER $DL --value 0.05ether --rpc-url $R --account u32-lp
PAIR=$(cast call $FACTORY "getPair(address,address)(address)" $T $WBNB --rpc-url $R); echo $PAIR
cast call $PAIR "getReserves()(uint112,uint112,uint32)" --rpc-url $R
```
小额兑换测试（任意测试账户）：
```bash
# tBNB -> U32
cast send $ROUTER "swapExactETHForTokens(uint256,address[],address,uint256)" 0 "[$WBNB,$T]" <你的地址> $DL --value 0.001ether --rpc-url $R --account u32-user
# U32 -> tBNB（先 approve）
cast send $T "approve(address,uint256)" $ROUTER <数量wei> --rpc-url $R --account u32-user
cast send $ROUTER "swapExactTokensForETH(uint256,uint256,address[],address,uint256)" <数量wei> 0 "[$T,$WBNB]" <你的地址> $DL --rpc-url $R --account u32-user
```
> 测试网上 `amountOutMin` 用 0 只是为了方便；主网必须设置滑点保护。

## 8. 前端（u32-site）

```
VITE_CHAIN_ID=97
VITE_RPC_URL=https://bsc-testnet-dataseed.bnbchain.org
VITE_EXPLORER_URL=https://testnet.bscscan.com
VITE_CONTRACT_ADDRESS=<U32 合约地址>
VITE_WALLETCONNECT_PROJECT_ID=<你自己的 WalletConnect 项目 ID>
```
构建：`npx vite build`（Linux/WSL 下若 node_modules 来自 Windows，需要重新 `npm ci` 获取对应平台的 esbuild/rollup 二进制）。

## 8.5 安全与日志

- 威胁模型与防护清单：`SECURITY_zh.md`
- 日志方案（链上事件日志器 + 前端日志规范）：`LOGGING_zh.md`
- 部署后启动日志器：`cp tools/logger/logger.config.example.json tools/logger/logger.config.json`，填合约地址和部署区块，然后 `python tools/logger/u32_event_logger.py --config tools/logger/logger.config.json`

## 9. 主网前必做（本套件不会做）

- 独立审计（至少一家），或至少公开源码并邀请社区审阅。
- 在 BNB Chain 主网创建 Safe（生态金库、运营金库），签名人分散保管。
- 部署脚本当前禁止 chainId 56；主网时需要你**自己**审阅并去掉该检查（这是刻意设置的人工关卡）。
- **LP 锁定**：加池后把 LP 代币锁进公开的锁仓合约（如 PinkLock、Unicrypt、Team.Finance 等——使用前自行核实合约和官方链接），或发送到无法取出的时间锁合约，并在网站公布锁仓链接。注意 U32 合约禁止向 0x0/0x…dEaD 转 **U32**，但 LP 代币是 Pancake 交易对的代币，不受此限制。
- 主网加池前确认初始价格（U32 数量 : BNB 数量），并防止抢跑（同一笔或快速连续完成加池）。

---

## 10. 官方账号与域名（2026-12-18 更新）

| 项目 | 内容 |
|---|---|
| 对外网站 | unix32.com（https://unix32.com） |
| 内部网站 | unix32.org（仅内部使用，不在对外网站公开链接，只在文档中说明） |
| X / Twitter | @unix32founder（https://x.com/unix32founder） |
| Telegram 频道 | @Unix32（https://t.me/Unix32） |
| Telegram 机器人 | @unix32bot（https://t.me/unix32bot） |
| 官方邮箱 | 计划 admin@unix32.com，尚未启用，网站暂不显示 |

- 前端官方链接集中在 `/workspace/tx-src/u32-site/src/config/brand.js`。
- 前端构建时如需区分环境，只需设置第 8 节的 `VITE_*` 变量；品牌链接不走环境变量。

---

## 11. BSC 测试网部署结果（2026-12-18，仅测试网 chainId 97）

| 项目 | 内容 |
|---|---|
| 合约地址 | `0x0265276Af8E3a906EB23419B919B0aE13D3d3fB0` |
| BscScan 测试网 | https://testnet.bscscan.com/address/0x0265276Af8E3a906EB23419B919B0aE13D3d3fB0 |
| 部署交易 | `0xdb09ef80dde318730657cc839dd9710ec8d2c0e5b0b3a71ca99cbcf201e95bd4`（区块 149,043,285，2026-12-18 01:37:56 UTC+8） |
| Gas | 1,147,927 × 1 gwei = 0.001147927 tBNB（首次广播因 gas 价格低于节点最低要求 0.1 gwei 被拒，未上链；改用 `--legacy --with-gas-price 1000000000` 成功） |
| 源码验证 | Sourcify **exact_match**（creation + runtime）：https://repo.sourcify.dev/97/0x0265276Af8E3a906EB23419B919B0aE13D3d3fB0 |
| 链上核对 | name=Unix32，symbol=U32，decimals=18，totalSupply=2,147,483,647 × 1e18；LP 1,073,741,824 / 社区 751,619,276 / 生态 279,172,874 / 运营 42,949,673；部署者 0 |
| 禁止地址 | eth_call 转给 0x0 → revert `ERC20InvalidReceiver`；转给 dEaD 和合约自身 → revert `TransferToUnusableAddress` |
| 流动性 | 未加（ADD_LIQUIDITY 关闭，PancakeSwap 暂不搞） |
| 事件日志器 | `tools/logger/u32_event_logger.py --config tools/logger/logger.config.json`，PID 在 `logs/logger.pid`，输出 `logs/logger.out`，日志 `logs/testnet/`。注意：官方 dataseed 对 eth_getLogs 返回 "limit exceeded"，日志器改用 `https://bsc-testnet-rpc.publicnode.com`；已加 POA 中间件（BSC 区块 extraData 超过 32 字节） |

实测转账：ops → community 1 U32（`0xb788d6d793b3cd07e583797053fa05c61fde6e2204c08c55e09c26a1570ce506`），community → ops 1 U32（`0x11fb02274ca0cb23dbd4ef7c5b9a1ea0b7b7a3c4c9f261f7e171429c1fb71ad3`），日志器实时记录两笔；之后 4 个余额恢复精确分配。
测试网前端演示构建：`/workspace/tx-src/u32-site/dist-demo97`（VITE_CHAIN_ID=97，合约地址为上面的测试网地址）。
