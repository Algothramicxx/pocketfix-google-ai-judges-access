import React, { useEffect, useState } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet, Dimensions, Platform, ActivityIndicator
} from 'react-native';
import { useAuthStore } from '../../store/authStore';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Spacing, Radius, Shadows, Typography } from '../../theme/tokens';
import { SERVICE_CATALOG } from '../../constants/services';
import { seedProvidersIfNeeded } from '../../lib/seeder';
import { useDrawer } from '../../context/DrawerContext';
import { doc, onSnapshot, collection, getDocs, limit, query, where } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { KARACHI_DHA_CENTER, getHaversineDistance } from '../../lib/locationUtils';
import { useTranslation } from 'react-i18next';

export default function HomeScreen({ navigation }: any) {
  const { t, i18n } = useTranslation();
  const isUrdu = i18n.language === 'ur';
  const textAlignment = isUrdu ? 'right' : 'left';

  const user = useAuthStore((s) => s.user);
  const insets = useSafeAreaInsets();
  const firstName = user?.name?.split(' ')[0] || t('home.guest');
  const { openDrawer } = useDrawer();
  const [selectedAddress, setSelectedAddress] = useState('DHA Phase 5, Karachi');
  const [customerCoords, setCustomerCoords] = useState({
    latitude: KARACHI_DHA_CENTER.latitude,
    longitude: KARACHI_DHA_CENTER.longitude,
  });

  const [recommended, setRecommended] = useState<any[]>([]);
  const [loadingRecommended, setLoadingRecommended] = useState(true);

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

        if (data.selectedAddress?.latitude && data.selectedAddress?.longitude) {
          setCustomerCoords({
            latitude: data.selectedAddress.latitude,
            longitude: data.selectedAddress.longitude,
          });
        } else if (data.addresses && data.addresses[0]?.latitude) {
          setCustomerCoords({
            latitude: data.addresses[0].latitude,
            longitude: data.addresses[0].longitude,
          });
        }
      }
    }, (err) => {
      console.warn("Home screen location listener failed", err);
    });
    return () => unsub();
  }, [user]);

  // Fetch recommended providers from Firestore
  useEffect(() => {
    const fetchRecommended = async () => {
      try {
        const q = query(
          collection(db, 'providers'),
          where('isOnline', '==', true),
          limit(5)
        );
        const querySnapshot = await getDocs(q);
        const list: any[] = [];
        querySnapshot.forEach((docSnap) => {
          const data = docSnap.data();
          
          const firstSkillId = data.skills?.[0] || 'ac_repair';
          const matchedService = SERVICE_CATALOG.find((s) => s.id === firstSkillId);
          const serviceName = matchedService?.displayName || t('home.specialist', 'Specialist');
          const icon = matchedService?.icon || '🛠️';

          const ratingVal = data.rating || 4.8;
          const matchPercent = Math.round(90 + (ratingVal - 4) * 10);

          list.push({
            id: docSnap.id,
            name: data.name,
            rating: ratingVal,
            reviewsCount: data.reviewsCount || 120,
            skills: data.skills || [serviceName],
            service: serviceName,
            price: `PKR ${data.baseRate || 1500}`,
            serviceRadius: data.serviceRadius || 10,
            icon: icon,
            match: Math.min(99, matchPercent),
            matchScore: Math.min(99, matchPercent),
            location: data.location,
            isOnline: data.isOnline,
            experience: data.experience || 5,
          });
        });
        setRecommended(list);
      } catch (err) {
        console.warn("Failed to fetch recommended providers:", err);
      } finally {
        setLoadingRecommended(false);
      }
    };

    fetchRecommended();
  }, [user]);

  const getGreeting = () => {
    const h = new Date().getHours();
    if (h < 12) return t('home.goodMorning', 'Good morning');
    if (h < 17) return t('home.goodAfternoon', 'Good afternoon');
    return t('home.goodEvening', 'Good evening');
  };

  return (
    <View style={[styles.bg, { paddingTop: insets.top }]}>
      {/* ── Top Premium Header ── */}
      <View style={[styles.header, isUrdu && { flexDirection: 'row-reverse' }]}>
        <View style={[styles.headerLeftContainer, isUrdu && { flexDirection: 'row-reverse' }]}>
          <TouchableOpacity style={styles.hamburgerBtn} onPress={openDrawer} activeOpacity={0.7}>
            <Text style={styles.hamburgerText}>☰</Text>
          </TouchableOpacity>
          <View style={[styles.headerLeft, isUrdu && { alignItems: 'flex-end' }]}>
            <Text style={styles.brand}>PocketFix</Text>
            <TouchableOpacity 
              style={[styles.locationPill, isUrdu && { flexDirection: 'row-reverse' }]} 
              activeOpacity={0.8}
              onPress={() => navigation.navigate('BillingAddress')}
            >
              <Text style={styles.locationDot}>📍</Text>
              <Text style={styles.locationText} numberOfLines={1}>{selectedAddress.split(',')[0]}</Text>
              <Text style={styles.locationArrow}>▼</Text>
            </TouchableOpacity>
          </View>
        </View>
        <View style={[styles.headerRight, isUrdu && { flexDirection: 'row-reverse' }]}>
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
          <Text style={[styles.greeting, { textAlign: textAlignment }]}>{getGreeting()}, {firstName}</Text>
          <Text style={[styles.subGreeting, { textAlign: textAlignment }]}>{t('home.howCanHelp')}</Text>
        </View>

        {/* ── AI Assistant Premium Glowing Card ── */}
        <TouchableOpacity
          style={styles.heroCard}
          onPress={() => navigation.navigate('AIChat')}
          activeOpacity={0.9}
        >
          <View style={styles.heroBackground} />
          <View style={[styles.heroContent, isUrdu && { flexDirection: 'row-reverse' }]}>
            <View style={styles.heroIconBox}>
              <Text style={{ fontSize: 32 }}>🤖</Text>
            </View>
            <View style={[styles.heroTextBox, isUrdu && { alignItems: 'flex-end' }]}>
              <View style={[styles.aiBadge, isUrdu && { alignSelf: 'flex-end' }]}>
                <Text style={styles.aiBadgeText}>{t('home.aiCoPilot', 'AI CO-PILOT')}</Text>
              </View>
              <Text style={[styles.heroTitle, isUrdu && { textAlign: 'right' }]}>{t('home.howCanHelp')}</Text>
              <Text style={[styles.heroSub, isUrdu && { textAlign: 'right' }]}>
                {t('chat.inputPlaceholder')}
              </Text>
            </View>
          </View>
          <View style={[styles.heroSearch, isUrdu && { flexDirection: 'row-reverse' }]}>
            <Text style={[styles.heroSearchText, isUrdu && { textAlign: 'right' }]} numberOfLines={1}>🔍  {t('home.searchPlaceholder')}</Text>
            <View style={styles.heroMic}>
              <Text style={{ fontSize: 13, color: '#FFF' }}>🎙️</Text>
            </View>
          </View>
        </TouchableOpacity>

        {/* ── Premium Categories Horizontal Scroll ── */}
        <View style={styles.sectionHeader}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.sectionTitle, { textAlign: textAlignment }]}>{t('home.popularServices')}</Text>
            <Text style={[styles.sectionSubtitle, { textAlign: textAlignment }]}>{t('chat.encryptionNotice')}</Text>
          </View>
        </View>

        {/* 2-row horizontal catalog scroll, beautiful grid spacing */}
        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false} 
          style={styles.catScroll}
          contentContainerStyle={styles.catScrollContent}
        >
          <View style={styles.catGridColumn}>
            {SERVICE_CATALOG.slice(0, Math.ceil(SERVICE_CATALOG.length / 2)).map((cat) => {
              const translatedLabel = 
                cat.id === 'ac_repair' ? t('home.serviceList.ac_repair') :
                cat.id === 'plumbing' ? t('home.serviceList.plumbing') :
                cat.id === 'electrical' ? t('home.serviceList.electrical_wiring') :
                cat.id === 'cleaning' ? t('home.serviceList.home_cleaning') :
                cat.displayName;
              const prefillPrompt = cat.id === 'ac_repair' ? t('chat.quickPrompts.acNotCooling') :
                cat.id === 'plumbing' ? t('chat.quickPrompts.tapLeaking') :
                cat.id === 'electrical' ? t('chat.quickPrompts.shortCircuit') :
                t('home.serviceList.' + (cat.id === 'cleaning' ? 'home_cleaning' : cat.id));
              return (
                <TouchableOpacity
                  key={cat.id}
                  style={[styles.catCard, { backgroundColor: cat.color + '33', borderColor: cat.color + '88' }, isUrdu && { flexDirection: 'row-reverse' }]}
                  onPress={() => navigation.navigate('AIChat', { prefill: prefillPrompt })}
                  activeOpacity={0.8}
                >
                  <View style={styles.catIconWrap}>
                    <Text style={styles.catIcon}>{cat.icon}</Text>
                  </View>
                  <Text style={[styles.catLabel, isUrdu && { textAlign: 'right' }]} numberOfLines={1}>{translatedLabel}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
          <View style={styles.catGridColumn}>
            {SERVICE_CATALOG.slice(Math.ceil(SERVICE_CATALOG.length / 2)).map((cat) => {
              const translatedLabel = 
                cat.id === 'ac_repair' ? t('home.serviceList.ac_repair') :
                cat.id === 'plumbing' ? t('home.serviceList.plumbing') :
                cat.id === 'electrical' ? t('home.serviceList.electrical_wiring') :
                cat.id === 'cleaning' ? t('home.serviceList.home_cleaning') :
                cat.displayName;
              const prefillPrompt = cat.id === 'ac_repair' ? t('chat.quickPrompts.acNotCooling') :
                cat.id === 'plumbing' ? t('chat.quickPrompts.tapLeaking') :
                cat.id === 'electrical' ? t('chat.quickPrompts.shortCircuit') :
                t('home.serviceList.' + (cat.id === 'cleaning' ? 'home_cleaning' : cat.id));
              return (
                <TouchableOpacity
                  key={cat.id}
                  style={[styles.catCard, { backgroundColor: cat.color + '33', borderColor: cat.color + '88' }, isUrdu && { flexDirection: 'row-reverse' }]}
                  onPress={() => navigation.navigate('AIChat', { prefill: prefillPrompt })}
                  activeOpacity={0.8}
                >
                  <View style={styles.catIconWrap}>
                    <Text style={styles.catIcon}>{cat.icon}</Text>
                  </View>
                  <Text style={[styles.catLabel, isUrdu && { textAlign: 'right' }]} numberOfLines={1}>{translatedLabel}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </ScrollView>

        {/* ── Recommended Providers ── */}
        <View style={styles.sectionHeader}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.sectionTitle, { textAlign: textAlignment }]}>{t('home.recommendedSpecialists')}</Text>
            <Text style={[styles.sectionSubtitle, { textAlign: textAlignment }]}>{t('tracking.findingSpecialist')}</Text>
          </View>
        </View>

        {loadingRecommended ? (
          <ActivityIndicator size="small" color={Colors.primary} style={{ marginVertical: Spacing.md }} />
        ) : (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.recScroll} contentContainerStyle={{ paddingBottom: Spacing.md }}>
            {recommended.map((p) => {
              const distanceKm = p.location?.lat && p.location?.lng
                ? getHaversineDistance(
                    customerCoords.latitude,
                    customerCoords.longitude,
                    p.location.lat,
                    p.location.lng
                  ).toFixed(1) + ' km'
                : '1.2 km';

              const translatedService = 
                p.skills?.includes('ac_repair') || p.service === 'AC Repair' ? t('home.serviceList.ac_repair') :
                p.skills?.includes('plumbing') || p.service === 'Plumber' ? t('home.serviceList.plumbing') :
                p.skills?.includes('electrical') || p.service === 'Electrician' ? t('home.serviceList.electrical_wiring') :
                p.skills?.includes('cleaning') || p.service === 'Cleaning' ? t('home.serviceList.home_cleaning') :
                p.service;

              return (
                <TouchableOpacity
                  key={p.id}
                  style={styles.recCard}
                  activeOpacity={0.9}
                  onPress={() => navigation.navigate('ProviderProfile', { provider: p })}
                >
                  <View style={[styles.recCardHeader, isUrdu && { flexDirection: 'row-reverse' }]}>
                    <View style={styles.recIconWrap}>
                      <Text style={{ fontSize: 20 }}>{p.icon}</Text>
                    </View>
                    <View style={styles.recBadge}>
                      <Text style={styles.recBadgeText}>⚡ {p.match}% {t('home.matchScore')}</Text>
                    </View>
                  </View>
                  <Text style={[styles.recName, isUrdu && { textAlign: 'right' }]}>{p.name}</Text>
                  <Text style={[styles.recService, isUrdu && { textAlign: 'right' }]}>{translatedService}</Text>
                  <View style={styles.recDivider} />
                  <View style={[styles.recFooter, isUrdu && { flexDirection: 'row-reverse' }]}>
                    <Text style={styles.recMetaText}>⭐ {p.rating}</Text>
                    <Text style={styles.recMetaDot}>·</Text>
                    <Text style={styles.recMetaText}>{distanceKm}</Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        )}

        {/* ── Orchestrator Intelligence Tip ── */}
        <View style={[styles.aiTip, isUrdu && { flexDirection: 'row-reverse' }]}>
          <View style={styles.aiTipIcon}>
            <Text style={{ fontSize: 24 }}>💡</Text>
          </View>
          <View style={{ flex: 1, alignItems: isUrdu ? 'flex-end' : 'flex-start' }}>
            <Text style={[styles.aiTipTitle, { textAlign: textAlignment }]}>{t('chat.title')}</Text>
            <Text style={[styles.aiTipText, { textAlign: textAlignment }]}>
              {t('home.aiTipText')}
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
