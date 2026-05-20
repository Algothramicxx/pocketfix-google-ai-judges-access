import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { en } from './translations/en';
import { ur } from './translations/ur';
import { roman } from './translations/roman';

export const initI18n = async () => {
  let preferredLanguage = 'en';
  try {
    const savedLanguage = await AsyncStorage.getItem('preferredLanguage');
    if (savedLanguage && ['en', 'ur', 'roman'].includes(savedLanguage)) {
      preferredLanguage = savedLanguage;
    }
  } catch (error) {
    console.warn('[i18n] Error loading language from AsyncStorage:', error);
  }

  await i18n
    .use(initReactI18next)
    .init({
      resources: {
        en,
        ur,
        roman,
      },
      lng: preferredLanguage,
      fallbackLng: 'en',
      compatibilityJSON: 'v4', // Fixes react-native interpolation compatibility issues
      interpolation: {
        escapeValue: false, // React already safeguards from XSS
      },
      react: {
        useSuspense: false, // Prevents loading/suspense issues in React Native
      }
    });

  return preferredLanguage;
};

export default i18n;
