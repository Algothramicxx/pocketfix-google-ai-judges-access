import React, { useRef, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Animated, Platform } from 'react-native';
import { Colors, Shadows, Radius } from '../theme/tokens';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getFocusedRouteNameFromRoute } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';

const TABS = [
  { key: 'ExploreTab', icon: '🔍', activeIcon: '🔍', labelKey: 'navigation.explore', defaultLabel: 'Explore' },
  { key: 'AIChatTab', icon: '🤖', activeIcon: '🤖', labelKey: 'navigation.aiChat', defaultLabel: 'AI Chat' },
  { key: 'AIFixTab', icon: '🛠️', activeIcon: '🛠️', labelKey: 'navigation.aiFix', defaultLabel: 'FixIt AI' },
  { key: 'BookingsTab', icon: '📋', activeIcon: '📋', labelKey: 'navigation.bookings', defaultLabel: 'Bookings' },
  { key: 'MessagesTab', icon: '💬', activeIcon: '💬', labelKey: 'navigation.messages', defaultLabel: 'Messages' },
];

// Height of the bar itself (icon 32 + label 14 + dot 8 + paddingVertical 8*2 = 70).
// Screens rendered under the absolute-positioned tab bar must add this as marginBottom.
export const TAB_BAR_HEIGHT = 70;

function TabItem({ tab, active, onPress }: { tab: typeof TABS[0]; active: boolean; onPress: () => void }) {
  const { t } = useTranslation();
  const scale = useRef(new Animated.Value(1)).current;
  const opacity = useRef(new Animated.Value(0.55)).current;
  const dotScale = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(scale, { toValue: active ? 1.15 : 1, useNativeDriver: true, friction: 8 }),
      Animated.spring(opacity, { toValue: active ? 1 : 0.55, useNativeDriver: true, friction: 8 }),
      Animated.spring(dotScale, { toValue: active ? 1 : 0, useNativeDriver: true, friction: 8 }),
    ]).start();
  }, [active]);

  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.8} style={styles.tabItem}>
      <Animated.View style={[
        styles.iconWrap, 
        active && styles.iconWrapActive, 
        { transform: [{ scale }], opacity }
      ]}>
        <Text style={styles.icon}>{active ? tab.activeIcon : tab.icon}</Text>
      </Animated.View>
      <Animated.Text style={[
        styles.label, 
        active && styles.labelActive, 
        { opacity }
      ]}>{t(tab.labelKey, tab.defaultLabel)}</Animated.Text>
      <Animated.View style={[
        styles.dot, 
        { transform: [{ scale: dotScale }] }
      ]} />
    </TouchableOpacity>
  );
}

export default function CustomTabBar({ state, descriptors, navigation }: any) {
  const insets = useSafeAreaInsets();
  const activeRoute = state.routes[state.index];
  const focusedRouteName = getFocusedRouteNameFromRoute(activeRoute) ?? activeRoute.name;
  
  // Hide bottom tab bar only on deeply nested / full-screen sub-screens.
  // NOTE: 'AIFixTab' (the root of the AI Fix stack) must NOT be in this list —
  // hiding it causes the tab bar to vanish the moment the user taps the FixIt AI tab.
  if (
    focusedRouteName === 'AIChat' ||
    focusedRouteName === 'MessagesTab' ||
    focusedRouteName === 'ChatScreen' ||
    focusedRouteName === 'ImagePreview' ||
    focusedRouteName === 'Diagnosis' ||
    focusedRouteName === 'RepairSteps' ||
    focusedRouteName === 'RepairCompletion' ||
    focusedRouteName === 'CreatePost' ||
    focusedRouteName === 'PostDetails'
  ) {
    return null;
  }

  return (
    <View style={[styles.container, { paddingBottom: Math.max(insets.bottom, 12) }]}>
      <View style={styles.bar}>
        {state.routes.map((route: any, index: number) => {
          const tab = TABS[index];
          if (!tab) return null;
          const active = state.index === index;
          return (
            <TabItem
              key={tab.key}
              tab={tab}
              active={active}
              onPress={() => {
                const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
                if (!active && !event.defaultPrevented) {
                  navigation.navigate(route.name);
                }
              }}
            />
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: 'rgba(255, 255, 255, 0.96)',
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    borderTopWidth: 1,
    borderTopColor: 'rgba(226, 232, 240, 0.8)',
    ...Shadows.lg,
  },
  bar: {
    flexDirection: 'row',
    paddingVertical: 8,
    paddingHorizontal: 12,
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  tabItem: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 2,
    flex: 1,
  },
  iconWrap: {
    width: 44, height: 32, borderRadius: Radius.md,
    alignItems: 'center', justifyContent: 'center',
  },
  iconWrapActive: {
    backgroundColor: Colors.primaryBg,
    borderWidth: 1,
    borderColor: Colors.primaryMuted,
  },
  icon: { fontSize: 20 },
  label: {
    fontSize: 10, fontWeight: '800', color: Colors.textMuted,
    marginTop: 2, letterSpacing: 0.2
  },
  labelActive: { color: Colors.primary, fontWeight: '900' },
  dot: {
    width: 4, height: 4, borderRadius: 2, backgroundColor: Colors.primary,
    marginTop: 4,
  },
});
