import React, { useState, useCallback, memo, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Helmet } from 'react-helmet-async';
import { SAME_AS } from '../config/brand';
import { Link } from 'react-router-dom';
import DOMPurify from 'dompurify';
import PropTypes from 'prop-types';
import { motion } from "framer-motion";

// FAQItem Component (使用您提供的样式)
const FAQItem = memo(({ faq, index, isOpen, toggleFAQ, t }) => {
  const safeTitle = faq.q || t('faqDefaultTitle');
  const safeContent = faq.a || t('faqDefaultAnswer');

  return (
    <article className="border border-black-200 dark:border-black-700 rounded-xl mb-4 overflow-hidden transition-all duration-300 hover:shadow-lg">
      <button
        onClick={() => toggleFAQ(index)}
        className="w-full flex justify-between items-center p-4 transition-colors text-left focus:outline-none"
        aria-expanded={isOpen}
        aria-controls={`faq-content-${index}`}
        aria-label={t('toggleFAQ', { question: safeTitle })}
      >
        <span className="flex-1 font-semibold text-lg text-black-200 dark:text-black-200 break-words max-w-full">
          {safeTitle}
        </span>
        <span className="text-black-600 dark:text-black-400 text-xl ml-4">
          {isOpen ? '−' : '+'}
        </span>
      </button>
      {isOpen && (
        <div
          id={`faq-content-${index}`}
          className="p-4 text-black-700 dark:text-black-300 dark:bg-black-900 transition-all duration-300"
          role="region"
          aria-labelledby={`faq-question-${index}`}
        >
          <div
            id={`faq-question-${index}`}
            className="break-words max-w-full"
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

// FAQSection Component (使用您提供的样式)
const FAQSection = memo(({ faqs = [], sectionTitle = 'faqs' }) => {
  const { t } = useTranslation();
  const [openFAQ, setOpenFAQ] = useState(null);

  const toggleFAQ = useCallback((index) => {
    setOpenFAQ((prev) => (prev === index ? null : index));
  }, []);

  return (
    <section className="card p-6 rounded-lg shadow-lg hover:shadow-xl transition-shadow bg-gradient-to-br from-black-100 to-black-100">
      <h2 className="text-3xl font-bold mb-6 text-black-800 dark:text-black-200 glowing-text break-words max-w-full">
        {t(sectionTitle)}
      </h2>
      <div className="space-y-2">
        {faqs.length === 0 ? (
          <p className="text-black-600 dark:text-black-400 break-words max-w-full">{t('noFAQs')}</p>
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
});

FAQSection.propTypes = {
  faqs: PropTypes.arrayOf(
    PropTypes.shape({
      q: PropTypes.string.isRequired,
      a: PropTypes.string.isRequired,
    })
  ),
  sectionTitle: PropTypes.string,
};

// CardSection Component (使用您提供的样式)
const CardSection = ({ title, children, className = '' }) => (
  <section
    className={`card p-6 rounded-lg shadow-lg hover:shadow-xl transition-shadow bg-gradient-to-br from-black-100 to-black-100 overflow-hidden ${className}`}
  >
    <h2 className="text-2xl font-semibold mb-4 glowing-text text-black-300 break-words max-w-full">{title}</h2>
    <div className="break-words max-w-full">{children}</div>
  </section>
);

CardSection.propTypes = {
  title: PropTypes.string.isRequired,
  children: PropTypes.node.isRequired,
  className: PropTypes.string,
};

function About() {
  const { t, i18n } = useTranslation();

  // FAQ Data
  const faqData = useMemo(
    () => [
      {
        q: t('faq_token_scarcity_title'),
        a: t('faq_token_scarcity_content'),
      },
      {
        q: t('faq_incentives_title'),
        a: t('faq_incentives_content'),
      },
      {
        q: t('faq_tech_architecture_title'),
        a: t('faq_tech_architecture_content'),
      },
      {
        q: t('faq_future_vision_title'),
        a: t('faq_future_vision_content'),
      },
    ],
    [t]
  );

  // Schema Data (simplified for brevity)
  const organizationSchema = useMemo(
    () => ({
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: 'Unix32',
      url: 'https://unix32.com',
      description: t('metaDescriptionAbout'),
      sameAs: SAME_AS,
      founder: { '@type': 'Person', name: t('anonymousFounder') },
    }),
    [t]
  );

  const imageSchema = useMemo(
    () => ({
      '@context': 'https://schema.org',
      '@type': 'ImageObject',
      contentUrl: 'https://unix32.com/images/og-image-about.webp',
      name: t('aboutHeroAlt'),
      description: t('metaDescriptionAbout'),
      width: '1200',
      height: '630',
    }),
    [t]
  );

  const breadcrumbSchema = useMemo(
    () => ({
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: t('navbarHome'), item: 'https://unix32.com/' },
        { '@type': 'ListItem', position: 2, name: t('about'), item: 'https://unix32.com/about' },
      ],
    }),
    [t]
  );

  const webpageSchema = useMemo(
    () => ({
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      name: t('about'),
      description: t('metaDescriptionAbout'),
      url: 'https://unix32.com/about',
      publisher: organizationSchema,
      datePublished: '2025-10-14',
    }),
    [t, organizationSchema]
  );

  return (
    <div className={`container mx-auto p-4 pt-20 min-h-screen ${i18n.dir() === 'rtl' ? 'dir-rtl' : 'dir-ltr'}`}>
      <Helmet>
        <title>{t('about')} - Unix32</title>
        <meta name="description" content={t('metaDescriptionAbout')} />
        <meta name="keywords" content={t('metaKeywordsAbout')} />
        <meta property="og:title" content={`${t('about')} - Unix32`} />
        <meta property="og:description" content={t('metaOgDescriptionAbout')} />
        <meta property="og:type" content="website" />
        <meta property="og:url" content="https://unix32.com/about" />
        <meta property="og:image" content="https://unix32.com/images/og-image-about.webp" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:site_name" content="Unix32" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={`${t('about')} - Unix32`} />
        <meta name="twitter:description" content={t('metaOgDescriptionAbout')} />
        <meta name="twitter:image" content="https://unix32.com/images/og-image-about.webp" />
        <link rel="canonical" href="https://unix32.com/about" />
        <meta name="robots" content="index, follow" />
        <script type="application/ld+json">{JSON.stringify(organizationSchema)}</script>
        <script type="application/ld+json">{JSON.stringify(imageSchema)}</script>
        <script type="application/ld+json">{JSON.stringify(breadcrumbSchema)}</script>
        <script type="application/ld+json">{JSON.stringify(webpageSchema)}</script>
      </Helmet>

      <main aria-labelledby="about-heading" className="space-y-8">
        <header className="text-center">
          <h1 id="about-heading" className="text-4xl sm:text-5xl md:text-6xl font-bold mb-6 glowing-text text-black-300">
            {t('about')}
          </h1>
          <p className="text-lg text-black-500 max-w-3xl mx-auto break-words max-w-full">{t('aboutIntro')}</p>
        </header>

        {/* Hero Image */}
        <CardSection title={t('aboutHeroTitle')} id="hero-section">
          <figure>
            <img
              src="/images/about-hero.webp"
              srcSet="/images/about-hero-sm.avif 640w, /images/about-hero-md.avif 1280w, /images/about-hero.avif 1920w, /images/about-hero-sm.webp 640w, /images/about-hero-md.webp 1280w, /images/about-hero.webp 1920w"
              sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 33vw"
              alt={t('aboutHeroAlt')}
              className="w-full brand-art object-contain aspect-[16/9]"
              loading="lazy"
              onError={(e) => (e.target.src = '/images/fallback-image.webp')}
            />
            <figcaption className="text-center text-sm text-black-400 mt-2 break-words max-w-full">{t('aboutHeroCaption')}</figcaption>
          </figure>
        </CardSection>

        {/* 使命与愿景 */}
        <CardSection title={t('mission')} id="mission-section">
          <p className="text-black-200 mb-6 leading-relaxed break-words max-w-full">{t('aboutMissionDescription')}</p>
          <div className="space-y-4">
            <div>
              <h3 className="text-xl font-semibold text-black-300 mb-2">{t('visionTitle')}</h3>
              <p className="text-black-200 break-words max-w-full">{t('vision')}</p>
            </div>
            <div>
              <h3 className="text-xl font-semibold text-black-300 mb-2">{t('goalsTitle')}</h3>
              <p className="text-black-200 break-words max-w-full">
                {t('goals')}{' '}
                <Link to="/whitepaper" className="text-black-400 font-bold hover:underline">
                  {t('learnMore')}
                </Link>
              </p>
            </div>
          </div>
        </CardSection>

        {/* 技术架构 */}
        <CardSection title={t('technicalArchitecture')} id="tech-section">
          <div className="space-y-4">
            <div>
              <h3 className="text-xl font-semibold text-black-300 mb-2">{t('keyFunctions')}</h3>
              <p className="text-black-200 break-words max-w-full">{t('contractFunctions')}</p>
            </div>
            <div>
              <h3 className="text-xl font-semibold text-black-300 mb-2">{t('transparencyCommitmentTitle')}</h3>
              <p className="text-black-200 break-words max-w-full">{t('transparencyCommitment')}</p>
            </div>
            <div>
              <h3 className="text-xl font-semibold text-black-300 mb-2">{t('securityMeasures')}</h3>
              <p className="text-black-200 break-words max-w-full">
                {t('securityContent')}{' '}
                <Link to="/technical-docs" className="text-black-400 font-bold hover:underline">
                  {t('viewTechnicalDocs')}
                </Link>
              </p>
            </div>
          </div>
        </CardSection>

        {/* 路线图摘要 */}
        <CardSection title={t('roadmapSummaryTitle')} id="roadmap-section">
          <p className="text-black-200 mb-6 leading-relaxed break-words max-w-full">{t('roadmapSummaryIntro')}</p>
          <div className="space-y-4">
            <div>
              <h3 className="text-xl font-semibold text-black-300 mb-2">{t('shortTermTitle')}</h3>
              <ul className="text-black-200 list-disc space-y-1 pl-5">
                <li>{t('shortTermDeploy')}</li>
                <li>{t('shortTermPublicSale')}</li>
                <li>{t('shortTermCommunity')}</li>
              </ul>
            </div>
            <div>
              <h3 className="text-xl font-semibold text-black-300 mb-2">{t('midTermTitle')}</h3>
              <ul className="text-black-200 list-disc space-y-1 pl-5">
                <li>{t('midTermStakingNFT')}</li>
                <li>{t('midTermCrossChain')}</li>
                <li>{t('midTermDAO')}</li>
              </ul>
            </div>
            <div>
              <h3 className="text-xl font-semibold text-black-300 mb-2">{t('longTermTitle')}</h3>
              <ul className="text-black-200 list-disc space-y-1 pl-5">
                <li>{t('longTermGlobalDAO')}</li>
                <li>{t('longTermApplications')}</li>
              </ul>
              <Link to="/whitepaper" className="text-black-400 font-bold hover:underline block mt-2">
                {t('fullRoadmap')}
              </Link>
            </div>
          </div>
        </CardSection>

		<CardSection title={t('infrastructure')} id="infrastructure-section">
		  {/* 顶部介绍段 */}
		  <div className="relative p-6 rounded-2xl from-blue-50 to-indigo-100 dark:from-black-900 dark:to-black-800 mb-6 dark:border-black-700 overflow-hidden">
			<div className="absolute inset-0 bg-gradient-to-r from-blue-500/10 to-purple-500/10 blur-2xl animate-pulse"></div>
			<p className="relative z-10 text-black-700 dark:text-black-200 leading-relaxed text-base font-medium">
			  {t('infrastructureIntro')}
			</p>
		  </div>

		  {/* 区块链网络 */}
		  <h4 className="text-sm uppercase tracking-wider text-black-500 mb-2">{t('networkTitle')}</h4>
		  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
			{[
			  { key: 'bnbchain', name: 'BNB Chain', logo: '/images/partners/bnbchain.png', url: 'https://www.bnbchain.org/' },
			].map((item) => (
			  <motion.a
				key={item.key}
				href={item.url}
				target="_blank"
				rel="noopener noreferrer"
				whileHover={{ scale: 1.05 }}
				className="group flex flex-col items-center justify-center p-4 rounded-2xl border border-black-200 dark:border-black-700 dark:bg-black/10 backdrop-blur-sm transition-all hover:shadow-xl"
			  >
				<div className="w-14 h-14 mb-2 flex items-center justify-center rounded-full bg-gradient-to-br from-black-50 to-black-100 dark:from-black-700 dark:to-black-900">
				  <img src={item.logo} alt={`${item.name} logo`} className="w-10 h-10 object-contain" loading="lazy" />
				</div>
				<span className="text-sm font-medium text-black-800 dark:text-black-200 group-hover:text-blue-500">
				  {item.name}
				</span>
			  </motion.a>
			))}
		  </div>

		  {/* 钱包与连接 */}
		  <h4 className="text-sm uppercase tracking-wider text-black-500 mb-2">{t('walletTitle')}</h4>
		  <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
			{[
			  { key: 'metamask', name: 'MetaMask', logo: '/images/partners/metamask.svg', url: 'https://metamask.io/' },
			  { key: 'walletconnect', name: 'WalletConnect', logo: '/images/partners/walletconnect.png', url: 'https://walletconnect.com/' },
			  { key: 'coinbasewallet', name: 'Coinbase Wallet', logo: '/images/partners/coinbasewallet.svg', url: 'https://wallet.coinbase.com/' },
			].map((item) => (
			  <motion.a
				key={item.key}
				href={item.url}
				target="_blank"
				rel="noopener noreferrer"
				whileHover={{ scale: 1.05 }}
				className="group flex flex-col items-center justify-center p-4 rounded-2xl border border-black-200 dark:border-black-700 dark:bg-black/10 backdrop-blur-sm transition-all hover:shadow-xl"
			  >
				<div className="w-14 h-14 mb-2 flex items-center justify-center rounded-full bg-gradient-to-br from-black-50 to-black-100 dark:from-black-700 dark:to-black-900">
				  <img src={item.logo} alt={`${item.name} logo`} className="w-10 h-10 object-contain" loading="lazy" />
				</div>
				<span className="text-sm font-medium text-black-800 dark:text-black-200 group-hover:text-blue-500">
				  {item.name}
				</span>
			  </motion.a>
			))}
		  </div>
		</CardSection>

        {/* 社区参与 */}
        <CardSection title={t('communityParticipation')} id="community-section">
          <p className="text-black-200 mb-6 leading-relaxed break-words max-w-full">{t('communityIntro')}</p>
          <div className="space-y-4">
            <div>
              <h3 className="text-xl font-semibold text-black-300 mb-2">{t('joinUsTitle')}</h3>
              <p className="text-black-200 mb-2 break-words max-w-full">{t('joinUsDesc')}</p>
				<div className="flex flex-wrap gap-2 mb-2">
				  <Link to="/community" className="btn-neon w-40 px-4 py-2 text-sm text-center">
					{t('joinCommunity')}
				  </Link>
				</div>
            </div>
            <div>
              <h3 className="text-xl font-semibold text-black-300 mb-2">{t('partnershipsTitle')}</h3>
              <p className="text-black-200 mb-2 break-words max-w-full">{t('partnershipsDesc')}</p>
              <Link to="/contact" className="text-black-400 font-bold hover:underline">
                {t('explorePartnerships')}
              </Link>
            </div>
          </div>
        </CardSection>

        {/* FAQ */}
        <FAQSection faqs={faqData} sectionTitle="aboutFAQs" />
      </main>

      <button
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        className="fixed bottom-4 right-4 p-4 bg-gradient-to-br from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700 rounded-full shadow-lg text-white transition-colors"
        aria-label={t('backToTop')}
      >
        ↑
      </button>
    </div>
  );
}

export default memo(About);