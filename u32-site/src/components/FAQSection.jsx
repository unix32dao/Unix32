import React, { memo, useState, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import DOMPurify from 'dompurify';
import PropTypes from 'prop-types';

const FAQItem = memo(({ faq, index, isOpen, toggleFAQ, t }) => {
  const safeTitle = faq.title || faq.q || t('faqDefaultTitle');
  const safeContent = faq.a || t('faqDefaultAnswer');

  return (
    <article className="border border-gray-200 dark:border-gray-700 rounded-xl mb-4 overflow-hidden transition-all duration-300 hover:shadow-lg">
      <button
        onClick={() => toggleFAQ(index)}
        className="w-full flex justify-between items-center p-4 bg-gray-50 dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors text-left focus:outline-none"
        aria-expanded={isOpen}
        aria-controls={`faq-content-${index}`}
        aria-label={t('toggleFAQ', { question: safeTitle })}
      >
        <span className="flex-1 font-semibold text-lg text-gray-800 dark:text-gray-200">
          {safeTitle}
        </span>
        <span className="text-gray-600 dark:text-gray-400 text-xl ml-4">
          {isOpen ? '−' : '+'}
        </span>
      </button>
      {isOpen && (
        <div
          id={`faq-content-${index}`}
          className="p-4 text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-900 transition-all duration-300"
          role="region"
          aria-labelledby={`faq-question-${index}`}
        >
          <div
            id={`faq-question-${index}`}
            dangerouslySetInnerHTML={{
              __html: DOMPurify.sanitize(safeContent, {
                ALLOWED_TAGS: ['a', 'b', 'strong', 'em', 'ul', 'li'],
                ALLOWED_ATTR: ['href', 'target', 'rel'],
              }),
            }}
          />
        </div>
      )}
    </article>
  );
});

FAQItem.propTypes = {
  faq: PropTypes.shape({
    q: PropTypes.string.isRequired,
    a: PropTypes.string.isRequired,
  }).isRequired,
  index: PropTypes.number.isRequired,
  isOpen: PropTypes.bool.isRequired,
  toggleFAQ: PropTypes.func.isRequired,
  t: PropTypes.func.isRequired,
};

function FAQSection({ faqs = [], sectionTitle = 'faqs' }) {
  const { t } = useTranslation();
  const [openFAQ, setOpenFAQ] = useState(null);

  const toggleFAQ = useCallback((index) => {
    setOpenFAQ((prev) => (prev === index ? null : index));
  }, []);

  return (
    <section className="rounded-2xl shadow-xl p-6 mb-8 bg-white dark:bg-gray-900">
      <h2 className="text-3xl font-bold mb-6 text-gray-800 dark:text-gray-200 glowing-text">
        {t(sectionTitle)}
      </h2>
      <div className="space-y-2">
        {faqs.length === 0 ? (
          <p className="text-gray-600 dark:text-gray-400">{t('noFAQs')}</p>
        ) : (
          faqs.map((faq, index) => (
            <FAQItem
              key={index}
              faq={faq}
              index={index}
              isOpen={openFAQ === index}
              toggleFAQ={toggleFAQ}
              t={t}
            />
          ))
        )}
      </div>
    </section>
  );
}

FAQSection.propTypes = {
  faqs: PropTypes.arrayOf(
    PropTypes.shape({
      q: PropTypes.string.isRequired,
      a: PropTypes.string.isRequired,
    })
  ),
  sectionTitle: PropTypes.string,
};

export default memo(FAQSection);