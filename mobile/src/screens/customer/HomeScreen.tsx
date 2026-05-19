import React, { useEffect, useState } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet, Dimensions, Platform
} from 'react-native';
import { useAuthStore } from '../../store/authStore';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Spacing, Radius, Shadows, Typography } from '../../theme/tokens';
import { SERVICE_CATALOG } from '../../constants/services';
import { seedProvidersIfNeeded } from '../../lib/seeder';
import { useDrawer } from '../../context/DrawerContext';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../../lib/firebase';

const { width } = Dimensions.get('window');

const RECOMMENDED = [
  { id: '1', name: 'Sarah Khan', rating: 4.9, service: 'AC Specialist', dist: '1.2 km', match: 98, icon: '❄️' },
  { id: '2', name: 'Ahmed Raza', rating: 4.8, service: 'Plumbing Expert', dist: '2.4 km', match: 95, icon: '🔧' },
  { id: '3', name: 'Zara Malik', rating: 4.7, service: 'Electrical Engineer', dist: '0.8 km', match: 92, icon: '⚡' },
];

export default function HomeScreen({ navigation }: any) {
  const user = useAuthStore((s) => s.user);
  const insets = useSafeAreaInsets();
  const firstName = user?.name?.split(' ')[0] || 'there';
  const { openDrawer } = useDrawer();
  const [selectedAddress, setSelectedAddress] = useState('DHA Phase 5, Karachi');

  useEffect(() => {
    // Automatically seed Firestore with providers on first app launch
    seedProvidersIfNeeded();
  }, []);

  // Listen to customer profile for active address updates
  useEffect(() => {
    if (!user?.uid) return;
    const unsub = onSnapshot(doc(db, 'customers', user.uid), (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        if (data.selectedAddress?.address) {
          setSelectedAddress(data.selectedAddress.address);
        } else if (data.address) {
          setSelectedAddress(data.address);
        }
      }
    }, (err) => {
      console.warn("Home screen location listener failed", err);
    });
    return () => unsub();
  }, [user]);

  const getGreeting = () => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
  };

  return (
    <View style={[styles.bg, { paddingTop: insets.top }]}>
      {/* ── Top Premium Header ── */}
      <View style={styles.header}>
        <View style={styles.headerLeftContainer}>
          <TouchableOpacity style={styles.hamburgerBtn} onPress={openDrawer} activeOpacity={0.7}>
            <Text style={styles.hamburgerText}>☰</Text>
          </TouchableOpacity>
          <View style={styles.headerLeft}>
            <Text style={styles.brand}>PocketFix</Text>
            <TouchableOpacity 
              style={styles.locationPill} 
              activeOpacity={0.8}
              onPress={() => navigation.navigate('BillingAddress')}
            >
              <Text style={styles.locationDot}>📍</Text>
              <Text style={styles.locationText} numberOfLines={1}>{selectedAddress.split(',')[0]}</Text>
              <Text style={styles.locationArrow}>▼</Text>
            </TouchableOpacity>
          </View>
        </View>
        <View style={styles.headerRight}>
          <TouchableOpacity style={styles.notifBtn} activeOpacity={0.7} onPress={() => navigation.navigate('BookingsTab')}>
            <Text style={{ fontSize: 20 }}>🔔</Text>
            <View style={styles.notifDot} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.avatarBtn} activeOpacity={0.8} onPress={openDrawer}>
            <Text style={styles.avatarText}>{firstName.charAt(0).toUpperCase()}</Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        {/* ── Greeting ── */}
        <View style={styles.greetingContainer}>
          <Text style={styles.greeting}>{getGreeting()}, {firstName}</Text>
          <Text style={styles.subGreeting}>Let's orchestrate some repairs today.</Text>
        </View>

        {/* ── AI Assistant Premium Glowing Card ── */}
        <TouchableOpacity
          style={styles.heroCard}
          onPress={() => navigation.navigate('AIChat')}
          activeOpacity={0.9}
        >
          <View style={styles.heroBackground} />
          <View style={styles.heroContent}>
            <View style={styles.heroIconBox}>
              <Text style={{ fontSize: 32 }}>🤖</Text>
            </View>
            <View style={styles.heroTextBox}>
              <View style={styles.aiBadge}>
                <Text style={styles.aiBadgeText}>AI CO-PILOT</Text>
              </View>
              <Text style={styles.heroTitle}>What do you need fixed?</Text>
              <Text style={styles.heroSub}>
                Describe your issue in English, Urdu, or Roman Urdu
              </Text>
            </View>
          </View>
          <View style={styles.heroSearch}>
            <Text style={styles.heroSearchText}>🔍  "AC cool nahi kar raha aur leak ho raha hai..."</Text>
            <View style={styles.heroMic}>
              <Text style={{ fontSize: 13, color: '#FFF' }}>🎙️</Text>
            </View>
          </View>
        </TouchableOpacity>

        {/* ── Premium Categories Horizontal Scroll (Urban Company/Airbnb style) ── */}
        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>What service do you need?</Text>
            <Text style={styles.sectionSubtitle}>Seamless AI intent recognition supported</Text>
          </View>
          <TouchableOpacity activeOpacity={0.6}>
            <Text style={styles.viewAll}>View All</Text>
          </TouchableOpacity>
        </View>

        {/* 2-row horizontal catalog scroll, beautiful grid spacing */}
        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false} 
          style={styles.catScroll}
          contentContainerStyle={styles.catScrollContent}
        >
          <View style={styles.catGridColumn}>
            {SERVICE_CATALOG.slice(0, Math.ceil(SERVICE_CATALOG.length / 2)).map((cat) => (
              <TouchableOpacity
                key={cat.id}
                style={[styles.catCard, { backgroundColor: cat.color + '33', borderColor: cat.color + '88' }]}
                onPress={() => navigation.navigate('AIChat', { prefill: `I need ${cat.displayName.toLowerCase()} service` })}
                activeOpacity={0.8}
              >
                <View style={styles.catIconWrap}>
                  <Text style={styles.catIcon}>{cat.icon}</Text>
                </View>
                <Text style={styles.catLabel} numberOfLines={1}>{cat.displayName}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <View style={styles.catGridColumn}>
            {SERVICE_CATALOG.slice(Math.ceil(SERVICE_CATALOG.length / 2)).map((cat) => (
              <TouchableOpacity
                key={cat.id}
                style={[styles.catCard, { backgroundColor: cat.color + '33', borderColor: cat.color + '88' }]}
                onPress={() => navigation.navigate('AIChat', { prefill: `I need ${cat.displayName.toLowerCase()} service` })}
                activeOpacity={0.8}
              >
                <View style={styles.catIconWrap}>
                  <Text style={styles.catIcon}>{cat.icon}</Text>
                </View>
                <Text style={styles.catLabel} numberOfLines={1}>{cat.displayName}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>

        {/* ── Recommended Providers ── */}
        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>Top Match Providers</Text>
            <Text style={styles.sectionSubtitle}>Highest dispatch priority ranks near you</Text>
          </View>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.recScroll} contentContainerStyle={{ paddingBottom: Spacing.md }}>
          {RECOMMENDED.map((p) => (
            <TouchableOpacity
              key={p.id}
              style={styles.recCard}
              activeOpacity={0.9}
              onPress={() => navigation.navigate('ProviderProfile', { provider: p })}
            >
              <View style={styles.recCardHeader}>
                <View style={styles.recIconWrap}>
                  <Text style={{ fontSize: 20 }}>{p.icon}</Text>
                </View>
                <View style={styles.recBadge}>
                  <Text style={styles.recBadgeText}>⚡ {p.match}% Match</Text>
                </View>
              </View>
              <Text style={styles.recName}>{p.name}</Text>
              <Text style={styles.recService}>{p.service}</Text>
              <View style={styles.recDivider} />
              <View style={styles.recFooter}>
                <Text style={styles.recMetaText}>⭐ {p.rating}</Text>
                <Text style={styles.recMetaDot}>·</Text>
                <Text style={styles.recMetaText}>{p.dist}</Text>
              </View>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* ── Orchestrator Intelligence Tip ── */}
        <View style={styles.aiTip}>
          <View style={styles.aiTipIcon}>
            <Text style={{ fontSize: 24 }}>💡</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.aiTipTitle}>Antigravity Orchestration</Text>
            <Text style={styles.aiTipText}>
              Our AI engine continuously models 12+ dispatch parameters—including response latency, geo-proximity, task complexity, and schedules—to guarantee 99.8% resolution rates.
            </Text>
          </View>
        </View>

        <View style={{ height: 120 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  bg: { flex: 1, backgroundColor: Colors.bg },
  
  // Header Style
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: Spacing.xl, paddingVertical: Spacing.md,
    borderBottomWidth: 1, borderBottomColor: Colors.borderLight,
    backgroundColor: Colors.surface,
  },
  headerLeftContainer: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  hamburgerBtn: { padding: Spacing.xs },
  hamburgerText: { fontSize: 24, fontWeight: '700', color: Colors.text },
  headerLeft: { gap: 2 },
  brand: { fontSize: 20, fontWeight: '900', color: Colors.primary, letterSpacing: -0.5 },
  locationPill: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: Colors.borderLight, paddingHorizontal: Spacing.sm, paddingVertical: 4,
    borderRadius: Radius.full, alignSelf: 'flex-start',
  },
  locationDot: { fontSize: 10, marginRight: 3 },
  locationText: { fontSize: 11, color: Colors.textSecondary, fontWeight: '700' },
  locationArrow: { fontSize: 8, color: Colors.textMuted, marginLeft: 4 },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  notifBtn: {
    position: 'relative', width: 38, height: 38, borderRadius: 19,
    alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.borderLight,
  },
  notifDot: {
    position: 'absolute', top: 8, right: 8, width: 8, height: 8,
    borderRadius: 4, backgroundColor: Colors.error, borderWidth: 1.5, borderColor: Colors.surface,
  },
  avatarBtn: {
    width: 38, height: 38, borderRadius: 19, backgroundColor: Colors.primaryMuted,
    alignItems: 'center', justifyContent: 'center',
  },
  avatarText: { fontSize: 14, fontWeight: '900', color: Colors.primaryDark },
  
  // Content Spacing
  scroll: { paddingHorizontal: Spacing.xl },
  greetingContainer: { marginTop: Spacing.xl, marginBottom: Spacing.xl },
  greeting: { fontSize: 26, fontWeight: '800', color: Colors.text, letterSpacing: -0.5 },
  subGreeting: { fontSize: 14, color: Colors.textSecondary, marginTop: 4 },
  
  // Glowing Hero Card
  heroCard: {
    backgroundColor: Colors.primary, borderRadius: Radius.xl, padding: Spacing.xl,
    marginBottom: Spacing['2xl'], ...Shadows.glow, overflow: 'hidden',
  },
  heroBackground: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: Colors.primaryDark,
    opacity: 0.15,
  },
  heroContent: { flexDirection: 'row', alignItems: 'center', gap: Spacing.lg, marginBottom: Spacing.lg },
  heroIconBox: {
    width: 56, height: 56, borderRadius: Radius.xl, backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center', justifyContent: 'center',
  },
  heroTextBox: { flex: 1 },
  aiBadge: {
    backgroundColor: 'rgba(255,255,255,0.2)', alignSelf: 'flex-start',
    paddingHorizontal: 8, paddingVertical: 2, borderRadius: Radius.sm, marginBottom: 6,
  },
  aiBadgeText: { color: '#FFF', fontSize: 9, fontWeight: '900', letterSpacing: 1 },
  heroTitle: { fontSize: 20, fontWeight: '800', color: '#FFF', letterSpacing: -0.3 },
  heroSub: { fontSize: 13, color: '#BFDBFE', marginTop: 3, lineHeight: 18, fontWeight: '500' },
  heroSearch: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: Radius.lg, paddingHorizontal: Spacing.lg, height: 48, gap: Spacing.sm,
  },
  heroSearchText: { flex: 1, fontSize: 13, color: '#93C5FD', fontWeight: '500' },
  heroMic: {
    width: 32, height: 32, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center', justifyContent: 'center',
  },

  // Sections Header
  sectionHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end',
    marginBottom: Spacing.lg,
  },
  sectionTitle: { fontSize: 18, fontWeight: '800', color: Colors.text, letterSpacing: -0.3 },
  sectionSubtitle: { fontSize: 12, color: Colors.textMuted, marginTop: 2, fontWeight: '500' },
  viewAll: { fontSize: 13, color: Colors.primary, fontWeight: '700' },
  
  // Dynamic Catalog grid horizontal scroll
  catScroll: { marginBottom: Spacing['2xl'] },
  catScrollContent: { gap: Spacing.md },
  catGridColumn: { flexDirection: 'row', gap: Spacing.md },
  catCard: {
    width: 140, padding: Spacing.md, borderRadius: Radius.xl,
    borderWidth: 1, flexDirection: 'row', alignItems: 'center', gap: Spacing.sm,
    backgroundColor: Colors.surface,
  },
  catIconWrap: {
    width: 34, height: 34, borderRadius: Radius.md,
    alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.6)',
  },
  catIcon: { fontSize: 18 },
  catLabel: { fontSize: 12, fontWeight: '800', color: Colors.text, flex: 1 },
  
  // Recommended top matches
  recScroll: { marginBottom: Spacing['2xl'] },
  recCard: {
    backgroundColor: Colors.surface, borderRadius: Radius.xl, padding: Spacing.lg,
    marginRight: Spacing.md, width: 220, borderWidth: 1, borderColor: Colors.border,
    ...Shadows.sm,
  },
  recCardHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Spacing.md,
  },
  recIconWrap: {
    width: 44, height: 44, borderRadius: Radius.xl, backgroundColor: Colors.primaryBg,
    alignItems: 'center', justifyContent: 'center',
  },
  recBadge: {
    backgroundColor: Colors.successBg, paddingHorizontal: 8, paddingVertical: 4, borderRadius: Radius.full,
  },
  recBadgeText: { fontSize: 10, fontWeight: '800', color: Colors.success },
  recName: { fontSize: 15, fontWeight: '800', color: Colors.text },
  recService: { fontSize: 12, color: Colors.textSecondary, marginTop: 2, fontWeight: '500' },
  recDivider: { height: 1, backgroundColor: Colors.borderLight, marginVertical: Spacing.md },
  recFooter: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  recMetaText: { fontSize: 12, color: Colors.textSecondary, fontWeight: '700' },
  recMetaDot: { fontSize: 12, color: Colors.textMuted },
  
  // AI tip callout
  aiTip: {
    flexDirection: 'row', backgroundColor: Colors.primaryBg, borderRadius: Radius.xl,
    padding: Spacing.xl, alignItems: 'flex-start', gap: Spacing.md,
    borderWidth: 1.5, borderColor: Colors.primaryMuted,
  },
  aiTipIcon: {
    width: 44, height: 44, borderRadius: Radius.xl, backgroundColor: Colors.primaryMuted,
    alignItems: 'center', justifyContent: 'center',
  },
  aiTipTitle: { fontSize: 15, fontWeight: '800', color: Colors.primaryDark, marginBottom: 4 },
  aiTipText: { fontSize: 13, color: Colors.textSecondary, lineHeight: 20, fontWeight: '500' },
});
