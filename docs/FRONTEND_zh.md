# Unix32 / TXQ 网站前端总结（用于细化 U32 代币设计与 MVP 步骤）

> 来源：`/workspace/tx-src/extracted/TX/TimeXQuant`（只读，没有运行里面任何脚本，没有 npm install）。
> 用户已确认：符号 **U32**，链 **BSC（主网 56 / 测试网 97）**，**无税**，**固定供应**。
> 截图：把压缩包里自带的构建产物 `dist/` 用 Python 静态服务器在本机打开，再用 headless Chrome 截图，没有执行项目的 npm 脚本。

---

## 1. 技术栈与目录结构

**技术栈**：React 18 + Vite 6 + Tailwind CSS 3 + react-router-dom 7 + i18next（40 种语言）+ wagmi 2 / viem 2 / ethers 6 + @tanstack/react-query + framer-motion + jsPDF（白皮书 PDF）+ DOMPurify + react-helmet-async（SEO）+ react-cookie-consent。Node 要求 22 或 24。

```
TimeXQuant/
├─ index.html              入口 HTML：标题 "TimeXQuant - TXQ"，SEO 描述（"quantifies time as a fixed digital asset"）
├─ package.json            依赖与脚本（dev / build / preview / lint / optimize-images）
├─ vite.config.js          Vite + node polyfills（Buffer/global，给 wagmi/ethers 用），jsx 用 React.createElement
├─ tailwind.config.js      动画 fadeIn / gradientFlow / scifiGradient，RTL 变体；没有自定义颜色
├─ postcss.config.js       tailwind + autoprefixer
├─ eslint.config.js        ESLint 9 + react / react-hooks 规则
├─ .stylelintrc.json / .prettierrc / svgo.config.cjs   代码风格、SVG 压缩
├─ .env / .env.example     前端环境变量（见下表）
├─ .gitignore              忽略 .env、node_modules、dist
├─ README.md               启动说明；写明"合约未部署、预览站禁用钱包交易、目标网络 Arbitrum One"
├─ 启动网站.bat            Windows 双击启动 dev server（找不到 npm 会提示）
├─ scripts/                图片优化脚本（optimize-images.js/.cjs、convert-logo.js）
├─ raw-images/             原始大图（22 张，压缩前素材）
├─ public/                 静态资源：fonts/（24 个 Noto 字体，PDF 用）、images/（各页插画 webp/avif 多尺寸、partners/ 合作方 logo、logo.js/day.js/night.js 为 base64 图）、favicon.ico
├─ dist/                   已构建好的静态站（可直接部署/预览）
├─ node_modules/           依赖（590MB）
└─ src/
   ├─ main.jsx             应用入口：Helmet + WagmiProvider + QueryClient + ThemeProvider + RouterProvider
   ├─ App.jsx              全局布局：导航栏 + 页面出口 + 页脚 + Cookie 同意弹窗；RTL 语言切换 dir
   ├─ router.jsx           路由表（11 条路由，页面按需懒加载）
   ├─ index.css            全局样式、主题变量、霓虹按钮、发光文字、卡片、响应式断点（589 行）
   ├─ i18n.js              i18next 初始化，40 种语言全部打包；语言记忆在 localStorage "timexquant-language"，回退英文
   ├─ wagmi.config.js      钱包配置：injected（MetaMask 等）+ 可选 WalletConnect
   ├─ abi/                 合约 ABI：TXQ.json/.js、TXQG.json/.js（治理）、USDT/BEP20/Arbitrum/Binance pegged USDT
   ├─ assets/              社交平台小图标（bilibili、zhihu、tiktok 等）
   ├─ config/network.js    目标链选择：按 VITE_CHAIN_ID 在 bsc / bscTestnet / arbitrum 中选，默认 42161
   ├─ context/ThemeContext.jsx  深色/浅色主题，切换 body 背景图 night.webp / day.webp
   ├─ data/whitepaperSections.js 白皮书章节内容（从翻译文件取文字）
   ├─ hooks/ , utils/      空目录
   ├─ i18n/                40 个语言 JSON（ar … zh），另有 pages/en/knowledgeBase.json（AI FAQ 知识库）
   ├─ components/
   │  ├─ Navbar.jsx        顶部导航：Logo、Home、More 下拉（About/Contact/Technical Docs）、Purchase TXQ、Whitepaper、语言、主题、手机汉堡菜单
   │  ├─ Footer.jsx        版权 "2025 TimeXQuant (TXQ)"、Code is Law、社交链接、回到顶部
   │  ├─ ContractAddresses.jsx 白皮书里的合约地址表（读环境变量）
   │  ├─ FAQSection.jsx    FAQ 折叠组件（另一份同名文件在 pages/）
   │  ├─ ResponsiveImage.jsx 响应式图片（avif/webp 多尺寸）
   │  ├─ ScifiIcon.jsx/.css  科幻渐变图标
   │  └─ ErrorBoundary.jsx   页面出错兜底
   └─ pages/
      ├─ Home.jsx              首页（Unix 时间戳计数）
      ├─ About.jsx             关于我们（使命、架构、路线图、团队、合作方）
      ├─ Purchase.jsx          USDT 购买 TXQ（钱包连接、授权、购买、销售统计、FAQ）
      ├─ Governance.jsx        治理（提案列表、投票、创建提案）
      ├─ Whitepaper.jsx        白皮书（生成并下载 PDF）
      ├─ WhitepaperHtml.jsx    白皮书 HTML 版
      ├─ TechnicalDocs.jsx     技术文档（合约地址、ABI、代币经济、安全）
      ├─ Community.jsx         社区（社群链接、活动、贡献、分享）
      ├─ Contact.jsx           联系方式（社交平台、邮箱、复制）
      ├─ PrivacyPolicy.jsx     隐私政策
      ├─ NetworkHelp.jsx       网络帮助（把目标链添加到 MetaMask）
      └─ MaxUnixTimeDisplay.jsx/.css、TeamMember(sList).jsx、AIFAQ.jsx、FAQSection.jsx  未被路由使用的旧组件
```

