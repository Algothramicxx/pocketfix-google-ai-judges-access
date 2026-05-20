import "./src/global.css";
import React, { useEffect, useState } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useAuthStore } from './src/store/authStore';
import AuthNavigator from './src/navigation/AuthNavigator';
import CustomerNavigator from './src/navigation/CustomerNavigator';
import ProviderNavigator from './src/navigation/ProviderNavigator';
import NotificationToasts from './src/components/NotificationToasts';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from './src/lib/firebase';
import AsyncStorage from '@react-native-async-storage/async-storage';
import i18n, { initI18n } from './src/i18n';

import DrawerProvider from './src/context/DrawerContext';
import { navigationRef } from './src/navigation/navigationRef';

const queryClient = new QueryClient();

export default function App() {
  const { user, role, login, logout, fetchUserProfile } = useAuthStore();
  const [i18nReady, setI18nReady] = useState(false);

  // 1. Cold-start load saved language preference
  useEffect(() => {
    const startI18n = async () => {
      try {
        await initI18n();
      } catch (err) {
        console.warn('Failed to initialize i18n:', err);
      } finally {
        setI18nReady(true);
      }
    };
    startI18n();
  }, []);

  // 2. Sync profile configuration on Authentication State Change
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        let profile = await fetchUserProfile(firebaseUser.uid);
        if (!profile) {
          // Fallback if they authenticated but have no Firestore doc yet
          profile = {
            uid: firebaseUser.uid,
            email: firebaseUser.email || '',
            phone: firebaseUser.phoneNumber || '',
            name: firebaseUser.displayName || 'User',
            role: null,
            onboardingCompleted: false,
            profileCompleted: false,
            otpVerified: false,
          };
          await useAuthStore.getState().createUserDoc(firebaseUser.uid, profile);
        }

        // Setup double-persistence sync with user profile preferredLanguage
        if (profile) {
          if (profile.preferredLanguage) {
            await i18n.changeLanguage(profile.preferredLanguage);
            await AsyncStorage.setItem('preferredLanguage', profile.preferredLanguage);
          } else {
            const cachedLang = await AsyncStorage.getItem('preferredLanguage');
            if (cachedLang && ['en', 'ur', 'roman'].includes(cachedLang)) {
              profile.preferredLanguage = cachedLang as 'en' | 'ur' | 'roman';
              await useAuthStore.getState().updateUserDoc(firebaseUser.uid, { preferredLanguage: cachedLang as 'en' | 'ur' | 'roman' });
            }
          }
        }
        
        login(profile);
      } else {
        logout();
      }
    });
    return unsubscribe;
  }, []);

  // Render a clean, premium loading indicator while i18n mounts
  if (!i18nReady) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F9FAFB' }}>
        <ActivityIndicator size="large" color="#2563EB" />
      </View>
    );
  }

  // Routing logic:
  // 1. No user → Auth flow
  // 2. User but no role → Still in AuthNavigator (will land on RoleSelection)
  // 3. User + role=customer + profile complete → CustomerNavigator
  // 4. User + role=provider + profile complete → ProviderNavigator
  // 5. User + role + profile NOT complete → Still AuthNavigator (onboarding screens)

  const showCustomerApp = user && role === 'customer' && user.profileCompleted;
  const showProviderApp = user && role === 'provider' && user.profileCompleted;

  return (
    <QueryClientProvider client={queryClient}>
      <SafeAreaProvider>
        <NavigationContainer ref={navigationRef}>
          <DrawerProvider>
            {showCustomerApp ? (
              <CustomerNavigator />
            ) : showProviderApp ? (
              <ProviderNavigator />
            ) : (
              <AuthNavigator />
            )}
            {(showCustomerApp || showProviderApp) && <NotificationToasts />}
          </DrawerProvider>
        </NavigationContainer>
      </SafeAreaProvider>
    </QueryClientProvider>
  );
}
