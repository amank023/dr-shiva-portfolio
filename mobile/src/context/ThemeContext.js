import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { STORAGE_KEYS } from '../config/apiConfig';

const LightTheme = {
  dark: false,
  colors: {
    primary: '#0284c7',
    primaryLight: '#e0f2fe',
    primaryDark: '#0369a1',
    accent: '#0d9488',
    accentLight: '#ccfbf1',
    heroBg: '#0c4a6e',
    heroSurface: '#075985',
    heroBorder: '#0284c7',
    background: '#f2f6fb',
    surface: '#ffffff',
    surfaceHighlight: '#f8fafc',
    card: '#ffffff',
    cardBorder: '#dce6f2',
    border: '#cbd5e1',
    headerBg: '#ffffff',
    text: '#0f172a',
    textSecondary: '#334155',
    textMuted: '#64748b',
    success: '#059669',
    successLight: '#dcfce7',
    warning: '#d97706',
    warningLight: '#fef3c7',
    danger: '#dc2626',
    dangerLight: '#fee2e2',
    info: '#2563eb',
    infoLight: '#dbeafe',
    badgeBg: '#eef4fb',
    inputBg: '#f8fafc',
    inputBorder: '#cbd5e1',
    pulse: '#10b981'
  }
};

const DarkTheme = {
  dark: true,
  colors: {
    primary: '#38bdf8',
    primaryLight: '#0f2d4a',
    primaryDark: '#0284c7',
    accent: '#2dd4bf',
    accentLight: '#134e4a',
    heroBg: '#0f1e36',
    heroSurface: '#152847',
    heroBorder: '#1e3a5f',
    background: '#070d19',
    surface: '#111b2e',
    surfaceHighlight: '#182640',
    card: '#111b2e',
    cardBorder: '#1f3150',
    border: '#233658',
    headerBg: '#0b1322',
    text: '#f8fafc',
    textSecondary: '#cbd5e1',
    textMuted: '#64748b',
    success: '#34d399',
    successLight: '#064e3b',
    warning: '#fbbf24',
    warningLight: '#78350f',
    danger: '#f87171',
    dangerLight: '#7f1d1d',
    info: '#60a5fa',
    infoLight: '#1e3a8a',
    badgeBg: '#182640',
    inputBg: '#182640',
    inputBorder: '#2a4168',
    pulse: '#34d399'
  }
};

const ThemeContext = createContext();

export const ThemeProvider = ({ children }) => {
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEYS.THEME_MODE)
      .then((val) => {
        if (val === 'dark') setIsDark(true);
      })
      .catch(() => {});
  }, []);

  const toggleTheme = () => {
    setIsDark((prev) => {
      const next = !prev;
      AsyncStorage.setItem(STORAGE_KEYS.THEME_MODE, next ? 'dark' : 'light').catch(() => {});
      return next;
    });
  };

  const theme = isDark ? DarkTheme : LightTheme;

  return (
    <ThemeContext.Provider value={{ theme, isDark, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => useContext(ThemeContext);
