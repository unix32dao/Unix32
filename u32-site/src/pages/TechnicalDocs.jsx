import React, { useState, useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Helmet } from 'react-helmet-async';
import { CopyToClipboard } from 'react-copy-to-clipboard';
import CONTRACT_ABI from '../abi/U32.json';
import { TOKEN_ADDRESS, tokenExplorerUrl, ALLOCATIONS } from '../config/token';

// 通用 CardSection 组件
const CardSection = ({ title, children, className = '' }) => (
  <section
    className={`card p-6 rounded-lg shadow-lg hover:shadow-xl transition-shadow duration-300 bg-white bg-opacity-80 ${className}`}
  >
    <h2 className="text-2xl font-semibold mb-4 glowing-text text-black-300">{title}</h2>
    {children}
  </section>
);

function TechnicalDocs() {
  const { t } = useTranslation();
  const [isAbiExpanded, setIsAbiExpanded] = useState(false);
  const [copied, setCopied] = useState({ u32: false, abi: false });

  const toggleAbi = useCallback(() => setIsAbiExpanded((prev) => !prev), []);

  const handleCopy = useCallback((key) => {
    setCopied((prev) => ({ ...prev, [key]: true }));
    setTimeout(() => setCopied((prev) => ({ ...prev, [key]: false })), 2000);
  }, []);

  const scrollToTop = useCallback(() => window.scrollTo({ top: 0, behavior: 'smooth' }), []);

  const contractAddresses = [
    {
      name: 'U32 (Unix32) Contract Address',
      address: TOKEN_ADDRESS || '—',
      bscScanLink: tokenExplorerUrl || undefined,
      key: 'u32',
    },
  ];

  // 简化后的FAQ数据，直接嵌入
  const simplifiedFaqs = useMemo(() => [
    { q: t('technicalFAQ1Title'), a: t('technicalFAQ1Content') },
    { q: t('technicalFAQ2Title'), a: t('technicalFAQ2Content') },
    { q: t('technicalFAQ3Title'), a: t('technicalFAQ3Content') },
  ], [t]);

  const imageSchema = useMemo(
    () => ({
      '@context': 'https://schema.org',
      '@type': 'ImageObject',
      contentUrl: '/images/technical-docs-illustration.webp',
      name: t('technicalImageAlt') || 'Unix32 Technical Docs Illustration',
      description: t('technicalImageCaption') || 'A visual representation of Unix32’s technical infrastructure.',
      width: '1920',
      height: '1080',
    }),
    [t]
  );

  const faqSchema = useMemo(
    () => ({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: simplifiedFaqs.map((faq) => ({
        '@type': 'Question',
        name: faq.q,
        acceptedAnswer: { '@type': 'Answer', text: faq.a },
      })),
    }),
    [simplifiedFaqs]
  );

  return (
    <div className="container mx-auto px-4 sm:px-6 lg:px-8 pt-20 min-h-screen">
      <Helmet>
        <title>{t('technicalDocs')} - Unix32</title>
        <meta name="description" content={t('technicalmetaDescriptionTechnicalDocs')} />
        <meta name="keywords" content={t('technicalmetaKeywordsTechnicalDocs')} />
        <meta property="og:title" content={t('technicalDocs')} />
        <meta property="og:description" content={t('technicalmetaDescriptionTechnicalDocs')} />
        <meta property="og:type" content="website" />
        <meta property="og:url" content="https://unix32.com/technical-docs" />
        <meta property="og:image" content="https://unix32.com/images/og-image-technical-docs.webp" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={t('technicalDocs')} />
        <meta name="twitter:description" content={t('technicalmetaDescriptionTechnicalDocs')} />
        <meta name="twitter:image" content="https://unix32.com/images/og-image-technical-docs.webp" />
        <script type="application/ld+json">{JSON.stringify(imageSchema)}</script>
        <script type="application/ld+json">{JSON.stringify(faqSchema)}</script>
      </Helmet>

      <main aria-labelledby="technical-docs-heading" className="space-y-12">
        <header className="text-center">
          <h1
            id="technical-docs-heading"
            className="text-4xl sm:text-5xl md:text-6xl font-extrabold glowing-text text-black-200 fade-in"
          >
            {t('technicalDocs')}
          </h1>
        </header>

        <CardSection title={t('technicalIntroduction')}>
          <p className="text-black-200 text-base sm:text-lg ml-4">{t('technicalIntroductionDesc')}</p>
        </CardSection>

        <CardSection title={t('technicalcontractaddresses')}>
          {contractAddresses.map((contract) => (
            <div key={contract.key} className="text-black-200 mb-4 ml-4">
              <strong>{contract.name}:</strong>{' '}
              <span className="text-black-600">{contract.address}</span>
              <div className="inline-flex items-center ml-2 space-x-2">
                <a
                  href={contract.bscScanLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-black-600 hover:text-black-800"
                  aria-label={t('technicalviewOnBscScan')}
                >
                  ◎
                </a>
                <CopyToClipboard text={contract.address} onCopy={() => handleCopy(contract.key)}>
                  <button
                    className="text-black-600 hover:text-black-800 focus:outline-none"
                    aria-label={copied[contract.key] ? t('technicalcopied') : t('technicalcopyAddress')}
                  >
                    ✍
                  </button>
                </CopyToClipboard>
                {copied[contract.key] && (
                  <span className="text-sm text-green-600 fade-in">{t('technicalcopied')}</span>
                )}
              </div>
            </div>
          ))}
        </CardSection>

        <CardSection title={t('technicalSmartContractABI')}>
          <button
            onClick={toggleAbi}
            className="btn-neon text-black-600 hover:text-black-800 mb-4 ml-4"
            aria-expanded={isAbiExpanded}
          >
            {isAbiExpanded ? t('technicalhideABI') : t('technicalshowABI')}
          </button>
          {isAbiExpanded && (
            <pre className="bg-gray-900 p-4 rounded-lg text-black-200 text-sm overflow-x-auto ml-4">
              {JSON.stringify(CONTRACT_ABI, null, 2)}
            </pre>
          )}
          <CopyToClipboard text={JSON.stringify(CONTRACT_ABI)} onCopy={() => handleCopy('abi')}>
            <button
              className="btn-neon text-black-600 hover:text-black-800 mt-2 ml-4"
              aria-label={copied.abi ? t('technicalcopied') : t('technicalcopyABI')}
            >
              {copied.abi ? t('technicalcopied') : t('technicalcopyABI')}
            </button>
          </CopyToClipboard>
        </CardSection>

        <CardSection title={t('technicalkeyFunctions')}>
          <ul className="list-disc pl-5 text-black-200 space-y-2 ml-4">
            <li><strong>transfer / transferFrom:</strong> {t('technicaltransferDesc')}</li>
            <li><strong>approve / allowance:</strong> {t('technicalApproveDesc')}</li>
            <li><strong>permit (EIP-2612):</strong> {t('technicalPermitDesc')}</li>
            <li><strong>{t('technicalNoAdminTitle')}:</strong> {t('technicalNoAdminDesc')}</li>
          </ul>
        </CardSection>

        <CardSection title={t('technicaltokenEconomics')}>
          <p className="text-black-200 ml-4">{t('technicaltotalSupply')}: 2,147,483,647 U32</p>
          <ul className="list-disc pl-5 text-black-200 space-y-2 mt-2 ml-4">
            {ALLOCATIONS.map((a) => (
              <li key={a.key}>{t(a.labelKey)}: {a.percent} ({a.amount} U32)</li>
            ))}
          </ul>
        </CardSection>

        <CardSection title={t('technicalsecurity')}>
          <p className="text-black-200 ml-4">{t('technicalsecurityOverview')}</p>
          <ul className="list-disc pl-5 text-black-200 space-y-2 mt-2 ml-4">
            <li>{t('technicalSecFixedSupply')}</li>
            <li>{t('technicalSecNoOwner')}</li>
            <li>{t('technicalSecBlocked')}</li>
            <li>{t('technicalSecOpenZeppelin')}</li>
          </ul>
        </CardSection>

        <CardSection title={t('technicalcontribute')}>
          <p className="text-black-200 ml-4">{t('technicalcontributeDesc')}</p>
        </CardSection>

        {/* 简化后的FAQ */}
        <CardSection title={t('technicalFAQstitle')}>
          <p className="text-black-200 ml-4 mb-6">{t('technicalFAQsIntro')}</p>
          <div className="space-y-4 ml-4">
            {simplifiedFaqs.map((faq, index) => (
              <div key={index} className="border-b border-gray-600 pb-4">
                <h3 className="text-lg font-semibold text-black-300">{faq.q}</h3>
                <p className="text-black-200">{faq.a}</p>
              </div>
            ))}
          </div>
        </CardSection>

        <section className="py-6 max-w-4xl mx-auto">
          <figure>
            <img
              src="/images/technical-docs-illustration.webp"
              srcSet="
                /images/technical-docs-illustration-sm.webp 640w,
                /images/technical-docs-illustration-md.webp 1280w,
                /images/technical-docs-illustration.webp 1920w,
                /images/technical-docs-illustration-sm.avif 640w,
                /images/technical-docs-illustration-md.avif 1280w,
                /images/technical-docs-illustration.avif 1920w
              "
              sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 33vw"
              alt={t('technicalImageAlt') || 'Unix32 Technical Docs Illustration'}
              className="w-full brand-art object-contain aspect-[16/9]"
              loading="lazy"
              onError={(e) => (e.target.src = '/images/logo.webp')}
            />
            <figcaption className="text-center text-sm mt-2">
              {t('technicalImageCaption') || 'Illustration of Unix32 Technical Infrastructure'}
            </figcaption>
          </figure>
        </section>
      </main>

      <button
        onClick={scrollToTop}
        className="fixed bottom-4 right-4 btn-square bg-gradient-to-br from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700 shadow-lg"
        aria-label={t('technicalbackToTop')}
      >
        ↑
      </button>
    </div>
  );
}

export default React.memo(TechnicalDocs);