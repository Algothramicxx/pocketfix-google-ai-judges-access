import { initializeApp } from 'firebase/app';
import { initializeAuth, connectAuthEmulator } from 'firebase/auth';
// @ts-ignore
import { getReactNativePersistence } from 'firebase/auth';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getFirestore, connectFirestoreEmulator } from 'firebase/firestore';
import { getFunctions, connectFunctionsEmulator } from 'firebase/functions';
import { Platform } from 'react-native';

// ─── Firebase config ─────────────────────────────────────────────────────────
// In production: populate these via EXPO_PUBLIC_* env vars or replace directly
// after downloading your Firebase Web App config from the Firebase Console.
const firebaseConfig = {
  apiKey:            process.env.EXPO_PUBLIC_FIREBASE_API_KEY            || 'AIzaSyBWQKi8lwHC8f2vijqu5NSa7d48SXHcoAg',
  authDomain:        process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN        || 'aiseekho-fbeb1.firebaseapp.com',
  projectId:         process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID         || 'aiseekho-fbeb1',
  storageBucket:     process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET     || 'aiseekho-fbeb1.firebasestorage.app',
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || '837822598588',
  appId:             process.env.EXPO_PUBLIC_FIREBASE_APP_ID             || '1:837822598588:web:44146905b111d3591b2fb9',
  measurementId:     process.env.EXPO_PUBLIC_measurementId               || 'G-NJ7BK28Z1H',
};

const app = initializeApp(firebaseConfig);
export const auth = initializeAuth(app, {
  persistence: getReactNativePersistence(AsyncStorage)
});
export const db = getFirestore(app, 'pocketfix');
export const functions = getFunctions(app);

// ─── Emulator connections (development only) ─────────────────────────────────
// Disabled: using live Firebase backend (aiseekho-fbeb1).
// Uncomment below if you want to use local emulators:
//
// if (__DEV__) {
//   const host = Platform.OS === 'android' ? '10.0.2.2' : 'localhost';
//   try {
//     connectFirestoreEmulator(db, host, 8080);
//     connectFunctionsEmulator(functions, host, 5001);
//     connectAuthEmulator(auth, `http://${host}:9099`);
//   } catch (e) {
//     // Emulators already connected — safe to ignore on hot-reload
//   }
// }
