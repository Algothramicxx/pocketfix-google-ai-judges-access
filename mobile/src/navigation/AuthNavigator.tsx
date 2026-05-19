import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useAuthStore } from '../store/authStore';
import LoginScreen from '../screens/auth/LoginScreen';
import CreateAccountScreen from '../screens/auth/CreateAccountScreen';
import ForgotPasswordScreen from '../screens/auth/ForgotPasswordScreen';
import OTPVerificationScreen from '../screens/auth/OTPVerificationScreen';
import RoleSelectionScreen from '../screens/auth/RoleSelectionScreen';
import CompleteCustomerProfileScreen from '../screens/onboarding/CompleteCustomerProfileScreen';
import CompleteProviderProfileStep1 from '../screens/onboarding/CompleteProviderProfileStep1';
import CompleteProviderProfileStep2 from '../screens/onboarding/CompleteProviderProfileStep2';

const Stack = createNativeStackNavigator();

export default function AuthNavigator() {
  const { user } = useAuthStore();

  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
      }}
    >
      {!user ? (
        // ── Not Logged In ──
        <>
          <Stack.Screen name="Login" component={LoginScreen} />
          <Stack.Screen name="CreateAccount" component={CreateAccountScreen} />
          <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
          <Stack.Screen name="OTPVerification" component={OTPVerificationScreen} />
        </>
      ) : !user.otpVerified ? (
        // ── Logged In, Needs OTP Verification ──
        <Stack.Screen
          name="OTPVerification"
          component={OTPVerificationScreen}
          initialParams={{
            phoneOrEmail: user.email || user.phone,
            name: user.name,
            mode: 'signup',
          }}
        />
      ) : !user.role ? (
        // ── Logged In, Needs Role ──
        <Stack.Screen name="RoleSelection" component={RoleSelectionScreen} />
      ) : user.role === 'customer' ? (
        // ── Customer Profile ──
        <Stack.Screen name="CompleteCustomerProfile" component={CompleteCustomerProfileScreen} />
      ) : (
        // ── Provider Profile ──
        <>
          <Stack.Screen name="CompleteProviderProfileStep1" component={CompleteProviderProfileStep1} />
          <Stack.Screen name="CompleteProviderProfileStep2" component={CompleteProviderProfileStep2} />
        </>
      )}
    </Stack.Navigator>
  );
}