### 环境变量（只写含义，不写值）

| 变量 | 含义 | 当前状态 |
|---|---|---|
| VITE_CHAIN_ID | 目标链 ID（支持 42161 / 56 / 97） | 42161（Arbitrum One） |
| VITE_RPC_URL | 链的 RPC 地址，必须与链一致 | Arbitrum 公共 RPC |
| VITE_EXPLORER_URL | 区块浏览器根地址（不带 /tx） | arbiscan.io |
| VITE_WALLETCONNECT_PROJECT_ID | WalletConnect 项目 ID（可选，公开值） | 已设置 |
| VITE_CONTRACT_ADDRESS | 代币/销售合约地址 | 空 |
| VITE_USDT_ADDRESS | 支付用 USDT 地址 | 空 |
| VITE_TXQG_ADDRESS | 治理合约地址 | 空 |
| VITE_PAYMENT_CONFIG_CONFIRMED | 是否开启购买（只有 true 且地址合法才可交易） | false |

没有私钥或助记词；VITE_ 变量都会打进浏览器代码，本来就不能放秘密。

---

## 2. 页面逐页说明

导航栏：左上 Logo 文字 "TimeXQuant"（彩虹渐变流动）；右侧 Home、More ▾（About / Contact / Technical Docs）、Purchase TXQ、Whitepaper、语言下拉（English…）、主题切换（☼/☽）。Governance 和 Community 不在主导航里，只能从首页按钮/社区页链接进入。

### 2.1 首页 `/` — `src/pages/Home.jsx`
- 标题 **"Timestamp Tokens"** + 小标签 "TXQ"，副标题 "TimeXQuant: Quantizing Unix Timestamps into 2,147,483,647 TXQ Token · Decentralized Platform"。
- 介绍文案：把时间量化为 2,147,483,647 个独特数字资产，利用 Unix 32 位时间戳的稀缺性（到 2038 年），"Built on Arbitrum"。
- **Unix 32 位时间戳卡片**：每秒刷新的当前时间戳（例如 1797492055），下方 "Unix 32-bit Limit: 2147483647 (2038-01-19 03:14:07 UTC)"；到上限显示 "Limit Reached"。
- 三个霓虹按钮：Whitepaper / Purchase TXQ / Join Community。
- **Our Vision**：社区治理的去中心化平台，智能合约和链上透明。
- **TXQ Core Features**（3×3 卡片）：
  1. No Inflation, No Burning — 固定供应 2,147,483,647
  2. Airdrop Incentives — KYC 领 20 TXQ
  3. 95% Labor/Participation Rewards
  4. Community Consensus
  5. Decentralized Governance — 按持仓和锁仓时长计票
  6. Staking Rewards
  7. Trading and AMM Mechanism — 自由交易、无手续费，售罄后上 AMM
  8. Commercial Use
  9. Collectibles and NFT Minting — 时间戳 NFT
