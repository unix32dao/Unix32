import React, { memo, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Helmet } from 'react-helmet-async';
import {
  SAME_AS, TELEGRAM_CHANNEL_URL, TELEGRAM_CHANNEL_HANDLE, TELEGRAM_BOT_URL, TELEGRAM_BOT_HANDLE,
  X_URL, X_HANDLE, siteUrl, xShareUrl, telegramShareUrl,
} from '../config/brand';

// 社区链接静态数据
const COMMUNITY_LINKS = [
  { name: 'communityLinkTelegram', link: TELEGRAM_CHANNEL_URL, handle: TELEGRAM_CHANNEL_HANDLE },
  { name: 'communityLinkTelegramBot', link: TELEGRAM_BOT_URL, handle: TELEGRAM_BOT_HANDLE },
  { name: 'communityLinkTwitter', link: X_URL, handle: X_HANDLE },
];

// 通用 CardSection 组件
const CardSection = ({ title, children, className = '' }) => (
  <section
    className={`card p-6 rounded-lg shadow-lg hover:shadow-xl transition-shadow duration-300 bg-white bg-opacity-80 ${className}`} // 添加 bg-opacity-80 使背景微透明
  >
    <h2 className="text-2xl font-semibold mb-4 glowing-text text-black-300">{title}</h2>
    {children}
  </section>
);

// 社区链接子组件
const CommunityLinks = memo(({ links, t }) => (
  <ul className="space-y-2 mt-2">
    {links.map((link, index) => (
      <li key={index} className="ml-4">
        <a
          href={link.link}
          target="_blank"
          rel="noopener noreferrer"
          className="text-black-300 hover:text-black-500 underline"
          aria-label={t('joinLink', { name: t(link.name) })}
        >
          {t(link.name)}{link.handle ? ` ${link.handle}` : ''}
        </a>
      </li>
    ))}
  </ul>
));

