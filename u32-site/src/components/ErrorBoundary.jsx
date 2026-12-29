import React from 'react';
import { useTranslation } from 'react-i18next';
export function ErrorFallback() {
  const { t } = useTranslation();
  return <div role="alert" className="container mx-auto px-4 py-12 text-center">
    <h1 className="text-2xl font-bold mb-4">{t('errorTitle')}</h1>
    <p className="mb-4">{t('errorMessage')}</p>
    <a href="/" className="underline">Unix32 — Home</a>
  </div>;
}
export default class ErrorBoundary extends React.Component {
  state = { hasError: false };
  static getDerivedStateFromError() { return { hasError: true }; }
  componentDidCatch(error, info) { console.error('Page rendering failed:', error, info); }
  render() { return this.state.hasError ? <ErrorFallback /> : this.props.children; }
}
