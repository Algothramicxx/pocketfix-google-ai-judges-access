import "./src/global.css";
import React, { useEffect } from 'react';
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

import DrawerProvider from './src/context/DrawerContext';
import { navigationRef } from './src/navigation/navigationRef';

const queryClient = new QueryClient();

export default function App() {
  const { user, role, login, logout, fetchUserProfile } = useAuthStore();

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
        login(profile);
      } else {
        logout();
      }
    });
    return unsubscribe;
  }, []);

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
