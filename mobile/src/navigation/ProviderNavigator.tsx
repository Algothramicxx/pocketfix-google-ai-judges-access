import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import CustomProviderTabBar from '../components/CustomProviderTabBar';

// Core Screens
import ProviderDashboard from '../screens/provider/ProviderDashboard';
import ProviderJobs from '../screens/provider/ProviderJobs';
import ProviderEarnings from '../screens/provider/ProviderEarnings';
import ProviderNotifications from '../screens/provider/ProviderNotifications';
import ProviderProfile from '../screens/provider/ProviderProfile';
import AgentTraceScreen from '../screens/demo/AgentTraceScreen';
import ProviderMessages from '../screens/provider/ProviderMessages';
import DisputeScreen from '../screens/customer/DisputeScreen';

// Secondary/Drawer Screens
import PrivacyPolicyScreen from '../screens/secondary/PrivacyPolicyScreen';
import TermsConditionsScreen from '../screens/secondary/TermsConditionsScreen';
import HelpSupportScreen from '../screens/secondary/HelpSupportScreen';
import SettingsScreen from '../screens/secondary/SettingsScreen';
import LanguageScreen from '../screens/secondary/LanguageScreen';
import ThemeScreen from '../screens/secondary/ThemeScreen';
import DocumentsScreen from '../screens/secondary/DocumentsScreen';
import ReviewsScreen from '../screens/secondary/ReviewsScreen';
import ServicesPricingScreen from '../screens/secondary/ServicesPricingScreen';
import ServiceRadiusScreen from '../screens/secondary/ServiceRadiusScreen';
import ChatScreen from '../screens/secondary/ChatScreen';
import BookingDetailsScreen from '../screens/secondary/BookingDetailsScreen';

// ─── Stack Creators for Tabs ──────────────────────────────────────────
const DashboardStack = createNativeStackNavigator();
function DashboardStackScreen() {
  return (
    <DashboardStack.Navigator screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
      <DashboardStack.Screen name="DashboardMain" component={ProviderDashboard} />
      <DashboardStack.Screen name="Traces" component={AgentTraceScreen} />
    </DashboardStack.Navigator>
  );
}

const JobsStack = createNativeStackNavigator();
function JobsStackScreen() {
  return (
    <JobsStack.Navigator screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
      <JobsStack.Screen name="JobsMain" component={ProviderJobs} />
    </JobsStack.Navigator>
  );
}

const EarningsStack = createNativeStackNavigator();
function EarningsStackScreen() {
  return (
    <EarningsStack.Navigator screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
      <EarningsStack.Screen name="EarningsMain" component={ProviderEarnings} />
    </EarningsStack.Navigator>
  );
}

const MessagesStack = createNativeStackNavigator();
function MessagesStackScreen() {
  return (
    <MessagesStack.Navigator screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
      <MessagesStack.Screen name="MessagesMain" component={ProviderMessages} />
    </MessagesStack.Navigator>
  );
}

// ─── Bottom Tab Navigator ───────────────────────────────────────────────
const Tab = createBottomTabNavigator();
function ProviderTabNavigator() {
  return (
    <Tab.Navigator
      tabBar={(props) => <CustomProviderTabBar {...props} />}
      screenOptions={{
        headerShown: false,
      }}
    >
      <Tab.Screen name="DashboardTab" component={DashboardStackScreen} />
      <Tab.Screen name="JobsTab" component={JobsStackScreen} />
      <Tab.Screen name="MessagesTab" component={MessagesStackScreen} />
      <Tab.Screen name="EarningsTab" component={EarningsStackScreen} />
      <Tab.Screen name="TracesTab" component={AgentTraceScreen} />
    </Tab.Navigator>
  );
}

// ─── Parent App Navigator ───────────────────────────────────────────────
const ProviderAppStack = createNativeStackNavigator();
export default function ProviderNavigator() {
  return (
    <ProviderAppStack.Navigator screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
      <ProviderAppStack.Screen name="ProviderTabs" component={ProviderTabNavigator} />
      <ProviderAppStack.Screen name="PrivacyPolicy" component={PrivacyPolicyScreen} />
      <ProviderAppStack.Screen name="TermsConditions" component={TermsConditionsScreen} />
      <ProviderAppStack.Screen name="HelpSupport" component={HelpSupportScreen} />
      <ProviderAppStack.Screen name="Settings" component={SettingsScreen} />
      <ProviderAppStack.Screen name="Language" component={LanguageScreen} />
      <ProviderAppStack.Screen name="Theme" component={ThemeScreen} />
      
      {/* Provider Business & Work secondary screens */}
      <ProviderAppStack.Screen name="Documents" component={DocumentsScreen} />
      <ProviderAppStack.Screen name="Reviews" component={ReviewsScreen} />
      <ProviderAppStack.Screen name="ServicesPricing" component={ServicesPricingScreen} />
      <ProviderAppStack.Screen name="ServiceRadius" component={ServiceRadiusScreen} />
      <ProviderAppStack.Screen name="Profile" component={ProviderProfile} />
      <ProviderAppStack.Screen name="Notifications" component={ProviderNotifications} />
      <ProviderAppStack.Screen name="Dispute" component={DisputeScreen} />
      <ProviderAppStack.Screen name="ChatScreen" component={ChatScreen} />
      <ProviderAppStack.Screen name="BookingDetails" component={BookingDetailsScreen} />
    </ProviderAppStack.Navigator>
  );
}
