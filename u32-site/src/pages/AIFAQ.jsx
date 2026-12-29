import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';

function AIFAQ({ suggestedQuestions = [] }) {
  const { t } = useTranslation();
  const [query, setQuery] = useState('');
  const [response, setResponse] = useState('');
  const [loading, setLoading] = useState(false);

  const faqItems = t('faqItems', { returnObjects: true }); // 从翻译文件加载知识库

  const handleSubmit = () => {
    setLoading(true);
    setTimeout(() => { // 模拟加载延迟
      const userQuery = query.toLowerCase().trim();
      let bestMatch = null;
      let highestScore = 0;

      // 遍历知识库，计算匹配度
      faqItems.forEach(item => {
        let score = 0;
        item.keywords.forEach(keyword => {
          if (userQuery.includes(keyword.toLowerCase())) {
            score += 1;
          }
        });
        if (score > highestScore) {
          highestScore = score;
          bestMatch = item;
        }
      });

      if (bestMatch) {
        setResponse(bestMatch.answer);
      } else {
        setResponse(t('aiFAQNoMatch') || 'Sorry, I couldn’t find an answer. Try rephrasing your question or check our FAQs.');
      }
      setLoading(false);
    }, 500); // 模拟 0.5 秒延迟，增强“AI”感
  };

  return (
    <div className="p-4 rounded-lg bg-gray-900">
      <h3 className="text-lg font-semibold text-cyan-300 mb-2">{t('aiFAQTitle')}</h3>
      <input
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={t('aiFAQPlaceholder')}
        className="w-full p-2 rounded-lg bg-gray-800 text-gray-200 focus:outline-none focus:ring-2 focus:ring-cyan-400"
      />
      <div className="flex space-x-2 mt-2">
        {suggestedQuestions.map((q, i) => (
          <button
            key={i}
            onClick={() => setQuery(q)}
            className="text-cyan-300 hover:text-cyan-500 text-sm underline"
          >
            {q}
          </button>
        ))}
      </div>
      <button
        onClick={handleSubmit}
        disabled={loading}
        className="mt-2 p-2 bg-gradient-to-br from-cyan-500 to-cyan-600 text-white rounded-lg hover:from-cyan-600 hover:to-cyan-700"
      >
        {loading ? t('aiFAQLoading') : t('aiFAQSubmit')}
      </button>
      {response && (
        <div className="mt-4 p-4 bg-gray-900 rounded-lg text-gray-200">
          <p>{response}</p>
        </div>
      )}
    </div>
  );
}

export default AIFAQ;