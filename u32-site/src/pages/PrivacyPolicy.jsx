import React, { useMemo, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { Helmet } from 'react-helmet-async';
import { SAME_AS } from '../config/brand';

// 复用 CardSection 组件，固定大小
const CardSection = ({ children, className = '' }) => (
  <section
    className={`card p-6 rounded-lg shadow-lg hover:shadow-xl transition-shadow duration-300 bg-white bg-opacity-80 max-w-4xl mx-auto min-h-auto ${className}`}
  >
    {children}
  </section>
);

function PrivacyPolicy() {
  const { t } = useTranslation();

  const policyCategories = useMemo(() => [
    {
      title: t('privacyPolicyIntrotitle'),
      policies: [
        { id: 'intro', title: t('privacyPolicyIntrotitle'), content: t('privacyPolicyIntro'), icon: 'info-circle' },
      ],
    },
    {
      title: t('policy_category_data_handling'),
      policies: [
        { id: 'dataCollection', title: t('dataCollection'), content: t('dataCollectionContent'), icon: 'database' },
        { id: 'dataUsage', title: t('dataUsage'), content: t('dataUsageContent'), icon: 'user-cog' },
        { id: 'dataSharing', title: t('dataSharing'), content: t('dataSharingContent'), icon: 'share-alt' },
        { id: 'dataSecurity', title: t('dataSecurity'), content: t('dataSecurityContent'), icon: 'shield-alt' },
        { id: 'dataEncryption', title: t('dataEncryption'), content: t('dataEncryptionContent'), icon: 'lock' },
        { id: 'dataRetention', title: t('dataRetention'), content: t('dataRetentionContent'), icon: 'clock' },
        { id: 'dataBreaches', title: t('dataBreaches'), content: t('dataBreachesContent'), icon: 'exclamation-triangle' },
        { id: 'analytics', title: t('analytics'), content: t('analyticsContent'), icon: 'chart-bar' },
      ],
    },
    {
      title: t('policy_category_user_rights'),
      policies: [
        { id: 'yourRights', title: t('yourRights'), content: t('yourRightsContent'), icon: 'user-shield' },
        { id: 'userRights', title: t('userRights'), content: t('userRightsContent'), icon: 'user-check' },
        { id: 'optOut', title: t('optOut'), content: t('optOutContent'), icon: 'sign-out-alt' },
        { id: 'consent', title: t('consent'), content: t('consentContent'), icon: 'check-circle' },
        { id: 'dataAccessRequest', title: t('dataAccessRequest'), content: t('dataAccessRequestContent'), icon: 'file-download' },
        { id: 'dataDeletionRequest', title: t('dataDeletionRequest'), content: t('dataDeletionRequestContent'), icon: 'trash-alt' },
        { id: 'userResponsibility', title: t('userResponsibility'), content: t('userResponsibilityContent'), icon: 'key' },
      ],
    },
    {
      title: t('policy_category_blockchain'),
      policies: [
        { id: 'blockchainData', title: t('blockchainData'), content: t('blockchainDataContent'), icon: 'link' },
        { id: 'anonymity', title: t('anonymity'), content: t('anonymityContent'), icon: 'user-secret' },
        { id: 'smartContractPrivacy', title: t('smartContractPrivacy'), content: t('smartContractPrivacyContent'), icon: 'code' },
        { id: 'onChainTransparency', title: t('onChainTransparency'), content: t('onChainTransparencyContent'), icon: 'eye' },
        { id: 'walletSecurity', title: t('walletSecurity'), content: t('walletSecurityContent'), icon: 'wallet' },
      ],
    },
    {
      title: t('policy_category_third_party'),
      policies: [
        { id: 'thirdPartyServices', title: t('thirdPartyServices'), content: t('thirdPartyServicesContent'), icon: 'plug' },
        { id: 'thirdPartyTracking', title: t('thirdPartyTracking'), content: t('thirdPartyTrackingContent'), icon: 'search' },
        { id: 'advertising', title: t('advertising'), content: t('advertisingContent'), icon: 'ad' },
        { id: 'apiIntegrations', title: t('apiIntegrations'), content: t('apiIntegrationsContent'), icon: 'exchange-alt' },
      ],
    },
    {
      title: t('policy_category_compliance'),
      policies: [
        { id: 'jurisdiction', title: t('jurisdiction'), content: t('jurisdictionContent'), icon: 'gavel' },
        { id: 'internationalDataTransfer', title: t('internationalDataTransfer'), content: t('internationalDataTransferContent'), icon: 'globe' },
        { id: 'gdprCompliance', title: t('gdprCompliance'), content: t('gdprComplianceContent'), icon: 'balance-scale' },
        { id: 'childrenPrivacy', title: t('childrenPrivacy'), content: t('childrenPrivacyContent'), icon: 'child' },
        { id: 'ageRestriction', title: t('ageRestriction'), content: t('ageRestrictionContent'), icon: 'user-times' },
      ],
    },
    {
      title: t('policy_category_policy_management'),
      policies: [
        { id: 'updatesToPolicy', title: t('updatesToPolicy'), content: t('updatesToPolicyContent'), icon: 'sync' },
        { id: 'transparency', title: t('transparency'), content: t('transparencyContent'), icon: 'eye' },
        { id: 'policyEnforcement', title: t('policyEnforcement'), content: t('policyEnforcementContent'), icon: 'shield-alt' },
        { id: 'contactInformation', title: t('contactInformation'), content: t('contactInformationContent'), icon: 'envelope' },
      ],
    },
  ], [t]);

  // 简化后的FAQ数据，直接嵌入
  const simplifiedFaqs = useMemo(() => [
    { q: t('faq_privacy_data_collection_title'), a: t('faq_privacy_data_collection_content') },
    { q: t('faq_privacy_user_rights_title'), a: t('faq_privacy_user_rights_content') },
    { q: t('faq_privacy_security_title'), a: t('faq_privacy_security_content') },
    { q: t('faq_privacy_policy_changes_title'), a: t('faq_privacy_policy_changes_content') },
  ], [t]);

  // FAQPage Schema 数据
  const faqSchema = useMemo(
    () => ({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: [...policyCategories.flatMap((category) =>
        category.policies.map((policy) => ({
          '@type': 'Question',
          name: policy.title,
          acceptedAnswer: {
            '@type': 'Answer',
            text: policy.content,
          },
        }))
      ), ...simplifiedFaqs.map((faq) => ({
        '@type': 'Question',
        name: faq.q,
        acceptedAnswer: { '@type': 'Answer', text: faq.a },
      }))],
    }),
    [policyCategories, simplifiedFaqs]
  );

  // Image Schema 数据
  const imageSchema = useMemo(
    () => ({
      '@context': 'https://schema.org',
      '@type': 'ImageObject',
      contentUrl: '/images/privacy-policy-hero.webp',
      name: t('privacyHeroAlt') || 'Unix32 Privacy Policy Hero Illustration',
      description: t('privacyHeroAlt') || 'Illustration of Unix32 privacy policy',
      width: '1920',
      height: '1080',
    }),
    [t]
  );

  const scrollToTop = useCallback(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  return (
    <div className="container mx-auto px-4 sm:px-6 lg:px-8 pt-20 min-h-screen">
      <Helmet>
        <title>{t('privacyPolicy')} - Unix32</title>
        <meta name="description" content={t('privacyPolicyMetaDescription')} />
        <meta
          name="keywords"
          content="Unix32, privacy policy, data protection, blockchain privacy, user rights, GDPR compliance, data security"
        />
        <meta property="og:title" content={`${t('privacyPolicy')} - Unix32`} />
        <meta property="og:description" content={t('privacyPolicyMetaOgDescription')} />
        <meta property="og:type" content="website" />
        <meta property="og:url" content="https://unix32.com/privacy-policy" />
        <meta property="og:image" content="https://unix32.com/images/og-image-privacy-policy.webp" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={`${t('privacyPolicy')} - Unix32`} />
        <meta name="twitter:description" content={t('privacyPolicyMetaOgDescription')} />
        <meta name="twitter:image" content="https://unix32.com/images/og-image-privacy-policy.webp" />
        <script type="application/ld+json">
          {JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'Organization',
            name: 'Unix32',
            url: 'https://unix32.com',
            description: t('metaDescriptionAbout'),
            sameAs: SAME_AS,
          })}
        </script>
        <script type="application/ld+json">{JSON.stringify(faqSchema)}</script>
        <script type="application/ld+json">{JSON.stringify(imageSchema)}</script>
      </Helmet>

      <main aria-labelledby="privacy-policy-heading" className="space-y-12 fade-in">
        <header>
          <h1
            id="privacy-policy-heading"
            className="text-4xl sm:text-5xl md:text-6xl font-bold mb-10 text-center glowing-text text-black-300 break-words"
          >
            {t('privacyPolicy')}
          </h1>
        </header>

        {/* 隐私政策分类，标题移到外部，默认展开 */}
        {policyCategories.map((category, catIndex) => (
          <div key={catIndex}>
            <h2 className="text-2xl font-semibold mb-4 glowing-text text-black-300 text-center">{category.title}</h2>
            <CardSection>
              <div className="space-y-4 ml-4">
                {category.policies.map((policy) => (
                  <div key={policy.id}>
                    <h3 className="text-lg font-semibold text-black-300">{policy.title}</h3>
                    <p className="text-black-200 mt-2">{policy.content}</p>
                  </div>
                ))}
              </div>
            </CardSection>
          </div>
        ))}

        {/* 简化后的FAQ */}
        <div>
          <h2 className="text-2xl font-semibold mb-4 glowing-text text-black-300 text-center">{t('privacyFAQstitle')}</h2>
          <CardSection>
            <p className="text-black-200 ml-4 mb-6">{t('privacyFAQsIntro')}</p>
            <div className="space-y-4 ml-4">
              {simplifiedFaqs.map((faq, index) => (
                <div key={index} className="border-b border-gray-600 pb-4">
                  <h3 className="text-lg font-semibold text-black-300">{faq.q}</h3>
                  <p className="text-black-200">{faq.a}</p>
                </div>
              ))}
            </div>
          </CardSection>
        </div>

        {/* 图片 */}
        <section className="py-6 max-w-4xl mx-auto">
          <figure>
            <img
              src="/images/privacy-policy-hero.webp"
              srcSet="
                /images/privacy-policy-hero-sm.webp 640w,
                /images/privacy-policy-hero-md.webp 1280w,
                /images/privacy-policy-hero.webp 1920w,
                /images/privacy-policy-hero-sm.avif 640w,
                /images/privacy-policy-hero-md.avif 1280w,
                /images/privacy-policy-hero.avif 1920w
              "
              sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 33vw"
              alt={t('privacyHeroAlt') || 'Unix32 Privacy Policy Hero Image'}
              className="w-full brand-art object-contain aspect-[16/9]"
              loading="lazy"
              onError={(e) => (e.target.src = '/images/logo.webp')}
            />
            <figcaption className="text-center text-sm text-black-200 mt-2">
              {t('privacyHeroCaption') || 'Illustration of Unix32 Privacy Policy'}
            </figcaption>
          </figure>
        </section>
      </main>

      {/* 返回顶部按钮 */}
      <button
        onClick={scrollToTop}
        className="fixed bottom-4 right-4 p-4 bg-gradient-to-br from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700 rounded-full shadow-lg text-white focus:outline-none focus:ring-4 focus:ring-cyan-400"
        aria-label={t('backToTop')}
      >
        ↑
      </button>
    </div>
  );
}

export default PrivacyPolicy;