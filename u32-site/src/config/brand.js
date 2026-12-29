// Central brand / contact settings for the public Unix32 (U32) website (unix32.com).
// Change links here only; pages import from this file.

export const BRAND_NAME = 'Unix32';
export const TOKEN_SYMBOL = 'U32';

// Public website.
export const SITE_URL = 'https://unix32.com';
export const siteUrl = (path = '') => SITE_URL + (path.startsWith('/') || path === '' ? path : '/' + path);

// Official social accounts.
export const X_HANDLE = '@unix32founder';
export const X_URL = 'https://x.com/unix32founder';
export const TELEGRAM_CHANNEL_HANDLE = '@Unix32';
export const TELEGRAM_CHANNEL_URL = 'https://t.me/Unix32';
export const TELEGRAM_BOT_HANDLE = '@unix32bot';
export const TELEGRAM_BOT_URL = 'https://t.me/unix32bot';

// Official email (live since 2026-12-18), shown on the Contact page.
export const CONTACT_EMAIL = 'admin@unix32.com';

// Internal site unix32.org is intentionally NOT linked from the public site.

// Profiles listed in schema.org sameAs metadata.
export const SAME_AS = [X_URL, TELEGRAM_CHANNEL_URL, TELEGRAM_BOT_URL];

// Share links (share buttons on the Community page).
export const xShareUrl = (url, text) =>
  'https://x.com/intent/tweet?url=' + encodeURIComponent(url) + '&text=' + encodeURIComponent(text);
export const telegramShareUrl = (url, text) =>
  'https://t.me/share/url?url=' + encodeURIComponent(url) + '&text=' + encodeURIComponent(text);
