import React, { useEffect, useContext } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import { ThemeContext } from './context/ThemeContext';
import ErrorBoundary from './components/ErrorBoundary';
import CookieConsent from 'react-cookie-consent';
import { Link } from 'react-router-dom';
import { applyDocumentLanguage } from './i18n';

function App() {
  const { theme } = useContext(ThemeContext);
  const location = useLocation();
  const { i18n, t } = useTranslation();

  // dir/lang are set from the active language only (rtl for ar/fa/he/ur, ltr for everything else)
  useEffect(() => {
    applyDocumentLanguage(i18n.resolvedLanguage || i18n.language);
  }, [i18n.language, i18n.resolvedLanguage]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  return (
    <ErrorBoundary>
      <div className={`flex flex-col min-h-screen ${theme === 'dark' ? 'dark-theme' : 'light-theme'}`}>
        <Navbar />
        <main className="app-main flex-grow">
          <Outlet />
        </main>
        <Footer />
        {/* Cookie 同意弹窗，全局实现 */}
        <CookieConsent
          location="bottom"
          buttonText={t('cookieAccept')}
          declineButtonText={t('cookieDecline')}
          cookieName="unix32-cookie-consent"
          style={{ background: 'linear-gradient(to right, #1F2937, #111827)', color: '#E5E7EB' }}
          buttonStyle={{ background: 'none', color: '#00BCD4', fontSize: '14px', padding: '8px 16px', borderRadius: '4px', border: '1px solid #00BCD4' }}
          declineButtonStyle={{ background: 'none', color: '#9CA3AF', fontSize: '14px', padding: '8px 16px', borderRadius: '4px', border: '1px solid #9CA3AF' }}
          expires={150}
          enableDeclineButton
          onAccept={() => {
            console.log('Cookies accepted');
          }}
          onDecline={() => {
            console.log('Cookies declined');
          }}
        >
          {t('cookieNotice')}{' '}
          <Link to="/privacy-policy" className="text-black-300 hover:text-black-500 underline">
            {t('cookiePolicyLink')}
          </Link>
        </CookieConsent>
      </div>
    </ErrorBoundary>
  );
}

export default App;