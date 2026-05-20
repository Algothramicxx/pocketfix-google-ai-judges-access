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
import MessagesScreen from '../screens/customer/MessagesScreen';

// Secondary/Drawer Screens
import PrivacyPolicyScreen from '../screens/secondary/PrivacyPolicyScreen';
import TermsConditionsScreen from '../screens/secondary/TermsConditionsScreen';
import HelpSupportScreen from '../screens/secondary/HelpSupportScreen';
import SettingsScreen from '../screens/secondary/SettingsScreen';
import LanguageScreen from '../screens/secondary/LanguageScreen';
import ThemeScreen from '../screens/secondary/ThemeScreen';
import ChatScreen from '../screens/secondary/ChatScreen';
import BookingDetailsScreen from '../screens/secondary/BookingDetailsScreen';

// AI Fix Screens
import AIFixAssistantScreen from '../screens/customer/fix/AIFixAssistantScreen';
import ImagePreviewScreen from '../screens/customer/fix/ImagePreviewScreen';
import DiagnosisScreen from '../screens/customer/fix/DiagnosisScreen';
import RepairStepsScreen from '../screens/customer/fix/RepairStepsScreen';
import RepairCompletionScreen from '../screens/customer/fix/RepairCompletionScreen';
import CreatePostScreen from '../screens/customer/fix/CreatePostScreen';
import CommunityFeedScreen from '../screens/customer/fix/CommunityFeedScreen';
import PostDetailsScreen from '../screens/customer/fix/PostDetailsScreen';
import LeaderboardScreen from '../screens/customer/fix/LeaderboardScreen';
import MyFixesScreen from '../screens/customer/fix/MyFixesScreen';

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

// ─── Messages Stack ─────────────────────────────────────────────────────
const MessagesStack = createNativeStackNavigator();
function MessagesStackScreen() {
  return (
    <MessagesStack.Navigator screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
      <MessagesStack.Screen name="MessagesMain" component={MessagesScreen} />
    </MessagesStack.Navigator>
  );
}

// ─── AI Chat Stack ──────────────────────────────────────────────────────
const AIChatStack = createNativeStackNavigator();
function AIChatStackScreen() {
  return (
    <AIChatStack.Navigator screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
      <AIChatStack.Screen name="AIChatMain" component={AIChatScreen} />
      <AIChatStack.Screen name="IntentConfirmation" component={IntentConfirmationScreen} />
      <AIChatStack.Screen name="Matching" component={MatchingScreen} />
      <AIChatStack.Screen name="ProviderProfile" component={ProviderProfileScreen} />
      <AIChatStack.Screen name="Tracking" component={TrackingScreen} />
      <AIChatStack.Screen name="BillingAddress" component={BillingAddressScreen} />
      <AIChatStack.Screen name="Dispute" component={DisputeScreen} />
    </AIChatStack.Navigator>
  );
}

// ─── AI Fix Stack ───────────────────────────────────────────────────────
const AIFixStack = createNativeStackNavigator();
function AIFixStackScreen() {
  return (
    <AIFixStack.Navigator screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
      <AIFixStack.Screen name="AIFixAssistant" component={AIFixAssistantScreen} />
      <AIFixStack.Screen name="ImagePreview" component={ImagePreviewScreen} />
      <AIFixStack.Screen name="Diagnosis" component={DiagnosisScreen} />
      <AIFixStack.Screen name="RepairSteps" component={RepairStepsScreen} />
      <AIFixStack.Screen name="RepairCompletion" component={RepairCompletionScreen} />
      <AIFixStack.Screen name="CreatePost" component={CreatePostScreen} />
      <AIFixStack.Screen name="CommunityFeed" component={CommunityFeedScreen} />
      <AIFixStack.Screen name="PostDetails" component={PostDetailsScreen} />
      <AIFixStack.Screen name="Leaderboard" component={LeaderboardScreen} />
      <AIFixStack.Screen name="MyFixes" component={MyFixesScreen} />
    </AIFixStack.Navigator>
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
      <Tab.Screen name="AIChatTab" component={AIChatStackScreen} />
      <Tab.Screen name="AIFixTab" component={AIFixStackScreen} />
      <Tab.Screen name="BookingsTab" component={BookingsStackScreen} />
      <Tab.Screen name="MessagesTab" component={MessagesStackScreen} />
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
      <CustomerAppStack.Screen name="Profile" component={ProfileScreen} />
      <CustomerAppStack.Screen name="ChatScreen" component={ChatScreen} />
      <CustomerAppStack.Screen name="BookingDetails" component={BookingDetailsScreen} />

      {/* AI Fix and Community screens for Drawer global routing */}
      <CustomerAppStack.Screen name="MyFixes" component={MyFixesScreen} />
      <CustomerAppStack.Screen name="CommunityFeed" component={CommunityFeedScreen} />
      <CustomerAppStack.Screen name="Leaderboard" component={LeaderboardScreen} />
      <CustomerAppStack.Screen name="Traces" component={AgentTraceScreen} />
    </CustomerAppStack.Navigator>
  );
}