- 底部插画（TXQ 仪表盘风格图），Cookie 弹窗。

### 2.2 购买 `/purchase` — `src/pages/Purchase.jsx`
- 卡片 **Purchase Tokens**：
  - 顶部提示（预览状态）："Contracts have not been deployed yet. This site is a preview; approvals and purchases are unavailable."
  - 已连接时显示地址、TXQ Balance、USDT Balance；按钮：Approve USDT / Revoke Approval / Disconnect Wallet。
  - 输入购买数量，显示 Estimated Cost（USDT）和 Estimated Gas Fee；按钮 Purchase TXQ。提示 "Ensure sufficient ETH for gas fees."（Arbitrum 用 ETH）。
  - 未连接时显示 "Connect Wallet to Purchase" 和 Help → /network-help。
- 卡片 **Sale Statistics**：Total Supply 2,147,483,647 TXQ；Public Sale Allocation（链上读取，默认显示 429,496,729 = 20%）；Total Sold；Remaining Supply；Current Price（USDT/TXQ）；Incentive Pool；Incentives Distributed；Community Pool；Ecosystem Fund。备注 "All data is verifiable on Arbiscan"。
- 购买 FAQ：购买步骤（最低 10 TXQ）、定价与分配（FAQ 写公售 1 USDT/TXQ、20% 公售、单地址 1% 上限）、激励（空投、质押、推荐 10 TXQ、签到）、税费与安全（"TXQ transactions are tax-free"）。
- 购买插画。

### 2.3 治理 `/governance` — `src/pages/Governance.jsx`
- 标题 Governance，副标题 "Participate in TimeXQuant governance"。
- **Account Information**：Account、TXQ Balance（这里读的是治理合约的 balanceOf，但 TXQG ABI 里没有这个函数，属于 bug）。
- **Proposals**：提案列表（提案人、金额、收款地址、截止时间、状态、赞成/中立/反对票数），每个提案有 Vote Yes / Vote Middle / Vote No。未配置时显示 "Governance contract is not configured."。
- **Create Proposal** 表单：标题、描述、金额（TXQ）、收款地址。
- Governance FAQs：治理是什么、如何提案投票、DAO（"Q5 2025" 全面接管，替代 5/7 多签）。
- 治理插画。

### 2.4 关于 `/about` — `src/pages/About.jsx`
- About TimeXQuant 介绍 + 插画；About TimeXQuant 卡片（匿名开发者发起）。
- Our Mission（量化时间为数字资产，"built on Arbitrum"）、Vision、Goals（公售募资 → DAO）。
- Technical Architecture：Core Functions（"OpenZeppelin's UUPSUpgradeable"）、Transparency Commitment（Arbiscan）、Security Measures（ReentrancyGuard、SafeMath、多签、审计）。
- Roadmap Summary：短期 Q4 2025–Q2 2026（在 Arbitrum 部署、多签、1 USDT 固定价公售、AMM）、中期 Q3 2026–Q1 2027（质押、时间 NFT、跨链、DAO）、长期 Q2 2027 起。
- Core Team：列出 Alice Zhang、Bob Reyes、Chen Li、Dana Cruz（像占位名）。
- Partners：交易所 Binance、OKX；审计 CertiK、SlowMist；律所 DLA Piper；KYC Sumsub；Reown；Dune；营销 Coinbound；物流。这些是 logo 展示，**不代表真实合作关系**，上线前需核实或删除。
- Infrastructure：Blockchain Networks（Arbitrum、Ethereum、Polygon、BNB Chain）、Wallets（MetaMask、WalletConnect、Coinbase Wallet）。
- 社区参与、合作愿景；FAQ（固定供应、激励、架构、治理、愿景）。

