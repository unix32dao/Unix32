# Unix32 website

React 18 + Vite 6 website. The token contract is deployed on BNB Smart Chain testnet (chain 97). The configured target network is BSC testnet (97).

## Windows startup

Use Node.js 22 or 24. Open CMD or PowerShell in the project directory:

```powershell
cd C:\Unix32\u32-site
npm.cmd ci
npm.cmd run dev
```

Open the local URL printed by Vite (normally http://localhost:5173). Keep the terminal running. If PowerShell blocks npm.ps1, use npm.cmd; no execution-policy change is needed. If npm is missing from PATH, reopen the terminal after installing Node.js or use `& 'C:\Program Files\nodejs\npm.cmd' run dev` in PowerShell.

```powershell
npm.cmd run lint
npm.cmd run build
npm.cmd run preview
```

`npm start` is also an alias for the development server. Use `npm ci` to reproduce the lockfile rather than mixing package managers or old node_modules folders.

## Environment

Keep the existing `.env`. For a fresh checkout, copy `.env.example` to `.env`. Never put private keys or secrets in VITE_* variables: Vite includes these in browser code.

- VITE_CHAIN_ID: 97 (BSC testnet). Use 56 for a BSC mainnet deployment.
- VITE_RPC_URL / VITE_EXPLORER_URL: must match that chain; explorer URL is the root, without /tx.
- VITE_WALLETCONNECT_PROJECT_ID: optional; without it, browser-wallet connection remains available.
- VITE_CONTRACT_ADDRESS: the deployed U32 token contract (BSC testnet: 0x0265276Af8E3a906EB23419B919B0aE13D3d3fB0).
- VITE_PAYMENT_CONFIG_CONFIRMED: false for preview. Do not enable until deployment addresses, payment-token decimals, U32 pricing units, ABI and transaction behavior have been verified together.

Restart Vite after changing environment settings. The network configuration is shared by wallet setup, purchases, help and contract links. Empty governance configuration displays an explanatory message.

## Maintenance

ESLint 9 uses eslint.config.js and runs on Windows without shell-specific environment assignments. Pages load on demand. Removed the unused AppKit connection implementation and invalid legacy contract hook; wallet interaction uses Wagmi.

node_modules and dist are generated. This imported repository historically tracked both; .gitignore prevents new untracked generated files but does not remove already tracked entries. Existing user changes and deleted historical files were preserved.

Production hosting must serve index.html for application routes such as /purchase and /whitepaper. The current build still reports large wallet/translation/PDF bundles; these warnings do not stop the build.

No real wallet approvals, purchases or governance transactions were performed during validation.
