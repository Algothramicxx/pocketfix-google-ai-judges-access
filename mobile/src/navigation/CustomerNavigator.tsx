import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import CustomTabBar from '../components/CustomTabBar';

// Core Screens
import HomeScreen from '../screens/customer/HomeScreen';
import AIChatScreen from '../screens/customer/AIChatScreen';
import IntentConfirmationScreen from '../screens/customer/IntentConfirmationScreen';
import MatchingScreen from '../screens/customer/MatchingScreen';
import ProviderProfileScreen from '../screens/customer/ProviderProfileScreen';
import TrackingScreen from '../screens/customer/TrackingScreen';
import BookingsListScreen from '../screens/customer/BookingsListScreen';
import DisputeScreen from '../screens/customer/DisputeScreen';
import BillingAddressScreen from '../screens/customer/BillingAddressScreen';
import ProfileScreen from '../screens/customer/ProfileScreen';
import AgentTraceScreen from '../screens/demo/AgentTraceScreen';

// Secondary/Drawer Screens
import PrivacyPolicyScreen from '../screens/secondary/PrivacyPolicyScreen';
import TermsConditionsScreen from '../screens/secondary/TermsConditionsScreen';
import HelpSupportScreen from '../screens/secondary/HelpSupportScreen';
import SettingsScreen from '../screens/secondary/SettingsScreen';
import LanguageScreen from '../screens/secondary/LanguageScreen';
import ThemeScreen from '../screens/secondary/ThemeScreen';

// ─── Explore Stack ──────────────────────────────────────────────────────
const ExploreStack = createNativeStackNavigator();
function ExploreStackScreen() {
  return (
    <ExploreStack.Navigator screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
      <ExploreStack.Screen name="Home" component={HomeScreen} />
      <ExploreStack.Screen name="AIChat" component={AIChatScreen} />
      <ExploreStack.Screen name="IntentConfirmation" component={IntentConfirmationScreen} />
      <ExploreStack.Screen name="Matching" component={MatchingScreen} />
      <ExploreStack.Screen name="ProviderProfile" component={ProviderProfileScreen} />
      <ExploreStack.Screen name="Tracking" component={TrackingScreen} />
      <ExploreStack.Screen name="BillingAddress" component={BillingAddressScreen} />
      <ExploreStack.Screen name="Dispute" component={DisputeScreen} />
    </ExploreStack.Navigator>
  );
}

// ─── Bookings Stack ─────────────────────────────────────────────────────
const BookingsStack = createNativeStackNavigator();
function BookingsStackScreen() {
  return (
    <BookingsStack.Navigator screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
      <BookingsStack.Screen name="BookingsList" component={BookingsListScreen} />
      <BookingsStack.Screen name="Tracking" component={TrackingScreen} />
      <BookingsStack.Screen name="Dispute" component={DisputeScreen} />
    </BookingsStack.Navigator>
  );
}

// ─── Profile Stack ──────────────────────────────────────────────────────
const ProfileStack = createNativeStackNavigator();
function ProfileStackScreen() {
  return (
    <ProfileStack.Navigator screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
      <ProfileStack.Screen name="ProfileMain" component={ProfileScreen} />
      <ProfileStack.Screen name="BillingAddress" component={BillingAddressScreen} />
      <ProfileStack.Screen name="Dispute" component={DisputeScreen} />
    </ProfileStack.Navigator>
  );
}

// ─── Messages Stack ─────────────────────────────────────────────────────
const MessagesStack = createNativeStackNavigator();
function MessagesStackScreen() {
  return (
    <MessagesStack.Navigator screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
      <MessagesStack.Screen name="AIChat" component={AIChatScreen} />
      <MessagesStack.Screen name="IntentConfirmation" component={IntentConfirmationScreen} />
      <MessagesStack.Screen name="Matching" component={MatchingScreen} />
      <MessagesStack.Screen name="ProviderProfile" component={ProviderProfileScreen} />
      <MessagesStack.Screen name="Tracking" component={TrackingScreen} />
    </MessagesStack.Navigator>
  );
}

// ─── Bottom Tab Navigator ───────────────────────────────────────────────
const Tab = createBottomTabNavigator();
function CustomerTabNavigator() {
  return (
    <Tab.Navigator
      tabBar={(props) => <CustomTabBar {...props} />}
      screenOptions={{
        headerShown: false,
      }}
    >
      <Tab.Screen name="ExploreTab" component={ExploreStackScreen} />
      <Tab.Screen name="BookingsTab" component={BookingsStackScreen} />
      <Tab.Screen name="MessagesTab" component={MessagesStackScreen} />
      <Tab.Screen name="TracesTab" component={AgentTraceScreen} />
      <Tab.Screen name="ProfileTab" component={ProfileStackScreen} />
    </Tab.Navigator>
  );
}

// ─── Parent App Navigator ───────────────────────────────────────────────
const CustomerAppStack = createNativeStackNavigator();
export default function CustomerNavigator() {
  return (
    <CustomerAppStack.Navigator screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
      <CustomerAppStack.Screen name="CustomerTabs" component={CustomerTabNavigator} />
      <CustomerAppStack.Screen name="PrivacyPolicy" component={PrivacyPolicyScreen} />
      <CustomerAppStack.Screen name="TermsConditions" component={TermsConditionsScreen} />
      <CustomerAppStack.Screen name="HelpSupport" component={HelpSupportScreen} />
      <CustomerAppStack.Screen name="Settings" component={SettingsScreen} />
      <CustomerAppStack.Screen name="Language" component={LanguageScreen} />
      <CustomerAppStack.Screen name="Theme" component={ThemeScreen} />
      
      {/* Globally navigable copies so the drawer can route to them directly */}
      <CustomerAppStack.Screen name="BillingAddress" component={BillingAddressScreen} />
      <CustomerAppStack.Screen name="Dispute" component={DisputeScreen} />
    </CustomerAppStack.Navigator>
  );
}