### 2.5 白皮书 `/whitepaper` — `src/pages/Whitepaper.jsx` 与 `/whitepaper/html`
- 页面：标题 "TimeXQuant Whitepaper"，按钮 Download PDF、View HTML Version，下面直接显示白皮书正文。
- 章节：Introduction、TXQ Details、Technical Architecture、Governance Process、Roadmap、Risks and Mitigations、Community Participation、Contract Details、Conclusion；中间插入 **Token Distribution and Vesting Schedule** 表和 **Contract Addresses** 表。
- 关键数字：
  - ERC-20，固定总量 **2,147,483,647**，18 位小数，"Blockchain: Arbitrum"。
  - 分配表：空投 15%（322,122,547）、公开发售 20%（429,496,729，单地址限购 1%，6 个月分阶段释放）、创始团队 5%（107,374,182，锁 10 年按月释放）、市场 15%、安全 10%（锁 10 年）、投资人 15%（锁 5 年）、开发维护 10%（锁 10 年）、法律合规 10%（锁 10 年）。
  - 公售价格 1 USDT/TXQ；转账**免税**；"No inflation or burning"。
  - 合约地址表写的是 TXQ `0xC63f…D50A`、USDT `0x68d2…9C04`（BSC 测试网上的旧部署，仅 PDF 里硬编码）。
  - 版本 0.3，October 2025。

### 2.6 技术文档 `/technical-docs` — `src/pages/TechnicalDocs.jsx`
- Introduction；**Contract Addresses**：TXQ 和 USDT 都写死为 `0x0000…0000`，链接指向 **bscscan.com**（和当前 Arbitrum 配置不一致）。
- **Smart Contract ABI**：可展开/复制（显示 TXQ ABI）。
- Key Functions：purchaseTokens（用 USDT 购买）、transfer（"Transfer TXQ with a 0.1% tax fee" —— 与白皮书"免税"矛盾）、vote、createProposal、executeProposal。
- Token Economics：Total Supply、Sale、Incentive、Community、Ecosystem、Founder Pool（对应 TXQ 合约的 30/20/20/20/10）。
- Security：防重入、溢出检查、角色权限、紧急 pause/unpause；Contribute（GitHub）；FAQ。

### 2.7 社区 `/community` — `src/pages/Community.jsx`
- Introduction；Governance（链接到 /governance，说明投票权重按持仓和持有时长，每 90 天减半）；Participation（Discord、Telegram、Twitter 链接）；Activities（Q1–Q3 2025 活动）；Contribution（GitHub）；FAQ；分享到 Twitter / Telegram。

### 2.8 联系 `/contact` — `src/pages/Contact.jsx`
- Follow Us：Twitter、GitHub、Facebook、LinkedIn、Instagram、Reddit、YouTube、Medium、Pinterest、VK、知乎、Bilibili、TikTok。
- Contact Methods：邮箱、Telegram、Discord、Signal、微信、KakaoTalk。每项带复制按钮。没有留言表单。

### 2.9 隐私政策 `/privacy-policy` — `src/pages/PrivacyPolicy.jsx`
- 分类：数据处理、用户权利、区块链相关、第三方服务（提到 Web3Modal、ethers.js、Google Analytics）、合规、政策管理；底部 FAQ。

### 2.10 网络帮助 `/network-help` — `src/pages/NetworkHelp.jsx`
- 把目标网络添加到 MetaMask（wallet_addEthereumChain）。**翻译缺失**：页面显示的是键名 "networkHelp"、"networkHelpIntro" 等原文；当前显示 "Arbitrum One → MetaMask"。

---

## 3. 关键交互点

### 3.1 钱包连接与切链
文件：`src/wagmi.config.js`、`src/config/network.js`、`src/pages/Purchase.jsx`

```js
// src/config/network.js
const chainId = Number(import.meta.env.VITE_CHAIN_ID || 42161);
export const targetChain = [bsc, bscTestnet, arbitrum].find((chain) => chain.id === chainId);

// src/wagmi.config.js
connectors: [
  injected(), // 支持 MetaMask 等浏览器钱包
  ...(import.meta.env.VITE_WALLETCONNECT_PROJECT_ID ? [walletConnect({ projectId: ... })] : []),
],

// Purchase.jsx handleConnect
if (!isConnected) {
  if (!connectors[0]) throw new Error('No wallet connector available');
  await connectAsync({ connector: connectors[0], chainId: targetChain.id });
}
await switchChainAsync({ chainId: targetChain.id });
```
说明：钱包连接只在购买页/治理页内部，导航栏没有"连接钱包"按钮。连接用第一个连接器（通常是 injected）。链不对时显示 "Arbitrum One →" 按钮切链；`/network-help` 可把链添加到钱包。

