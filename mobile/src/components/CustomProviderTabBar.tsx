import React, { useRef, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Animated } from 'react-native';
import { Colors, Shadows } from '../theme/tokens';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getFocusedRouteNameFromRoute } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';

const TABS = [
  { key: 'DashboardTab', icon: '📊', activeIcon: '📊', labelKey: 'navigation.console', defaultLabel: 'Console' },
  { key: 'JobsTab', icon: '📋', activeIcon: '📋', labelKey: 'navigation.bookings', defaultLabel: 'Bookings' },
  { key: 'MessagesTab', icon: '💬', activeIcon: '💬', labelKey: 'navigation.messages', defaultLabel: 'Messages' },
  { key: 'EarningsTab', icon: '💰', activeIcon: '💰', labelKey: 'navigation.earnings', defaultLabel: 'Earnings' },
  { key: 'TracesTab', icon: '⚡', activeIcon: '⚡', labelKey: 'navigation.aiLogs', defaultLabel: 'AI Logs' },
];

function TabItem({ tab, active, onPress }: { tab: typeof TABS[0]; active: boolean; onPress: () => void }) {
  const { t } = useTranslation();
  const scale = useRef(new Animated.Value(1)).current;
  const dotWidth = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(scale, { toValue: active ? 1.15 : 1, useNativeDriver: true, friction: 8 }),
      Animated.spring(dotWidth, { toValue: active ? 22 : 0, useNativeDriver: false, friction: 8 }),
    ]).start();
  }, [active]);

  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.7} style={styles.tabItem}>
      <Animated.View style={[styles.iconWrap, active && styles.iconWrapActive, { transform: [{ scale }] }]}>
        <Text style={[styles.icon, active && styles.iconActive]}>{active ? tab.activeIcon : tab.icon}</Text>
      </Animated.View>
      <Text style={[styles.label, active && styles.labelActive]}>{t(tab.labelKey, tab.defaultLabel)}</Text>
      <Animated.View style={[styles.dot, { width: dotWidth }]} />
    </TouchableOpacity>
  );
}

export default function CustomProviderTabBar({ state, descriptors, navigation }: any) {
  const insets = useSafeAreaInsets();
  const activeRoute = state.routes[state.index];
  const focusedRouteName = getFocusedRouteNameFromRoute(activeRoute) ?? activeRoute.name;

  return (
    <View style={[styles.container, { paddingBottom: Math.max(insets.bottom + 8, 16) }]}>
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
    backgroundColor: 'transparent',
  },
  bar: {
    flexDirection: 'row',
    backgroundColor: Colors.surface,
    marginHorizontal: 16,
    borderRadius: 24,
    paddingVertical: 10,
    paddingHorizontal: 6,
    ...Shadows.lg,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
  },
  iconWrap: {
    width: 42, height: 34, borderRadius: 14,
    alignItems: 'center', justifyContent: 'center',
  },
  iconWrapActive: {
    backgroundColor: Colors.primaryBg,
  },
  icon: { fontSize: 21, opacity: 0.5 },
  iconActive: { opacity: 1 },
  label: {
    fontSize: 10, fontWeight: '600', color: Colors.textMuted,
    marginTop: 3,
  },
  labelActive: { color: Colors.primary, fontWeight: '700' },
  dot: {
    height: 3, borderRadius: 2, backgroundColor: Colors.primary,
    marginTop: 4,
  },
});
