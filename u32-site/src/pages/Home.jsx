import React, { useState, useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';

const MAX_UNIX32_TIMESTAMP = 2147483647;

export default function Home() {
  const { t } = useTranslation();

  // 当前 Unix 32 位时间戳，超过最大值后保持不变
  const [timestamp, setTimestamp] = useState(() => {
    const now = Math.floor(Date.now() / 1000);
    return now <= MAX_UNIX32_TIMESTAMP ? now : MAX_UNIX32_TIMESTAMP;
  });

  useEffect(() => {
    if (timestamp >= MAX_UNIX32_TIMESTAMP) return;

    const timer = setInterval(() => {
      const now = Math.floor(Date.now() / 1000);
      setTimestamp(now <= MAX_UNIX32_TIMESTAMP ? now : MAX_UNIX32_TIMESTAMP);
    }, 1000);

    return () => clearInterval(timer);
  }, [timestamp]);

  // 缓存 schema 和 features 数据
  const imageSchema = useMemo(() => ({
    '@context': 'https://schema.org',
    '@type': 'ImageObject',
    contentUrl: 'https://unix32.com/images/og-image-home.webp',
    name: t('homeHeroAlt') || 'Unix32 Home Hero Illustration',
    description: t('homeMetaDescription') || '',
    width: '1200',
    height: '630',
  }), [t]);

  // 缓存 tokenFeatures 数据（6 个核心代币特性）
  const tokenFeatures = useMemo(() => [
    { title: t('homeFeatureScarcity'), desc: t('homeFeatureScarcityDesc') },
    { title: t('homeFeatureAirdrop'), desc: t('homeFeatureAirdropDesc') },
    { title: t('homeFeatureLaborIncentive'), desc: t('homeFeatureLaborIncentiveDesc') },
    { title: t('homeFeatureCommunityConsensus'), desc: t('homeFeatureCommunityConsensusDesc') },
    { title: t('homeFeatureGovernance'), desc: t('homeFeatureGovernanceDesc') },
    { title: t('homeFeatureTradingAMM'), desc: t('homeFeatureTradingAMMDesc') },
  ], [t]);

  return (
    <main aria-labelledby="home-heading" className="home-main">
      <Helmet>
        <title>{t('homeSeoTitle')}</title>
        <meta name="description" content={t('homeMetaDescription')} />
        <meta name="keywords" content={t('homeMetaKeywords')} />
        
        {/* Open Graph 标签 - 针对社交分享优化 */}
        <meta property="og:title" content={t('homeSeoTitle')} />
        <meta property="og:description" content={t('homeOgDescription')} />
        <meta property="og:image" content="https://unix32.com/images/og-image-home.webp" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:url" content={window.location.href} />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="Unix32" />
        
        {/* Twitter Card 标签 - 针对 X 平台优化 */}
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={t('homeSeoTitle')} />
        <meta name="twitter:description" content={t('homeTwitterDescription')} />
        <meta name="twitter:image" content="https://unix32.com/images/og-image-home.webp" />
        
        {/* 其他辅助标签 */}
        <link rel="canonical" href={window.location.href} />
        <meta name="robots" content="index, follow" />
        
        {/* 扩展结构化数据：添加 WebPage schema，并补充核心特性摘要 */}
        <script type="application/ld+json">
          {JSON.stringify({
            ...imageSchema,  // 保留原有 ImageObject
            '@context': 'https://schema.org',
            '@type': ['WebPage', 'ImageObject'],
            name: t('homeSeoTitle'),
            description: t('homeMetaDescription'),
            url: window.location.href,
            publisher: {
              '@type': 'Organization',
              name: 'Unix32',
              logo: { '@type': 'ImageObject', url: 'https://unix32.com/images/logo.png' }
            },
            datePublished: '2025-10-14',  // 当前日期
            mainEntity: {
              '@type': 'ItemList',
              name: t('homeSeoFeatures'),
              numberOfItems: 9,
              itemListElement: [
                { '@type': 'ListItem', position: 1, name: t('homeFeatureScarcity') },
                { '@type': 'ListItem', position: 2, name: t('homeFeatureAirdrop') },
                { '@type': 'ListItem', position: 3, name: t('homeFeatureLaborIncentive') },
                { '@type': 'ListItem', position: 4, name: t('homeFeatureCommunityConsensus') },
                { '@type': 'ListItem', position: 5, name: t('homeFeatureGovernance') },
                { '@type': 'ListItem', position: 6, name: t('homeFeatureStaking') },
                { '@type': 'ListItem', position: 7, name: t('homeFeatureTradingAMM') },
                { '@type': 'ListItem', position: 8, name: t('homeFeatureCommercialUse') },
                { '@type': 'ListItem', position: 9, name: t('homeFeatureCollectNFT') }
              ]
            }
          })}
        </script>
      </Helmet>

      {/* Hero: centred in the first viewport (navbar height excluded) */}
      <section className="hero" aria-labelledby="home-heading">
        <div className="hero-inner">
          <p className="hero-eyebrow fade-in">
            <span className="dot" aria-hidden="true" /> BNB Chain · BEP-20 · 2,147,483,647 U32
          </p>
          <h1 id="home-heading" className="hero-title fade-in">
            {t('homeSeoWelcome')} <span className="hero-accent">U32</span>
          </h1>
          <p className="hero-subtitle fade-in">{t('homeSeoTitle')}</p>
          <p className="hero-desc fade-in">{t('homeDescription')}</p>

          <div className="ts-card fade-in" role="region" aria-label={t('homeCurrentUNIX')}>
            <p className="ts-label">{t('homeCurrentUNIX')}</p>
            <div className="ts-value" aria-live="off" dir="ltr">{timestamp}</div>
            <div className="ts-bar" aria-hidden="true"><span style={{ width: `${Math.min(100, (timestamp / MAX_UNIX32_TIMESTAMP) * 100).toFixed(3)}%` }} /></div>
            <p className="ts-foot" dir="ltr">
              {Math.min(100, (timestamp / MAX_UNIX32_TIMESTAMP) * 100).toFixed(2)}% → 2,147,483,647 · 2038-01-19 03:14:07 UTC
            </p>
            {timestamp === MAX_UNIX32_TIMESTAMP && (
              <p className="mt-2 text-sm text-red-400 font-medium" role="alert">
                {t('homeTimeLimited')} (2147483647), {t('homeTimeStop')}
              </p>
            )}
          </div>

          <div className="hero-actions">
            <Link to="/purchase" className="btn-primary">{t('homePurchase')}</Link>
            <Link to="/whitepaper" className="btn-ghost">{t('homeWhitepaper')}</Link>
            <Link to="/community" className="btn-ghost">{t('homeJoinCommunity')}</Link>
          </div>
          {import.meta.env.VITE_CHAIN_ID === '97' && (
            <div className="mt-5 w-full max-w-2xl mx-auto rounded-xl border border-cyan-400/35 bg-cyan-500/10 px-4 py-3 flex flex-col sm:flex-row items-center justify-between gap-3 fade-in">
              <p className="text-xs sm:text-sm leading-snug text-center sm:text-left opacity-95">
                <span className="font-mono text-cyan-300 mr-2">[TESTNET BETA]</span>
                {t('testnetBetaHomeBanner')}
              </p>
              <Link
                to="/purchase"
                className="btn-primary shrink-0 px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg whitespace-nowrap"
              >
                {t('testnetBetaHomeCta')}
              </Link>
            </div>
          )}

        </div>
      </section>

      {/* 愿景区块：增强间距与字体层次 */}
      <section className="py-12 px-4 sm:py-16" aria-labelledby="mission-heading">
        <div className="max-w-4xl mx-auto">
          <h2 id="mission-heading" className="text-2xl sm:text-3xl md:text-4xl mb-6 font-bold text-center glowing-text fade-in">
            {t('homeMission')}
          </h2>
          <div className="card w-full max-w-2xl mx-auto">
            <p className="text-center text-sm sm:text-base md:text-lg text-white-700 leading-relaxed px-4 fade-in">
              {t('homeMissionDesc')}{' '}
              <Link to="/whitepaper" className="text-indigo-600 font-semibold hover:underline">
                {t('homeLearnMore')}
              </Link>
            </p>
          </div>
        </div>
      </section>

      {/* 核心特性区块：9 个代币特性，3x3 网格 */}
      <section className="py-12 px-4 sm:py-16" aria-labelledby="features-heading">
        <div className="max-w-6xl mx-auto">
          <h2 id="features-heading" className="text-2xl sm:text-3xl md:text-4xl mb-8 font-bold text-center glowing-text fade-in">
            {t('homeTokenFeatures')}  {/* 新键：代币核心特性 */}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {tokenFeatures.map((item, i) => (
              <div className="card p-6 rounded-xl shadow-md hover:shadow-lg transition-shadow duration-300 fade-in" key={i} role="article">
                <h3 className="text-lg sm:text-xl font-semibold mb-3 text-white-800 leading-tight">{item.title}</h3>
                <p className="text-sm text-white-600 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Hero Image：优化比例与边距 */}
      <section className="py-8 px-4 sm:py-12" aria-labelledby="hero-caption">
        <div className="max-w-4xl mx-auto">
          <figure className="relative">
            <img
              src="/images/home-hero.webp"
              alt={t('homeHeroAlt')}
              className="w-full brand-art object-contain aspect-[16/9]"
              loading="lazy"
              onError={(e) => { e.target.src = '/images/fallback-image.webp'; }}
            />
            <figcaption id="hero-caption" className="absolute bottom-2 right-2 bg-black/50 text-white text-xs sm:text-sm px-2 py-1 rounded fade-in">
              {t('homeHeroCaption')}
            </figcaption>
          </figure>
        </div>
      </section>

      {/* 返回顶部按钮：固定定位优化 */}
      <button
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        className="back-to-top hidden md:flex"
        aria-label={t('homeBackToTop')}
      >
        ↑
      </button>
    </main>
  );
}