### 3.2 USDT 授权 → 购买
文件：`src/pages/Purchase.jsx`，ABI `src/abi/TXQ.json`

```js
const paymentConfigured =
  import.meta.env.VITE_PAYMENT_CONFIG_CONFIRMED === 'true' &&
  isAddress(CONTRACT_ADDRESS || '') && isAddress(USDT_ADDRESS || '');

// 授权金额 = 数量 × 链上价格 × 10^usdtDecimals / 1e36（向上取整）
const numerator = parsedAmount * salePriceData * (10n ** BigInt(usdtDecimals));
const usdtCostBigInt = (numerator + 10n ** 36n - 1n) / 10n ** 36n;
await approveUSDT({ address: USDT_ADDRESS, abi: usdtAbi, functionName: 'approve',
                    args: [CONTRACT_ADDRESS, usdtCostBigInt] });

// 购买
if (Number(amount) < 10) throw new Error(t('minPurchase', { min: 10 }));
await purchaseTxqTokens({ address: CONTRACT_ADDRESS, abi: txqAbi,
                          functionName: 'purchaseTokens', args: [parseUnits(amount, 18)] });
const receipt = await publicClient.waitForTransactionReceipt({ hash: tx });
```
说明：流程是"输入数量 → Approve USDT（按本次金额授权）→ Purchase TXQ → 等回执 → 刷新余额"。撤销授权就是 approve(合约, 0)。页面还会读链上 `soldAmount`、`getSalePrice`、`SALE_ALLOCATION`、`INCENTIVE_POOL` 等做统计。当前因为地址为空、开关为 false，按钮全部禁用。
**对 U32 的意义**：U32 本身是普通 ERC-20，没有 purchaseTokens。如果以后要在网站上卖 U32，需要单独的销售合约；如果只上 PancakeSwap，购买页可以改成"去 PancakeSwap 交易"的链接。

### 3.3 治理
文件：`src/pages/Governance.jsx`，ABI `src/abi/TXQG.js`

```js
const contract = new ethers.Contract(TXQG_ADDRESS, TXQG_ABI, provider);
const count = await contract.proposalCount();
for (let i = 1; i <= Number(count); i++) { const proposal = await contract.proposals(i); ... }

await vote({ address: TXQG_ADDRESS, abi: TXQG_ABI, functionName: 'vote', args: [proposalId, supportType] });
await createProposal({ address: TXQG_ADDRESS, abi: TXQG_ABI, functionName: 'createProposal',
  args: [ethers.parseEther(amount), recipient, title, description] });
```
说明：提案列表用 ethers 直接读 RPC（不需要连接钱包）；投票和创建提案用 wagmi 写入。TXQG 是"资金提案"型治理（提案带金额和收款人），源码不在包里。它没有 executeProposal 的前端按钮。对固定供应、无管理员的 U32 来说，治理页不是 MVP 必需。

### 3.4 Unix 时间戳计数（首页核心视觉）
文件：`src/pages/Home.jsx`

```js
const MAX_UNIX32_TIMESTAMP = 2147483647;
const [timestamp, setTimestamp] = useState(() => Math.floor(Date.now() / 1000));
useEffect(() => {
  if (timestamp >= MAX_UNIX32_TIMESTAMP) return;
  const timer = setInterval(() => {
    const now = Math.floor(Date.now() / 1000);
    setTimestamp(now <= MAX_UNIX32_TIMESTAMP ? now : MAX_UNIX32_TIMESTAMP);
  }, 1000);
  return () => clearInterval(timer);
}, [timestamp]);
```
说明：这是一个"向上走"的实时时钟，不是倒计时；到 2038-01-19 03:14:07 UTC 停止。它把"总量 = 2^31−1"这个概念可视化，U32 名字也来自这里，建议保留。

