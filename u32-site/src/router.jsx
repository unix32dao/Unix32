import { createBrowserRouter } from 'react-router-dom';
import App from './App';
import Home from './pages/Home';
import { ErrorFallback } from './components/ErrorBoundary';
export default createBrowserRouter([{
  path: '/', element: <App />, errorElement: <ErrorFallback />,
  children: [
    { index: true, element: <Home /> },
    { path: 'about', lazy: async () => ({ Component: (await import('./pages/About')).default }) },
    { path: 'contact', lazy: async () => ({ Component: (await import('./pages/Contact')).default }) },
    { path: 'community', lazy: async () => ({ Component: (await import('./pages/Community')).default }) },
    { path: 'privacy-policy', lazy: async () => ({ Component: (await import('./pages/PrivacyPolicy')).default }) },
    { path: 'whitepaper', lazy: async () => ({ Component: (await import('./pages/Whitepaper')).default }) },
    { path: 'whitepaper/html', lazy: async () => ({ Component: (await import('./pages/WhitepaperHtml')).default }) },
    { path: 'technical-docs', lazy: async () => ({ Component: (await import('./pages/TechnicalDocs')).default }) },
    { path: 'purchase', lazy: async () => ({ Component: (await import('./pages/Purchase')).default }) },
    { path: 'token', lazy: async () => ({ Component: (await import('./pages/Purchase')).default }) },
    { path: 'network-help', lazy: async () => ({ Component: (await import('./pages/NetworkHelp')).default }) },
    { path: '*', element: <ErrorFallback /> },
  ],
}]);
