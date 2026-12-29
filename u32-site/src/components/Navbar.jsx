import React, { useState, useContext, useEffect, useRef } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ThemeContext } from '../context/ThemeContext';
import { selectLanguage, isRtlLang } from '../i18n';

const GlobeIcon = () => (
  <svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="9" /><path d="M3 12h18" /><path d="M12 3a14 14 0 0 1 0 18a14 14 0 0 1 0-18" />
  </svg>
);

function Navbar() {
  const { t, i18n } = useTranslation();
  const { theme, toggleTheme } = useContext(ThemeContext);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isMoreDropdownOpen, setIsMoreDropdownOpen] = useState(false);
  const [isLangDropdownOpen, setIsLangDropdownOpen] = useState(false);
  const navRef = useRef(null);
  const location = useLocation();

  useEffect(() => {
    setIsMoreDropdownOpen(false);
    setIsLangDropdownOpen(false);
    setIsMobileMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const closeOutside = (event) => {
      if (!navRef.current?.contains(event.target)) {
        setIsMoreDropdownOpen(false);
        setIsLangDropdownOpen(false);
        setIsMobileMenuOpen(false);
        return;
      }
      if (!event.target.closest('[data-more-menu]')) setIsMoreDropdownOpen(false);
      if (!event.target.closest('[data-lang-menu]')) setIsLangDropdownOpen(false);
    };
    const escape = (event) => {
      if (event.key === 'Escape') {
        setIsMoreDropdownOpen(false);
        setIsLangDropdownOpen(false);
        setIsMobileMenuOpen(false);
      }
    };
    document.addEventListener('pointerdown', closeOutside);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', closeOutside);
      document.removeEventListener('keydown', escape);
    };
  }, []);

  const toggleMoreDropdown = () => { setIsMoreDropdownOpen((o) => !o); setIsLangDropdownOpen(false); };
  const toggleLangDropdown = () => { setIsLangDropdownOpen((o) => !o); setIsMoreDropdownOpen(false); };

  const handleLanguageChange = (lang) => {
    selectLanguage(lang).then(() => {
      setIsLangDropdownOpen(false);
      setIsMobileMenuOpen(false);
    });
  };

  const languageMap = {
    en: 'English',
    zh: '中文',
    de: 'Deutsch',
    fr: 'Français',
    es: 'Español',
    pt: 'Português',
    ru: 'Русский',
    ja: '日本語',
    ko: '한국어',
    ar: 'العربية',
    tr: 'Türkçe',
    hi: 'हिन्दी',
    th: 'ไทย',
    it: 'Italiano',
    nl: 'Nederlands',
    uk: 'Українська',
    vi: 'Tiếng Việt',
    pl: 'Polski',
    id: 'Bahasa Indonesia',
    el: 'Ελληνικά',
    cs: 'Čeština',
    sv: 'Svenska',
    ro: 'Română',
    hu: 'Magyar',
    tl: 'Tagalog',
    ms: 'Bahasa Melayu',
    bg: 'Български',
    fi: 'Suomi',
    da: 'Dansk',
    no: 'Norsk',
    sk: 'Slovenčina',
    sr: 'Српски',
    hr: 'Hrvatski',
    he: 'עברית',
    fa: 'فارسی',
    ur: 'اردو',
    bn: 'বাংলা',
    si: 'සිංහල',
    my: 'မြန်မာ',
    km: 'ខ្មែរ',
  };

  const languages = Object.keys(languageMap);
  const current = i18n.resolvedLanguage || i18n.language || 'en';
  const moreItems = ['about', 'contact', 'technical-docs'];
  const moreLabel = (path) => t(`navbar${path.charAt(0).toUpperCase() + path.slice(1).replace('-', '')}`);
  const linkClass = ({ isActive }) => `nav-link ${isActive ? 'is-active' : ''}`;

  const langMenu = (mobile = false) => (
    <div className={`lang-menu ${mobile ? 'lang-menu-mobile' : ''}`} role="listbox" aria-label="Language">
      {languages.map((lang) => (
        <button
          key={lang}
          type="button"
          role="option"
          aria-selected={lang === current}
          lang={lang}
          dir={isRtlLang(lang) ? 'rtl' : 'ltr'}
          onClick={() => handleLanguageChange(lang)}
          className={`lang-option ${lang === current ? 'is-current' : ''}`}
        >
          {languageMap[lang]}
        </button>
      ))}
    </div>
  );

  return (
    <nav ref={navRef} className="site-nav" aria-label="Main">
      <div className="nav-inner">
        <div className="nav-start">
          <NavLink to="/" className="brand" aria-label="Unix32 home">
            <img className="brand-mark" src="/images/logo-nav.webp" width="36" height="36" alt="" aria-hidden="true" decoding="async" />
            <span className="brand-name">Unix32</span>
          </NavLink>
        </div>

        <div className="nav-center">
          <NavLink to="/" end className={linkClass}>{t('navbarHome')}</NavLink>
          <NavLink to="/purchase" className={linkClass}>{t('navbarPurchase')}</NavLink>
          <NavLink to="/whitepaper" className={linkClass}>{t('navbarWhitepaper')}</NavLink>
          <div className="relative" data-more-menu>
            <button type="button" onClick={toggleMoreDropdown} aria-expanded={isMoreDropdownOpen} className="nav-link">
              {t('navbarMore')} <span aria-hidden="true" className={`more-chevron ${isMoreDropdownOpen ? 'is-open' : ''}`}>⌄</span>
            </button>
            {isMoreDropdownOpen && (
              <div className="more-panel">
                {moreItems.map((path) => (
                  <NavLink key={path} to={`/${path}`} onClick={() => setIsMoreDropdownOpen(false)}
                    className={({ isActive }) => `more-link ${isActive ? 'is-active' : ''}`}>
                    {moreLabel(path)}
                  </NavLink>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="nav-end">
          <button type="button" onClick={toggleTheme} className="icon-btn" aria-label={t('navbarToggleTheme')}>
            {theme === 'dark' ? '☀' : '☾'}
          </button>
          <div className="relative nav-lang" data-lang-menu>
            <button type="button" onClick={toggleLangDropdown} aria-expanded={isLangDropdownOpen} className="lang-btn">
              <GlobeIcon />
              <span className="lang-label">{languageMap[current] || 'English'}</span>
              <span aria-hidden="true" className={`more-chevron ${isLangDropdownOpen ? 'is-open' : ''}`}>⌄</span>
            </button>
            {isLangDropdownOpen && langMenu(false)}
          </div>
          <button
            type="button"
            onClick={() => setIsMobileMenuOpen((o) => !o)}
            className="icon-btn menu-btn"
            aria-expanded={isMobileMenuOpen}
            aria-label={t('navbarToggleMobileMenu')}
          >
            {isMobileMenuOpen ? '✕' : '☰'}
          </button>
        </div>
      </div>

      {isMobileMenuOpen && (
        <div className="mobile-menu">
          <NavLink to="/" end className={linkClass}>{t('navbarHome')}</NavLink>
          <NavLink to="/purchase" className={linkClass}>{t('navbarPurchase')}</NavLink>
          <NavLink to="/whitepaper" className={linkClass}>{t('navbarWhitepaper')}</NavLink>
          {moreItems.map((path) => (
            <NavLink key={path} to={`/${path}`} className={linkClass}>{moreLabel(path)}</NavLink>
          ))}
          <div className="mobile-lang" data-lang-menu>
            <button type="button" onClick={toggleLangDropdown} aria-expanded={isLangDropdownOpen} className="lang-btn w-full">
              <GlobeIcon /><span className="lang-label">{languageMap[current] || 'English'}</span>
              <span aria-hidden="true" className={`more-chevron ${isLangDropdownOpen ? 'is-open' : ''}`}>⌄</span>
            </button>
            {isLangDropdownOpen && langMenu(true)}
          </div>
        </div>
      )}
    </nav>
  );
}

export default Navbar;
