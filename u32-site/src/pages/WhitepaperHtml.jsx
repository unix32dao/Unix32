import React, { memo } from 'react';
import { useTranslation } from 'react-i18next';
import { Helmet } from 'react-helmet-async';
import DOMPurify from 'dompurify';
import { useWhitepaperSections } from '../data/whitepaperSections';
import ContractAddresses from '../components/ContractAddresses';

const cleanContent = (text, preserveLineBreaks = true) => {
  let cleaned = text
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/`(.*?)`/g, '<code>$1</code>')
    .replace(/\*/g, '')
    .replace(/\$/g, '')
    .replace(/\\geqslant/g, '≥')
    .replace(/%/g, '%')
    .replace(/’/g, "'")
    .trim();

  const html = preserveLineBreaks ? cleaned.replace(/\n/g, '<br />') : cleaned;
  return DOMPurify.sanitize(html, {
    ALLOWED_TAGS: ['strong', 'code', 'em', 'b', 'br', 'a'],
    ALLOWED_ATTR: ['href', 'target', 'rel'],
  });
};

function WhitepaperHtml() {
  const { t, i18n } = useTranslation();
  const sections = useWhitepaperSections();
  const isRTL = i18n.language === 'ar';

  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: t('whitepaperTitle'),
    description: t('whitepaperMetaDescriptionWhitepaper'),
    url: 'https://unix32.com/whitepaper/html',
    image: {
      '@type': 'ImageObject',
      contentUrl: '/images/whitepaper-hero.webp',
      name: t('whitepaperImageAlt'),
      description: t('whitepaperImageAlt'),
      width: '1920',
      height: '1080'
    },
    mainEntity: {
      '@type': 'CreativeWork',
      name: t('whitepaperTitle'),
      description: t('whitepapersubContentIntroduction'),
      author: { '@type': 'Organization', name: 'Unix32' },
      datePublished: t('whitepaperDate'),
      inLanguage: i18n.language
    }
  };

  return (
    <div className="container mx-auto px-4 sm:px-6 lg:px-8 pt-20 min-h-screen">
      <Helmet>
        <title>{t('whitepaperTitle')} - Unix32 (HTML)</title>
        <meta name="description" content={t('whitepaperMetaDescriptionWhitepaper')} />
        <meta name="keywords" content={t('whitepaperMetaKeywordsWhitepaper')} />
        <meta property="og:title" content={t('whitepaperTitle')} />
        <meta property="og:description" content={t('whitepaperMetaDescriptionWhitepaper')} />
        <meta property="og:type" content="website" />
        <meta property="og:url" content="https://unix32.com/whitepaper/html" />
        <meta property="og:image" content="https://unix32.com/images/og-image-whitepaper.webp" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={t('whitepaperTitle')} />
        <meta name="twitter:description" content={t('whitepaperMetaDescriptionWhitepaper')} />
        <meta name="twitter:image" content="https://unix32.com/images/og-image-whitepaper.webp" />
        <script type="application/ld+json">{JSON.stringify(structuredData)}</script>
      </Helmet>

      <main aria-labelledby="whitepaper-heading" className="space-y-12">
        <header className="text-center">
          <h1 id="whitepaper-heading" className="glowing-text text-4xl sm:text-5xl md:text-6xl font-extrabold text-black-400 fade-in">
            {t('whitepaperTitle')}
          </h1>
        </header>

        {sections.map((section) => (
          <section
            key={section.id}
            id={`section-${section.id}`}
            className="card p-6 max-w-4xl mx-auto bg-gradient-to-br from-black-800 to-black-900 rounded-lg shadow-lg"
            dir={isRTL ? 'rtl' : 'ltr'}
          >
            <h2 className="text-2xl sm:text-3xl font-semibold text-black-400 mb-4">{section.title}</h2>
            {section.subSections?.map((sub, subIndex) => (
              <div key={subIndex} className="mb-6">
                <h3 className="text-xl font-semibold text-black-200 mb-3 flex items-center">
                  <span className={`inline-block w-2 h-2 rounded-full bg-black-200 ${isRTL ? 'ml-2' : 'mr-2'}`}></span>
                  {sub.subTitle}
                </h3>
                {sub.subTitle === t('whitepapersubTitleContractAddresses') ? (
                  <ContractAddresses />
                ) : (
                  <div className={`text-black-300 ${isRTL ? 'mr-4' : 'ml-4'}`}>
                    {sub.subContent.map((content, idx) => (
                      <div key={idx} className="mb-4">
                        {content.type === 'text' && (
                          <p dangerouslySetInnerHTML={{ __html: cleanContent(content.content, true) }} />
                        )}
                        {content.type === 'subtitle' && (
                          <h4 className="text-lg font-semibold text-black-200 flex items-center">
                            <span className={`inline-block w-2 h-2 rounded-full bg-black-200 ${isRTL ? 'ml-2' : 'mr-2'}`}></span>
                            {content.content}
                          </h4>
                        )}
                        {content.type === 'list' && (
                          <ul className={`list-disc ${isRTL ? 'pr-6' : 'pl-6'}`}>
                            {(isRTL ? content.items.slice().reverse() : content.items).map((item, itemIdx) => (
                              <li key={itemIdx} dangerouslySetInnerHTML={{ __html: cleanContent(item) }} />
                            ))}
                          </ul>
                        )}
                        {content.type === 'table' && (
                          <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse border border-black-700 min-w-[600px]">
                              <thead>
                                <tr className="border-b border-black-700 bg-black-700">
                                  <th className="py-3 px-3 text-left font-semibold text-sm text-white w-[20%] border border-black-600">类别</th>
                                  <th className="py-3 px-3 text-left font-semibold text-sm text-white w-[10%] border border-black-600">百分比</th>
                                  <th className="py-3 px-3 text-left font-semibold text-sm text-white w-[15%] border border-black-600">总枚数</th>
                                  <th className="py-3 px-3 text-left font-semibold text-sm text-white w-[30%] border border-black-600">锁期/释法</th>
                                  <th className="py-3 px-3 text-left font-semibold text-sm text-white w-[25%] border border-black-600">每月释放</th>
                                </tr>
                              </thead>
                              <tbody>
                                {content.data.map((row, rowIdx) => (
                                  <tr key={rowIdx} className="border-b border-black-700 hover:bg-black-950 transition-colors">
                                    <td className="py-2 px-3 text-xs font-medium text-black-200 border border-black-600 break-words">{row[0]}</td>
                                    <td className="py-2 px-3 text-xs font-medium text-black-200 border border-black-600 break-words">{row[1]}</td>
                                    <td className="py-2 px-3 text-xs font-medium text-black-200 border border-black-600 break-words">{row[2]}</td>
                                    <td className="py-2 px-3 text-xs text-black-300 border border-black-600 break-words max-h-16 overflow-y-auto">{row[3]}</td>
                                    <td className="py-2 px-3 text-xs text-black-300 border border-black-600 break-words">{row[4]}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </section>
        ))}

        <section className="py-6 max-w-4xl mx-auto">
          <figure>
            <img
              src="/images/whitepaper-hero.webp"
              srcSet="
                /images/whitepaper-hero-sm.webp 640w,
                /images/whitepaper-hero-md.webp 1280w,
                /images/whitepaper-hero.webp 1920w,
                /images/whitepaper-hero-sm.avif 640w,
                /images/whitepaper-hero-md.avif 1280w,
                /images/whitepaper-hero.avif 1920w
              "
              sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 33vw"
              alt={t('whitepaperImageAlt') || 'Unix32 Whitepaper Hero Image'}
              className="w-full brand-art object-contain aspect-[16/9]"
              loading="lazy"
              onError={(e) => (e.target.src = '/images/logo.webp')}
            />
            <figcaption className="text-center text-sm text-black-300 mt-2">
              {t('whitepaperImageAlt') || 'Illustration of Unix32 Whitepaper'}
            </figcaption>
          </figure>
        </section>
      </main>

      <button
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        className={`fixed bottom-4 ${isRTL ? 'left-4' : 'right-4'} w-12 h-12 bg-cyan-500 hover:bg-cyan-600 rounded-full shadow-lg flex items-center justify-center text-white transition-colors z-50`}
        aria-label={t('whitepaperBackToTop')}
      >
        ↑
      </button>
    </div>
  );
}

export default memo(WhitepaperHtml);