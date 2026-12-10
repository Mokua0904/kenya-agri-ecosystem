import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import enTranslation from './locales/en.json';
import swTranslation from './locales/sw.json'; // We need to create this file

import LanguageDetector from 'i18next-browser-languagedetector';

const resources = {
  en: { translation: enTranslation },
  sw: { translation: swTranslation },
};

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    fallbackLng: 'en',
    detection: {
      order: ['localStorage', 'cookie', 'navigator'],
      caches: ['localStorage', 'cookie'],
    },
    interpolation: {
      escapeValue: false, // react already saves from xss
    },
  });

export default i18n;