### 3.5 多语言切换
文件：`src/i18n.js`、`src/components/Navbar.jsx`

```js
i18n.use(LanguageDetector).use(initReactI18next).init({
  resources: { en: { translation: en }, zh: { translation: zh }, ... },
  fallbackLng: 'en',
  detection: { order: ['localStorage'], lookupLocalStorage: 'timexquant-language', caches: ['localStorage'] },
});
// Navbar.jsx
i18n.changeLanguage(lang).then(() => { setIsLangDropdownOpen(false); setIsMobileMenuOpen(false); });
```
说明：40 种语言全部打进主包（翻译文件共 2.8MB），这是主 JS 包 3.1MB 的主要原因之一。阿拉伯语、希伯来语、波斯语、乌尔都语自动切 RTL。zh.json 只有 705 个键，英文有 795 个，中文有缺漏；networkHelp 相关键所有语言都没有。

### 3.6 白皮书 PDF 生成
文件：`src/pages/Whitepaper.jsx`

```js
const doc = new jsPDF({ compress: true });
doc.addImage(logoBase64, 'PNG', pageWidth / 2 - 20, y, 40, 40, undefined, 'FAST');
// 遍历 useWhitepaperSections() 的章节，插入分配表与合约地址表（jspdf-autotable）
doc.save(`TXQ-Whitepaper_${i18n.language}.pdf`);
```
说明：PDF 在浏览器里按当前语言生成，按语言加载 `/fonts/NotoSans*.ttf`（24 个字体共 47MB，只在下载时按需取）。Logo 用 base64（`public/images/logo.js`，1.7MB）。PDF 里硬编码了旧的测试网合约地址。

### 3.7 主题切换与其他
- `ThemeContext.jsx`：默认深色；切换时给 body 加 dark-theme / light-theme，并把背景换成 night.webp / day.webp。主题不记忆，刷新回到深色。
- FAQ 折叠：`Purchase.jsx` 内的 FAQItem，答案经 DOMPurify 过滤后渲染。
- 复制：`ContractAddresses.jsx`、`Contact.jsx`、`TechnicalDocs.jsx` 用 navigator.clipboard 复制地址。
- 表单：只有购买数量输入和治理创建提案表单，没有联系表单。
- Cookie 同意弹窗（`App.jsx`，cookie 名 timexquant-cookie-consent，150 天）。

---

## 4. 设计风格

