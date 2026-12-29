// Token information page for Unix32 (U32). Replaces the old USDT purchase page:
// U32 has no sale function; trading happens on PancakeSwap.
import React, { useState, useCallback, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import { useAccount, useConnect, useDisconnect, useReadContract, useSwitchChain } from 'wagmi';
import { erc20Abi, formatUnits } from 'viem';
import PropTypes from 'prop-types';
import { targetChain } from '../config/network';
import {
  TOKEN_NAME, TOKEN_SYMBOL, TOKEN_DECIMALS, TOTAL_SUPPLY_TEXT, TOKEN_ADDRESS,
  tokenExplorerUrl, pancakeSwapUrl, ALLOCATIONS,
} from '../config/token';

const CardSection = ({ title, children }) => (
  <section className="card p-6 rounded-lg shadow-lg hover:shadow-xl transition-shadow overflow-hidden">
    <h2 className="text-2xl font-semibold mb-4 glowing-text text-black-300 break-words max-w-full">{title}</h2>
    <div className="break-words max-w-full">{children}</div>
  </section>
);
CardSection.propTypes = { title: PropTypes.string.isRequired, children: PropTypes.node.isRequired };

function TokenInfo() {
  const { t } = useTranslation();
  const { address, isConnected, chain } = useAccount();
  const { connectAsync, connectors } = useConnect();
  const { disconnect } = useDisconnect();
  const { switchChainAsync } = useSwitchChain();
  const [message, setMessage] = useState('');
  const [copied, setCopied] = useState(false);
  const [pairCopied, setPairCopied] = useState(false);
  const [pending, setPending] = useState('');

  // Browser / injected wallet (MetaMask, OKX, Rabby, wallet DApp browsers) vs WalletConnect.
  const injectedConnector = connectors.find((c) => c.id === 'injected')
    || connectors.find((c) => c.type === 'injected');
  const walletConnectConnector = connectors.find((c) => c.id === 'walletConnect');
  const [hasInjected, setHasInjected] = useState(
    () => typeof window !== 'undefined' && !!window.ethereum,
  );
  useEffect(() => {
    // Some wallets inject window.ethereum slightly after the page loads.
    const check = () => setHasInjected(!!window.ethereum || connectors.some((c) => c.type === 'injected' && c.id !== 'injected'));
    check();
    const timer = setTimeout(check, 800);
    window.addEventListener('ethereum#initialized', check);
    return () => { clearTimeout(timer); window.removeEventListener('ethereum#initialized', check); };
  }, [connectors]);

  const { data: totalSupplyData } = useReadContract({
    address: TOKEN_ADDRESS || undefined, abi: erc20Abi, functionName: 'totalSupply', chainId: targetChain.id,
    query: { enabled: !!TOKEN_ADDRESS },
  });
  const { data: balanceData } = useReadContract({
    address: TOKEN_ADDRESS || undefined, abi: erc20Abi, functionName: 'balanceOf', args: [address],
    chainId: targetChain.id, query: { enabled: !!TOKEN_ADDRESS && !!address },
  });

  const onChainSupply = totalSupplyData !== undefined
    ? Number(formatUnits(totalSupplyData, TOKEN_DECIMALS)).toLocaleString('en-US') : null;
  const balance = balanceData !== undefined
    ? Number(formatUnits(balanceData, TOKEN_DECIMALS)).toLocaleString('en-US') : '-';

  const ensureChain = useCallback(async (connector) => {
    try {
      await switchChainAsync({ connector, chainId: targetChain.id });
    } catch (err) {
      // WalletConnect sessions may not allow programmatic switching; the wallet itself decides the chain.
      if (connector?.id !== 'walletConnect') throw err;
    }
  }, [switchChainAsync]);

  const handleConnect = useCallback(async (kind = 'injected') => {
    try {
      setMessage('');
      setPending(kind);
      let connector;
      if (!isConnected) {
        if (kind === 'walletConnect') {
          connector = walletConnectConnector;
          if (!connector) throw new Error(t('walletConnectUnavailable'));
        } else {
          connector = injectedConnector;
          if (!connector || !window.ethereum) throw new Error(t('noInjectedWallet'));
        }
        await connectAsync({ connector, chainId: targetChain.id });
      }
      await ensureChain(connector);
    } catch (err) {
      setMessage(err.shortMessage || err.message);
    } finally { setPending(''); }
  }, [isConnected, connectAsync, injectedConnector, walletConnectConnector, ensureChain, t]);

  // Switch-network button shown when the connected wallet is on another chain.
  const handleSwitch = useCallback(async () => {
    try {
      setMessage('');
      await switchChainAsync({ chainId: targetChain.id });
    } catch (err) { setMessage(err.shortMessage || err.message); }
  }, [switchChainAsync]);

  // EIP-747 wallet_watchAsset: asks the wallet (e.g. MetaMask) to show U32.
  const addToWallet = useCallback(async () => {
    setMessage('');
    try {
      if (!TOKEN_ADDRESS) throw new Error(t('tokenNotDeployed'));
      if (!window.ethereum) throw new Error(t('noWalletFound'));
      const ok = await window.ethereum.request({
        method: 'wallet_watchAsset',
        params: { type: 'ERC20', options: { address: TOKEN_ADDRESS, symbol: TOKEN_SYMBOL, decimals: TOKEN_DECIMALS } },
      });
      setMessage(ok ? t('addToWalletOk') : t('addToWalletCancelled'));
    } catch (err) { setMessage(err.message); }
  }, [t]);

  const copyAddress = useCallback(() => {
    if (!TOKEN_ADDRESS) return;
    navigator.clipboard.writeText(TOKEN_ADDRESS);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }, []);

  const rows = [
    [t('tokenName'), TOKEN_NAME],
    [t('tokenSymbol'), TOKEN_SYMBOL],
    [t('tokenDecimals'), String(TOKEN_DECIMALS)],
    [t('tokenTotalSupply'), `${TOTAL_SUPPLY_TEXT} ${TOKEN_SYMBOL}${onChainSupply ? ` (${t('tokenOnChain')}: ${onChainSupply})` : ''}`],
    [t('tokenNetwork'), `${targetChain.name} (chainId ${targetChain.id})`],
  ];

  return (
    <div className="container mx-auto px-4 pt-20 pb-12 min-h-screen">
      <Helmet>
        <title>{t('tokenInfoTitle')} - Unix32 (U32)</title>
        <meta name="description" content={t('tokenInfoIntro')} />
      </Helmet>

      <main className="space-y-8">
        <header className="text-center">
          <h1 className="text-4xl sm:text-5xl font-extrabold glowing-text fade-in">{t('tokenInfoTitle')}</h1>
          <p className="mt-4 max-w-3xl mx-auto">{t('tokenInfoIntro')}</p>
        </header>

                {import.meta.env.VITE_CHAIN_ID === '97' && (
          <section
            className="card p-5 sm:p-6 rounded-xl shadow-lg border border-cyan-400/35 overflow-hidden"
            aria-label={t('testnetBetaTitle')}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <span className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider px-3 py-1 rounded-full border border-cyan-400/40 bg-cyan-500/10 text-cyan-300">
                <span className="w-2 h-2 rounded-full bg-cyan-400" aria-hidden="true" />
                {t('testnetBetaBadge')}
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold mb-2 glowing-text break-words">
              {t('testnetBetaTitle')}
            </h2>
            <p className="text-sm sm:text-base opacity-85 mb-5 leading-relaxed">
              {t('testnetBetaSubtitle')}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <a
                href="https://pancakeswap.finance/swap?chain=bscTestnet&outputCurrency=0x0265276Af8E3a906EB23419B919B0aE13D3d3fB0"
                target="_blank"
                rel="noopener noreferrer"
                className="btn-primary w-full text-center px-4 py-3 text-sm font-semibold rounded-lg"
              >
                🥞 {t('testnetBetaSwapBtn')}
              </a>
              <a
                href="https://www.bnbchain.org/en/testnet-faucet"
                target="_blank"
                rel="noopener noreferrer"
                className="btn-ghost w-full text-center px-4 py-3 text-sm font-semibold rounded-lg"
              >
                ⛽ {t('testnetBetaTbnbBtn')}
              </a>
              <a
                href="https://t.me/Unix32bot?start=faucet"
                target="_blank"
                rel="noopener noreferrer"
                className="btn-ghost w-full text-center px-4 py-3 text-sm font-semibold rounded-lg"
              >
                💧 {t('testnetBetaFaucetBtn')}
              </a>
              <a
                href="https://t.me/Unix32bot?start=feedback"
                target="_blank"
                rel="noopener noreferrer"
                className="btn-ghost w-full text-center px-4 py-3 text-sm font-semibold rounded-lg"
              >
                🐞 {t('testnetBetaFeedbackBtn')}
              </a>
            </div>
            <div className="mt-4 pt-4 border-t border-white/10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs sm:text-sm">
              <div className="min-w-0">
                <span className="opacity-75 block sm:inline sm:mr-2">{t('testnetBetaPairLabel')}:</span>
                <span className="font-mono break-all text-cyan-300" dir="ltr">
                  0xA0570B4aBEFB07FdF1b593812358A28bE914F128
                </span>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText('0xA0570B4aBEFB07FdF1b593812358A28bE914F128');
                    setPairCopied(true);
                    setTimeout(() => setPairCopied(false), 2000);
                  }}
                  className="underline hover:text-cyan-300"
                >
                  {pairCopied ? t('copied') : t('copyAddressBtn')}
                </button>
                <a
                  href="https://testnet.bscscan.com/address/0xA0570B4aBEFB07FdF1b593812358A28bE914F128"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline hover:text-cyan-300"
                >
                  {t('testnetBetaViewPair')} ↗
                </a>
              </div>
            </div>
          </section>
        )}

        <CardSection title={t('tokenBasics')}>
          <table className="w-full text-left border-collapse">
            <tbody>
              {rows.map(([k, v]) => (
                <tr key={k} className="border-b border-gray-600">
                  <th className="py-2 pr-4 font-semibold w-1/3">{k}</th>
                  <td className="py-2 break-all">{v}</td>
                </tr>
              ))}
              <tr className="border-b border-gray-600">
                <th className="py-2 pr-4 font-semibold w-1/3">{t('tokenContract')}</th>
                <td className="py-2 break-all">
                  {TOKEN_ADDRESS ? (
                    <>
                      <span className="font-mono text-sm">{TOKEN_ADDRESS}</span>{' '}
                      <button onClick={copyAddress} className="underline ml-2">{copied ? t('copied') : t('copyAddressBtn')}</button>
                    </>
                  ) : t('tokenNotDeployed')}
                </td>
              </tr>
            </tbody>
          </table>
          <p className="mt-4 text-sm">{t('tokenRules')}</p>
          <div className="flex flex-wrap gap-3 mt-6">
            {pancakeSwapUrl ? (
              <a href={pancakeSwapUrl} target="_blank" rel="noopener noreferrer">
                <button className="btn-neon px-6 py-3">{t('tradeOnPancake')}</button>
              </a>
            ) : (
              <button className="btn-neon px-6 py-3 opacity-50" disabled>{t('tradeOnPancake')}</button>
            )}
            {tokenExplorerUrl ? (
              <a href={tokenExplorerUrl} target="_blank" rel="noopener noreferrer">
                <button className="btn-neon px-6 py-3">{t('viewOnBscScan')}</button>
              </a>
            ) : (
              <button className="btn-neon px-6 py-3 opacity-50" disabled>{t('viewOnBscScan')}</button>
            )}
            <button className="btn-neon px-6 py-3" onClick={addToWallet} disabled={!TOKEN_ADDRESS}>{t('addToWallet')}</button>
          </div>
          {targetChain.id === 97 && <p className="mt-3 text-sm italic">{t('testnetNotice')}</p>}
        </CardSection>

        <CardSection title={t('allocationTitle')}>
          <div className="overflow-x-auto [contain:inline-size]">
            <table className="w-full text-left border-collapse min-w-[520px]">
              <thead>
                <tr className="border-b border-gray-500">
                  <th className="py-2 pr-3">{t('allocRole')}</th>
                  <th className="py-2 pr-3">{t('allocPercent')}</th>
                  <th className="py-2 pr-3">{t('allocAmount')}</th>
                  <th className="py-2">{t('allocNoteHeader')}</th>
                </tr>
              </thead>
              <tbody>
                {ALLOCATIONS.map((a) => (
                  <tr key={a.key} className="border-b border-gray-700 align-top">
                    <td className="py-2 pr-3 font-semibold">{t(a.labelKey)}</td>
                    <td className="py-2 pr-3">{a.percent}</td>
                    <td className="py-2 pr-3 whitespace-nowrap">{a.amount} U32</td>
                    <td className="py-2 text-sm">{t(a.noteKey)}</td>
                  </tr>
                ))}
                <tr>
                  <td className="py-2 pr-3 font-bold">{t('allocTotal')}</td>
                  <td className="py-2 pr-3 font-bold">100%</td>
                  <td className="py-2 pr-3 font-bold whitespace-nowrap">2,147,483,647 U32</td>
                  <td />
                </tr>
              </tbody>
            </table>
          </div>
        </CardSection>

        <CardSection title={t('yourWallet')}>
          {isConnected ? (
            <div className="space-y-2">
              <p className="break-all">{t('account')}: {address}</p>
              <p>{t('yourBalance')}: {balance} U32</p>
              {chain?.id !== targetChain.id && (
                <button className="btn-neon px-5 py-2" onClick={handleSwitch}>{targetChain.name} →</button>
              )}
              <button className="underline block" onClick={() => disconnect()}>{t('disconnect')}</button>
            </div>
          ) : (
            <div>
              <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-3">
                {hasInjected && (
                  <button
                    className="btn-neon w-full sm:w-auto px-6 py-3 disabled:opacity-50"
                    onClick={() => handleConnect('injected')}
                    disabled={!!pending}
                  >
                    {pending === 'injected' ? t('connecting') : t('connectBrowserWallet')}
                  </button>
                )}
                {walletConnectConnector && (
                  <button
                    className="btn-neon w-full sm:w-auto px-6 py-3 disabled:opacity-50"
                    onClick={() => handleConnect('walletConnect')}
                    disabled={!!pending}
                  >
                    {pending === 'walletConnect' ? t('connecting') : t('connectWalletConnect')}
                  </button>
                )}
                <Link to="/network-help" className="underline sm:ml-1 self-start sm:self-center">{t('Help')}</Link>
              </div>
              <p className="mt-3 text-sm opacity-80">
                {hasInjected ? t('connectHintInjected') : t('connectHintNoInjected')}
              </p>
            </div>
          )}
          {message && <p className="mt-3 text-sm" role="status">{message}</p>}
        </CardSection>

        <p className="text-center text-sm italic">{t('noReturnsDisclaimer')}</p>
      </main>
    </div>
  );
}

export default TokenInfo;
