import React from "react";
import { useTranslation } from 'react-i18next';
import { NavLink } from 'react-router-dom';
import { X_URL, X_HANDLE, TELEGRAM_CHANNEL_URL, TELEGRAM_CHANNEL_HANDLE, TELEGRAM_BOT_URL, TELEGRAM_BOT_HANDLE } from '../config/brand';

function Footer() {
  const { t } = useTranslation();

  return (
    <footer>
      <div className="foot-box">
        <div className="foot-main-text">
          2026 Unix32 (U32) {t('footcopyright')}
        </div>
        <div className="foot-sub-text">
          {t('footCodeIsLaw')} | {t('footFoundedAnonymously')} | {t('footHoldersMaintain')} | <NavLink to="/privacy-policy">{t('privacyPolicy')}</NavLink>
        </div>
        <div className="social-links">
          <a href={X_URL} target="_blank" rel="noopener noreferrer">X {X_HANDLE}</a>
          <a href={TELEGRAM_CHANNEL_URL} target="_blank" rel="noopener noreferrer">Telegram {TELEGRAM_CHANNEL_HANDLE}</a>
          <a href={TELEGRAM_BOT_URL} target="_blank" rel="noopener noreferrer">Bot {TELEGRAM_BOT_HANDLE}</a>
        </div>
      </div>
      <button
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        className="back-to-top"
        aria-label="Back to top"
      >
        ↑
      </button>
    </footer>
  );
};

export default Footer;