function Community() {
  const { t } = useTranslation();

  // 简化后的FAQ数据，直接嵌入
  const simplifiedFaqs = useMemo(() => [
    { q: t('faq_community_join_title'), a: t('faq_community_join_content') },
    { q: t('faq_community_rewards_title'), a: t('faq_community_rewards_content') },
    { q: t('faq_community_events_title'), a: t('faq_community_events_content') },
    { q: t('faq_community_contribution_title'), a: t('faq_community_contribution_content') },
  ], [t]);

  // 缓存 Schema 数据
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

  const imageSchema = useMemo(
    () => ({
      '@context': 'https://schema.org',
      '@type': 'ImageObject',
      contentUrl: 'https://unix32.com/images/og-image-community.webp',
      name: 'Unix32 Community Hero Illustration',
      description: t('communityHeroAlt'),
      width: '1200',
      height: '630',
    }),
    [t]
  );

  const organizationSchema = useMemo(
    () => ({
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: 'Unix32',
      url: 'https://unix32.com',
      description: t('communityMetaDescription'),
      sameAs: SAME_AS,
    }),
    [t]
  );

  return (
    <div className="container mx-auto p-4 pt-20 min-h-screen">
      <Helmet>
        <title>{t('communityTitle')} - Unix32</title>
        <meta name="description" content={t('communityMetaDescription')} />
        <meta name="keywords" content={t('communityMetaKeywords')} />
        <meta property="og:title" content={t('communityOGTitle')} />
        <meta property="og:description" content={t('communityOGDescription')} />
        <meta property="og:type" content="website" />
        <meta property="og:url" content="https://unix32.com/community" />
        <meta property="og:image" content="https://unix32.com/images/og-image-community.webp" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={t('communityTwitterTitle')} />
        <meta name="twitter:description" content={t('communityTwitterDescription')} />
        <meta name="twitter:image" content="https://unix32.com/images/og-image-community.webp" />
        <script type="application/ld+json">{JSON.stringify(organizationSchema)}</script>
        <script type="application/ld+json">{JSON.stringify(faqSchema)}</script>
        <script type="application/ld+json">{JSON.stringify(imageSchema)}</script>
      </Helmet>

      <main aria-labelledby="community-heading" className="space-y-12 fade-in">
        <h1
          id="community-heading"
          className="text-4xl sm:text-5xl md:text-6xl font-bold mb-10 text-center glowing-text text-black-300 break-words"
        >
          {t('communityTitle')}
        </h1>

        <CardSection title={t('communityIntroduction')}>
          <p className="text-black-200 ml-4">{t('communitySEODescription')}</p>
          <p className="text-black-200 ml-4 mt-2">{t('communitySEOContribution')}</p>
        </CardSection>


        <CardSection title={t('communityParticipation')}>
          <p className="text-black-200 ml-4">{t('communityParticipationDesc')}</p>
          <div className="mt-4">
            <p className="text-black-200 ml-4">{t('communityJoinUs')}</p>
            <CommunityLinks links={COMMUNITY_LINKS} t={t} />
            <p className="text-black-200 ml-4 mt-2">
              {t('communityJoinUsLearnMore')}{' '}
              <a
                href="/whitepaper"
                className="text-black-300 hover:text-black-500 underline"
                aria-label={t('learnMoreWhitepaper')}
              >
                {t('learnMoreWhitepaper')}
              </a>
            </p>
          </div>
        </CardSection>

        <CardSection title={t('communityActivities')}>
          <p className="text-black-200 ml-4">{t('communityActivitiesDesc')}</p>
          <ul className="list-disc pl-5 text-black-200 mt-2 space-y-2">
            <li className="ml-4">{t('communityActivityQ1')}</li>
            <li className="ml-4">{t('communityActivityQ2')}</li>
            <li className="ml-4">{t('communityActivityQ3')}</li>
          </ul>
        </CardSection>

        <CardSection title={t('communityContribution')}>
          <p className="text-black-200 ml-4">{t('communityContributionDesc')}</p>
          <p className="text-black-200 ml-4 mt-2">{t('communityContributionDetails')}</p>
        </CardSection>

        <CardSection title={t('communityFAQstitle')}>
          <p className="text-black-200 ml-4 mb-6">{t('communityFAQsIntro')}</p>
          <div className="space-y-4 ml-4">
            {simplifiedFaqs.map((faq, index) => (
              <div key={index} className="border-b border-gray-600 pb-4">
                <h3 className="text-lg font-semibold text-black-300">{faq.q}</h3>
                <p className="text-black-200">{faq.a}</p>
              </div>
            ))}
          </div>
        </CardSection>

        <section className="py-6 text-center">
          <h2 className="text-2xl font-semibold mb-4 glowing-text text-black-300">
            {t('communityShare')}
          </h2>
          <div className="flex justify-center space-x-4 mb-2">
            <a
              href={xShareUrl(siteUrl('/community'), t('communityTwitterDescription'))}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-neon text-black-300 hover:text-black-500"
              aria-label={t('shareOnTwitter')}
            >
              Twitter
            </a>
			</div>
			<div className="flex justify-center space-x-4">
            <a
              href={telegramShareUrl(siteUrl('/community'), t('communityTelegramDescription'))}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-neon text-black-300 hover:text-black-500"
              aria-label={t('shareOnTelegram')}
            >
              Telegram
            </a>
          </div>
        </section>

        <section className="py-6">
          <figure>
            <img
              src="/images/community-hero.webp"
              srcSet="
                /images/community-hero-sm.avif 640w,
                /images/community-hero-md.avif 1280w,
                /images/community-hero.avif 1920w,
                /images/community-hero-sm.webp 640w,
                /images/community-hero-md.webp 1280w,
                /images/community-hero.webp 1920w
              "
              sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 33vw"
              alt={t('communityHeroAlt')}
              className="w-full brand-art object-contain aspect-[16/9]"
              loading="lazy"
              onError={(e) => {
                e.target.src = '/images/fallback-image.webp';
                console.error('Failed to load community hero image');
              }}
            />
            <figcaption className="text-center text-sm text-black-400 mt-2">
              {t('communityHeroCaption')}
            </figcaption>
          </figure>
        </section>
      </main>

      <button
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        className="fixed bottom-4 right-4 p-4 bg-gradient-to-br from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700 rounded-full shadow-lg text-white focus:outline-none focus:ring-4 focus:ring-cyan-400"
        aria-label={t('communityBackToTop')}
      >
        ↑
      </button>
    </div>
  );
}

export default memo(Community);