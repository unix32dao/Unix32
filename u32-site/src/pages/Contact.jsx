import React, { memo, useState, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { Helmet } from 'react-helmet-async';
import {
  SITE_URL, SAME_AS, X_HANDLE, X_URL, TELEGRAM_CHANNEL_HANDLE, TELEGRAM_CHANNEL_URL,
  TELEGRAM_BOT_HANDLE, TELEGRAM_BOT_URL, CONTACT_EMAIL,
} from '../config/brand';

function Contact() {
  const { t } = useTranslation();
  const [copied, setCopied] = useState({});

  const copyToClipboard = useCallback(async (text, key) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied((prev) => ({ ...prev, [key]: true }));
      setTimeout(() => setCopied((prev) => ({ ...prev, [key]: false })), 2000);
    } catch (err) {
      console.error('Copy failed:', err);
    }
  }, []);

  // Official links come from src/config/brand.js.
  const socialMedia = [
    { name: 'twitter', value: `X ${X_HANDLE}`, link: X_URL },
    { name: 'telegram', value: `${TELEGRAM_CHANNEL_HANDLE}`, link: TELEGRAM_CHANNEL_URL },
    { name: 'telegramBot', value: `${TELEGRAM_BOT_HANDLE}`, link: TELEGRAM_BOT_URL },
    { name: 'website', value: SITE_URL.replace('https://', ''), link: SITE_URL },
  ];

  const contactMethods = [
    { name: 'telegram', value: `${TELEGRAM_CHANNEL_HANDLE}`, link: TELEGRAM_CHANNEL_URL },
    { name: 'telegramBot', value: `${TELEGRAM_BOT_HANDLE}`, link: TELEGRAM_BOT_URL },
    { name: 'twitter', value: `X ${X_HANDLE}`, link: X_URL },
    { name: 'email', value: CONTACT_EMAIL, link: `mailto:${CONTACT_EMAIL}`, mailto: true },
  ];

  return (
    <div className="container mx-auto p-4 pt-20 min-h-screen">
      <Helmet>
        <title>{t('contact')} - Unix32</title>
        <meta name="description" content={t('metaDescriptionContact')} />
        <meta name="keywords" content={t('metaKeywordsContact')} />
        <meta property="og:title" content={`${t('contact')} - Unix32`} />
        <meta property="og:description" content={t('metaOgDescriptionContact')} />
        <meta property="og:type" content="website" />
        <meta property="og:url" content="https://unix32.com/contact" />
        <meta property="og:image" content="https://unix32.com/images/og-image-contact.webp" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={`${t('contact')} - Unix32`} />
        <meta name="twitter:description" content={t('metaTwitterDescriptionContact')} />
        <meta name="twitter:image" content="https://unix32.com/images/og-image-contact.webp" />
        <script type="application/ld+json">
          {JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'Organization',
            'name': 'Unix32',
            'url': 'https://unix32.com',
            'description': t('metaDescriptionContact'),
            'sameAs': SAME_AS,
            'contactPoint': contactMethods
              .filter((method) => method.link)
              .map((method) => (method.mailto
                ? { '@type': 'ContactPoint', 'contactType': method.name, 'email': method.value }
                : { '@type': 'ContactPoint', 'contactType': method.name, 'url': method.link })),
          })}
        </script>
      </Helmet>

      <main className="space-y-12 fade-in">
        <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold mb-10 text-center glowing-text fade-in text-black-300 break-words">
          {t('contact_us')}
        </h1>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
          <section className="card p-6 rounded-lg shadow-lg hover:shadow-xl transition-shadow duration-300 bg-gradient-to-br from-gray-800 to-gray-900">
            <h2 className="text-2xl font-semibold mb-4 text-black-300 glowing-text">
              {t('follow_us')}
            </h2>
            <ul role="list" className="space-y-3">
              {socialMedia.map((media) => (
                <li key={media.name} className="flex items-center justify-between relative">
                  <div className="flex flex-wrap items-center border border-cyan-400 rounded px-3 py-2 w-full">
                    <span className="text-black-300 min-w-[100px] capitalize">{t(media.name)}:</span>
                    <a
                      href={media.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-black-200 hover:underline ml-2 basis-full sm:basis-auto sm:flex-1 sm:min-w-0"
                      aria-label={t('followOn', { platform: t(media.name) })}
                    >
                      {media.value}
                    </a>
                  </div>
                  <button
                    onClick={() => copyToClipboard(media.value, media.name)}
                    className="ml-2 text-black-300 hover:text-black-400 focus:outline-none focus:ring-2 focus:ring-cyan-400"
                    aria-label={t('copy', { item: t(media.name) })}
                  >
                    ✍
                  </button>
                  {copied[media.name] && (
                    <span className="absolute right-0 top-[-20px] bg-green-500 text-white text-xs px-2 py-1 rounded">
                      {t('copied')}
                    </span>
                  )}
                </li>
              ))}
            </ul>
            <p className="mt-4 text-black-200">{t('anonymousFollow')}</p>
          </section>

          <section className="card p-6 rounded-lg shadow-lg hover:shadow-xl transition-shadow duration-300 bg-gradient-to-br from-gray-800 to-gray-900">
            <h2 className="text-2xl font-semibold mb-4 text-black-300 glowing-text">
              {t('contact_methods')}
            </h2>
            <ul role="list" className="space-y-3">
              {contactMethods.map((method) => (
                <li key={method.name} className="flex items-center justify-between relative">
                  <div className="flex flex-wrap items-center border border-cyan-400 rounded px-3 py-2 w-full">
                    <span className="text-black-300 min-w-[120px] capitalize">{t(method.name)}:</span>
                    {method.link ? (
                      <a
                        href={method.link}
                        target={method.mailto ? undefined : '_blank'}
                        rel={method.mailto ? undefined : 'noopener noreferrer'}
                        className="text-black-200 hover:underline ml-2 basis-full sm:basis-auto sm:flex-1 sm:min-w-0"
                        aria-label={t('contactVia', { method: t(method.name) })}
                      >
                        {method.value}
                      </a>
                    ) : (
                      <span className="text-black-200 ml-2 basis-full sm:basis-auto sm:flex-1 sm:min-w-0">
                        {method.value}
                      </span>
                    )}
                  </div>
                  <button
                    onClick={() => copyToClipboard(method.value, method.name)}
                    className="ml-2 text-black-300 hover:text-black-400 focus:outline-none focus:ring-2 focus:ring-cyan-400"
                    aria-label={t('copy', { item: t(method.name) })}
                  >
                    ✍
                  </button>
                  {copied[method.name] && (
                    <span className="absolute right-0 top-[-20px] bg-green-500 text-white text-xs px-2 py-1 rounded">
                      {t('copied')}
                    </span>
                  )}
                </li>
              ))}
            </ul>
            <p className="mt-4 text-black-200">{t('anonymousFeedback')}</p>
          </section>
        </div>

        <section className="py-6">
          <figure>
            <img
              src="/images/contact-hero.webp"
              srcSet="
                /images/contact-hero-sm.avif 640w,
                /images/contact-hero-md.avif 1280w,
                /images/contact-hero.avif 1920w,
                /images/contact-hero-sm.webp 640w,
                /images/contact-hero-md.webp 1280w,
                /images/contact-hero.webp 1920w
              "
              sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 33vw"
              alt={t('contactHeroAlt')}
              className="w-full brand-art object-contain aspect-[16/9]"
              loading="lazy"
              onError={(e) => {
                e.target.src = '/images/fallback-image.webp';
                console.error('Failed to load contact hero illustration');
              }}
            />
            <figcaption className="text-center text-sm text-black-200 mt-2">
              {t('contactHeroCaption')}
            </figcaption>
          </figure>
        </section>
      </main>

      <button
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        className="fixed bottom-4 right-4 p-4 bg-gradient-to-br from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700 rounded-full shadow-lg text-white focus:outline-none focus:ring-4 focus:ring-cyan-400"
        aria-label={t('backToTop')}
      >
        ↑
      </button>
    </div>
  );
}

export default memo(Contact);