**配色**（来自 `src/index.css`）
| 用途 | 颜色 |
|---|---|
| 主色（青色） | #00e6e6 |
| 辅色（紫色） | #9933ff |
| 深色主题背景 | #000000 + night.webp 科幻城市背景图 |
| 深色主题文字 | #ffffff；正文 #cffafe（cyan-100）、#e5e7eb |
| 浅色主题背景 | #87ceeb（天蓝色）+ day.webp |
| 浅色主题文字 | #1a1a1a |
| 卡片背景 | 深色 rgba(26,32,44,.8)；浅色 rgba(250,250,250,.8) |
| 彩虹渐变（Logo、导航文字） | #19e6ff → #00b7eb → #f0f → #ffbd00 → #2fff00 |
| 霓虹按钮 | 青色→紫色渐变 linear-gradient(45deg, #00e6e6, #9933ff)，外发光 |
| 回到顶部按钮 | #06b6d4 → #2563eb |
| More 下拉面板 | #111c2d，悬停 #67e8f9 |

**字体**：正文 `'NotoSansSC', sans-serif`，RTL 用 NotoSansArabic；但页面里没有 @font-face，实际显示取决于系统字体（Noto 字体只给 PDF 用）。基础字号 18px。

**布局**：固定顶部半透明导航；内容居中，最大宽度约 1024px（max-w-5xl）；每个区块是一张圆角 30px 的卡片，带青色外发光，悬停上浮；页脚居中。

**动效**：Logo 和导航文字彩虹渐变流动（scifiGradient 6s）；标题青色发光呼吸（glow）；淡入上移（fadeIn）；按钮悬停放大 1.05；About 页合作方 logo 用 framer-motion；支持系统"减少动态效果"设置。

**主题**：深色为主（默认），可切换浅色（天蓝背景）。截图均为深色默认。

**响应式**：md（768px）以下导航变汉堡菜单；sm 以下卡片缩小、按钮变小；375px 以下字号再缩小；数字时间戳用 4xl→7xl 自适应。移动端截图显示布局正常，内容单列。

**图片素材**：每页有 AI 风格科幻插画（home-hero、purchase-hero、governance-hero 等，webp + avif，sm/md/full 三档）；背景图是蓝色霓虹城市/电路网格；合作方 logo 在 public/images/partners。

**整体感觉**：深色赛博朋克/科幻风，黑底 + 青色霓虹 + 紫色点缀 + 彩虹渐变字，玻璃质感半透明卡片。适合保留作为 U32 的视觉基础，只需换品牌文字和 logo。

**截图**（`/workspace/tx-src/unix32/shots/`）：11 个页面 × 桌面 1440px 宽 / 手机 390px 宽，每张截取页面顶部 2600px / 2200px。

---

## 5. 切换到 U32（BSC）需要改的地方

### 5.1 品牌文字 TXQ / TimeXQuant → Unix32 / U32
- `index.html`：title "TimeXQuant - TXQ"、description、keywords。
- `src/components/Navbar.jsx` 第 111 行 Logo 文字 "TimeXQuant"；`Footer.jsx` "2025 TimeXQuant (TXQ)"；`ErrorBoundary.jsx` "TimeXQuant — Home"。
- `src/App.jsx` cookie 名 "timexquant-cookie-consent"；`src/i18n.js` 存储键 "timexquant-language"（可改可不改）。
- `src/i18n/*.json`：40 个语言文件，每个约 236 处 TXQ/TimeXQuant，合计约 1 万处；中文 212 处。建议写一个脚本批量替换，再人工检查 zh、en。
- `src/pages/*` 里的硬编码：SEO 结构化数据里的 name 'TimeXQuant'、图片 alt、timexquant.com 链接；`Purchase.jsx` 里 " TXQ" 单位后缀。
- `Whitepaper.jsx` 下载文件名 `TXQ-Whitepaper_*.pdf`；PDF 里的 Logo 图片（logo.js）和背景图里如果有 TXQ 字样需要重新出图。
- 插画里带 "TXQ"/"TIMEXQUANT" 字样（截图可见），需要重做或接受保留。
- `package.json` name "timexquant-website"；README、启动脚本标题。

### 5.2 链：Arbitrum → BSC
- `.env` / `.env.example`：`VITE_CHAIN_ID=56`（测试阶段 97）；`VITE_RPC_URL` 改为 BSC RPC（如 https://bsc-dataseed.bnbchain.org 或测试网 https://data-seed-prebsc-1-s1.bnbchain.org:8545）；`VITE_EXPLORER_URL` 改为 https://bscscan.com（测试网 https://testnet.bscscan.com）。
- `src/config/network.js`：默认值 `|| 42161` 改为 `|| 56`（代码已支持 bsc / bscTestnet）。
- 文案里的 "Arbitrum"、"Arbiscan"（en、zh、ar 等翻译文件，About、Purchase、白皮书）；"Ensure sufficient ETH for gas fees" → BNB。
- `TechnicalDocs.jsx`：合约地址写死 0x0000…，建议改为读环境变量；BscScan 链接方向是对的。
- `Whitepaper.jsx` PDF 合约地址硬编码（0xC63f…、0x68d2…），改为新地址或删除。
- About 页 Infrastructure 的链 logo 顺序可把 BNB Chain 放第一。
- `NetworkHelp.jsx`：补上缺失的翻译键；按钮会自动显示目标链名。

### 5.3 ABI 与页面取舍
- U32 是标准 ERC-20（加 burn、permit），没有 `purchaseTokens`、`soldAmount`、`getSalePrice`、各池常量。所以 `src/abi/TXQ.json` 不能再用；如果只展示余额，直接用 viem 的 `erc20Abi` 即可。
- **购买页 /purchase**：建议 MVP 改成"代币信息页"：显示 U32 合约地址、总量、持有余额、"在 BscScan 查看"、"在 PancakeSwap 交易"按钮；去掉 USDT 授权/购买逻辑。若以后要做链上认购，再接独立销售合约。
- **治理页 /governance**：U32 没有治理合约，建议 MVP 先隐藏（路由和链接去掉），以后需要再做。
- `TechnicalDocs.jsx`：删掉"0.1% tax"描述（U32 无税）、升级/暂停描述（U32 不可升级、无暂停），ABI 换成 U32 的标准 ERC-20 ABI。
- 白皮书：链改 BSC，分配表按最终方案改，去掉公售价格等不适用内容或标注"待定"，删除旧地址。
- 首页特性卡片里的空投、质押、NFT 等承诺，建议改成与 U32 实际功能一致，避免过度承诺。

---

## 6. 建议的 MVP 步骤（仅为建议，需你确认）

1. **定稿 U32 参数**：分配比例（白皮书/两个旧合约三套数字不一致）、各部分接收地址（多签、VestingWallet）、锁仓期。
2. **BSC 测试网（97）部署**：用测试 BNB 部署 `Unix32.sol`，接收地址先用测试地址；记录合约地址和部署交易。部署需你自己的钱包签名。
3. **测试网验证**：在 testnet.bscscan.com 验证源码（开源），检查 name/symbol/decimals/totalSupply、各地址余额、转账无税。
4. **前端切换**：按第 5 节改品牌、链配置、ABI、页面；在测试网连钱包测试"添加 U32 到钱包"、余额显示、浏览器链接。
5. **主网（56）部署**：部署时把各份额直接发给 **Safe 多签**（如 3/5，成员由你定）和 **OpenZeppelin VestingWallet**（团队/投资人锁仓）；部署后合约无管理员，无法再改。
6. **主网验证 + 前端上线**：BscScan 验证源码，前端填入主网地址；发布前检查文案无收益承诺。
7. **PancakeSwap 流动性**：由多签在 PancakeSwap V2/V3 建 U32/USDT 或 U32/BNB 池并添加流动性；建议锁定 LP（锁仓平台）并公开锁仓证明。初始价格、流动性金额由你决定。
8. **可选**：第三方审计、代币信息提交（BscScan 代币资料、CoinGecko 等）。

---

## 7. 截图清单

见 `/workspace/tx-src/unix32/shots/`：home、about、contact、community、privacy-policy、whitepaper、whitepaper_html、technical-docs、purchase、governance、network-help，各有 `_desktop.png`（1440×2600）和 `_mobile.png`（390×2200）。

---

## 8. 品牌、官方账号与域名更新（2026-12-18）

| 项目 | 内容 |
|---|---|
| 对外网站 | unix32.com（https://unix32.com） |
| 内部网站 | unix32.org（仅内部使用，不在对外网站公开链接） |
| X / Twitter | @unix32founder（https://x.com/unix32founder） |
| Telegram 频道 | @Unix32（https://t.me/Unix32） |
| Telegram 机器人 | @unix32bot（https://t.me/unix32bot） |
| 官方邮箱 | 计划 admin@unix32.com，尚未启用，网站暂不显示（`src/config/brand.js` 中注释保留） |

本轮前端改动（`/workspace/tx-src/u32-site`）：
- 新增 `src/config/brand.js`：集中保存网站地址、X、Telegram 频道、机器人链接和 `SAME_AS` 列表。
- 页脚：只保留 X @unix32founder、Telegram 频道 @Unix32、机器人 @unix32bot；删除 Discord、GitHub。
- 联系页：原 13 个社交平台 + 6 种联系方式，改为 X、Telegram 频道、Telegram 机器人、官网 unix32.com；删除旧邮箱。
- 社区页：链接改为 Telegram 频道、Telegram 机器人、X；删除 GitHub 按钮；分享按钮改用 x.com / t.me 分享链接并指向 unix32.com。
- 关于页：删除 GitHub“贡献代码”按钮；结构化数据 sameAs 改为新账号。
- 各页 meta / canonical / 结构化数据中的 timexquant.com 改为 unix32.com。
- 40 个语言文件：替换剩余旧账号、旧域名、旧邮箱；清理 DAO/治理表述；其他语言中被改写的条目改为英文（回退）。
- `package.json` / `package-lock.json` 名称改为 unix32-website；README、启动脚本标题改为 Unix32；`.env` 删除无用的旧变量。
- 图片未改动，待重绘清单见 `/workspace/tx-src/u32-site/IMAGES_TODO.md`。
