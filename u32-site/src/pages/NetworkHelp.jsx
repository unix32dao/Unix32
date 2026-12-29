import React from 'react';
import { targetChain, rpcUrl, explorerUrl } from '../config/network';
import { useTranslation } from 'react-i18next';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';

const NetworkHelp = () => {
  const { t } = useTranslation();

  const addNetwork = async () => {
    // 检查是否存在 window.ethereum
    if (window.ethereum) {
      try {
        // 请求添加 BSC 网络
        await window.ethereum.request({
          method: 'wallet_addEthereumChain',
          params: [
            {
              chainId: `0x${targetChain.id.toString(16)}`, // BSC 网络的 Chain ID
              chainName: targetChain.name, // BSC 网络名称
              nativeCurrency: targetChain.nativeCurrency,
              rpcUrls: [rpcUrl], // BSC RPC URL
              blockExplorerUrls: [explorerUrl], // BSC 区块浏览器 URL
            },
          ],
        });
      } catch (err) {
        // 弹出错误信息
        alert(`${t('addBscFail')}: ${err.message}`);
      }
    } else {
      // 如果没有找到 Ethereum 钱包，提示用户安装 MetaMask 或支持的钱包应用
      alert("请安装并启用 MetaMask 或支持的以太坊钱包应用。");
    }
  };

  return (
    <div className="container mx-auto p-8 pt-20 min-h-screen text-white">
      <Helmet>
        <title>{t('networkHelp')} - Unix32</title>
      </Helmet>

      <h1 className="text-4xl font-bold text-black-400 mb-8">
        {t('networkHelp')}
      </h1>

      <div className="card bg-cyan-500 p-6 rounded-xl border border-black-700 text-black-300">
        <p className="text-black-300 mb-2">{t('networkHelpIntro')}</p>

        <ol className="list-decimal ml-6 mb-6 space-y-2 text-black-300 text-base">
          <li>{t('stepConnectWallet')}</li>
          <li>{targetChain.name}</li>
          <li>{t('stepConfirmInWallet')}</li>
        </ol>

        <button
          onClick={addNetwork}
          className="px-5 py-3 bg-blue-500 hover:bg-blue-600 rounded-lg text-white font-medium transition-colors"
        >
          {targetChain.name} → MetaMask
        </button>

        <div className="mt-8">
          <Link
            to="/purchase"
            className="inline-block mt-6 text-black-300 underline hover:text-black-500"
          >
          </Link>
        </div>
      </div>
    </div>
  );
};

export default NetworkHelp;