import React, { createContext, useState, useEffect } from 'react';

export const ThemeContext = createContext();

export const ThemeProvider = ({ children }) => {
  const [theme, setTheme] = useState('dark');

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  useEffect(() => {
    const image = theme === 'dark' ? '/images/night.webp' : '/images/day.webp';
    document.body.className = theme === 'dark' ? 'dark-theme' : 'light-theme';
    document.body.style.background = `url(${image}) no-repeat center center fixed`;
    document.body.style.backgroundSize = 'cover';
  }, [theme]);

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};