import React from 'react';
import { explorerUrl } from '../config/network';
import { useTranslation } from 'react-i18next';

const ContractAddresses = () => {
  const { t } = useTranslation();
  const contracts = [
    {
      name: 'Unix32 (U32)',
      address: import.meta.env.VITE_CONTRACT_ADDRESS || '—',
      explorerLink: `${explorerUrl}/token/${import.meta.env.VITE_CONTRACT_ADDRESS}`,
    },
  ];

  const copyAddress = (address) => {
    navigator.clipboard.writeText(address);
    alert(t('whitepaperCopy') || '地址已复制！');
  };

  return (
    <div className="space-y-4 overflow-x-auto">
      <table className="w-full text-left border-collapse border border-black-700 min-w-[400px]">
        <thead>
		<tr className="border-b border-black-700 hover:bg-black-950 transition-colors">
		  <th className="py-3 px-3 text-left font-semibold text-base w-[30%]">
			{t('whitepaperToken')}
		  </th>
		  <th className="py-3 px-3 text-left font-semibold text-base w-[50%]">
			{t('whitepaperAddress')}
		  </th>
		  <th className="py-3 px-3 text-left font-semibold text-base w-[20%]">
			{t('whitepaperContractOperate')}
		  </th>
		</tr>
        </thead>
        <tbody>
          {contracts.map((contract, index) => (
            <tr key={index} className="border-b border-black-700 hover:bg-black-950 transition-colors">
              <td className="py-2 px-3 text-base font-medium text-black-200 border border-black-600">{contract.name}</td>
              <td className="py-2 px-3 text-base font-mono text-black-200 border border-black-600 break-all">{contract.address}</td>
              <td className="py-2 px-3 border border-black-600">
                <div className="flex space-x-4">
                  <a
                    href={contract.address === '—' ? undefined : contract.explorerLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-cyan-600 hover:text-cyan-800"
                    aria-label={t('technicalviewOnBscScan')}
                  >
                    🔗
                  </a>
                  <button
                    disabled={contract.address === '—'}
                    onClick={() => copyAddress(contract.address)}
                    className="text-gray-400 hover:text-gray-200"
                    aria-label={t('whitepaperCopy')}
                  >
                    📋
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default ContractAddresses;