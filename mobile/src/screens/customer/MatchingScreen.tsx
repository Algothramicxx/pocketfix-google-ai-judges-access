import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, ActivityIndicator, StyleSheet, TouchableOpacity, Animated } from 'react-native';
import { httpsCallable } from 'firebase/functions';
import { collection, addDoc, getDoc, doc, serverTimestamp } from 'firebase/firestore';
import { functions, db } from '../../lib/firebase';
import { useAuthStore } from '../../store/authStore';
import ProviderCard from '../../components/ProviderCard';
import AppButton from '../../components/AppButton';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Spacing, Radius, Shadows, Typography } from '../../theme/tokens';
import { KARACHI_DHA_CENTER, interpolateRoute } from '../../lib/locationUtils';
import { useTranslation } from 'react-i18next';

export default function MatchingScreen({ route, navigation }: any) {
  const { t, i18n } = useTranslation();
  const [loading, setLoading] = useState(true);
  const [providers, setProviders] = useState<any[]>([]);
  const [radiusKm, setRadiusKm] = useState(5);
  const user = useAuthStore((s) => s.user);
  const intent = route.params?.intent || { service: 'ac_repair', urgency: false, description: '' };
  const insets = useSafeAreaInsets();
  const pulseAnim = useState(new Animated.Value(0.3))[0];

  // Store resolved customer coordinates
  const [customerCoords, setCustomerCoords] = useState({
    latitude: KARACHI_DHA_CENTER.latitude,
    longitude: KARACHI_DHA_CENTER.longitude,
  });

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1, duration: 1000, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 0.3, duration: 1000, useNativeDriver: true }),
      ])
    ).start();
  }, []);

  const fetchMatches = async (radius: number) => {
    setLoading(true);
    try {
      let lat = KARACHI_DHA_CENTER.latitude;
      let lng = KARACHI_DHA_CENTER.longitude;

      let locStr = '';
      if (typeof intent.location === 'object' && intent.location) {
        locStr = String(intent.location.label || intent.location.address || '');
        if (intent.location.lat && intent.location.lng) {
          lat = intent.location.lat;
          lng = intent.location.lng;
          setCustomerCoords({ latitude: lat, longitude: lng });
        }
      } else {
        locStr = String(intent.location || '');
      }
      const locLower = locStr.toLowerCase();
      if (locLower.includes('g-13') || locLower.includes('g13')) {
        lat = 33.628;
        lng = 72.982;
        setCustomerCoords({ latitude: lat, longitude: lng });
      } else if (locLower.includes('e-11') || locLower.includes('e11')) {
        lat = 33.682;
        lng = 72.988;
        setCustomerCoords({ latitude: lat, longitude: lng });
      } else if (locLower.includes('f-11') || locLower.includes('f11')) {
        lat = 33.684;
        lng = 72.992;
        setCustomerCoords({ latitude: lat, longitude: lng });
      } else if (locLower.includes('islamabad')) {
        lat = 33.684;
        lng = 73.048;
        setCustomerCoords({ latitude: lat, longitude: lng });
      } else if (user?.uid) {
        // Fetch customer's real coordinates from their active Firestore profile
        const custSnap = await getDoc(doc(db, 'customers', user.uid));
        if (custSnap.exists()) {
          const cData = custSnap.data();
          if (cData.selectedAddress?.latitude && cData.selectedAddress?.longitude) {
            lat = cData.selectedAddress.latitude;
            lng = cData.selectedAddress.longitude;
            setCustomerCoords({ latitude: lat, longitude: lng });
          } else if (cData.addresses && cData.addresses[0]?.latitude) {
            lat = cData.addresses[0].latitude;
            lng = cData.addresses[0].longitude;
            setCustomerCoords({ latitude: lat, longitude: lng });
          }
        }
      }

      // 2. Invoke matchProviders using real dynamic coordinates
      const matchFn = httpsCallable(functions, 'matchProviders');
      const res = (await matchFn({ intent, lat, lng, radiusKm: radius })) as any;
      setProviders(res.data.matches || []);
    } catch (err) {
      console.error("fetchMatches coordinate resolver failed:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMatches(radiusKm);
  }, []);

  const handleExpandRadius = () => {
    const newRadius = radiusKm + 10;
    setRadiusKm(newRadius);
    fetchMatches(newRadius);
  };

  const handleBook = async (provider: any) => {
    try {
      let provCoords = { latitude: KARACHI_DHA_CENTER.latitude + 0.008, longitude: KARACHI_DHA_CENTER.longitude + 0.008 };
      
      // 1. Retrieve provider's exact coordinates from their Firestore profile
      const provSnap = await getDoc(doc(db, 'providers', provider.id));
      if (provSnap.exists()) {
        const pData = provSnap.data();
        if (pData.location?.lat && pData.location?.lng) {
          provCoords = {
            latitude: pData.location.lat,
            longitude: pData.location.lng
          };
        }
      }

      // 2. Interpolate a beautiful multi-point route path for smooth map rendering
      const routePoints = interpolateRoute(provCoords, customerCoords, 10);
      const parsedDistance = parseFloat(provider.distance) || 2.5;

      // 3. Save the comprehensive location and route schema in the booking document
      const docRef = await addDoc(collection(db, 'bookings'), {
        status: 'requested',
        customerId: user?.uid,
        providerId: provider.id,
        providerName: provider.name || 'Specialist Partner',
        serviceType: intent.service,
        parsedIntent: intent,
        priceEstimate: provider.price,
        
        // Advanced real location & route schemas
        customerLocation: {
          lat: customerCoords.latitude,
          lng: customerCoords.longitude
        },
        providerLocation: {
          lat: provCoords.latitude,
          lng: provCoords.longitude
        },
        routeInfo: routePoints.map(p => ({ lat: p.latitude, lng: p.longitude })),
        eta: Math.round(parsedDistance * 5) || 12, // Dynamic ETA calculation (5 mins per km)
        distance: parsedDistance,
        currentStepIndex: 0, // Used for real-time Firestore simulation progress

        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      navigation.navigate('Tracking', { bookingId: docRef.id });
    } catch (e) {
      console.error("Booking dispatch failed:", e);
    }
  };

  const isUrdu = i18n.language === 'ur';
  const textAlignment = isUrdu ? 'right' : 'left';

  if (loading) {
    return (
      <View style={[styles.bg, { paddingTop: insets.top }]}>
        <View style={styles.loadingContainer}>
          <View style={styles.matchIcon}>
            <Animated.Text style={{ fontSize: 48, opacity: pulseAnim }}>🔍</Animated.Text>
          </View>
          <Text style={[styles.loadingTitle, { textAlign: 'center' }]}>
            {t('matching.findingMatch')}
          </Text>
          <Text style={[styles.loadingSub, { textAlign: 'center' }]}>
            {t('matching.analyzingHistory', { service: t('home.serviceList.' + intent.service.toLowerCase().replace(' ', '_'), intent.service) })}
          </Text>
          <ActivityIndicator size="large" color={Colors.primary} style={{ marginTop: Spacing['2xl'] }} />
        </View>
      </View>
    );
  }

  if (providers.length === 0) {
    return (
      <View style={[styles.bg, styles.emptyContainer, { paddingTop: insets.top }]}>
        <Text style={{ fontSize: 56, marginBottom: Spacing.lg }}>😕</Text>
        <Text style={[styles.emptyTitle, { textAlign: 'center' }]}>
          {t('matching.noProviders')}
        </Text>
        <Text style={[styles.emptySub, { textAlign: 'center' }]}>
          {t('matching.supportButUnavailable')}
        </Text>
        <AppButton
          label={t('matching.expandSearch')}
          onPress={handleExpandRadius}
          style={{ width: 240, marginTop: Spacing.xl }}
        />
        <TouchableOpacity onPress={() => navigation.goBack()} style={{ marginTop: Spacing.lg }}>
          <Text style={{ color: Colors.textMuted, fontWeight: '600' }}>{isUrdu ? '→' : '←'} {t('common.back')}</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const topProvider = providers[0];
  const others = providers.slice(1);

  return (
    <View style={[styles.bg, { paddingTop: insets.top }]}>
      <View style={[styles.header, isUrdu && { flexDirection: 'row-reverse' }]}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backArrow}>{isUrdu ? '→' : '←'}</Text>
        </TouchableOpacity>
        <Text style={styles.headerBrand}>✦ PocketFix</Text>
        <View style={{ width: 28 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Hero */}
        <View style={styles.matchIcon}>
          <Text style={{ fontSize: 48 }}>🎯</Text>
        </View>
        <Text style={[styles.loadingTitle, { textAlign: 'center' }]}>
          {t('matching.results')}
        </Text>
        <Text style={[styles.loadingSub, { textAlign: 'center' }]}>
          {t('matching.bestMatchesFound', { service: t('home.serviceList.' + intent.service.toLowerCase().replace(' ', '_'), intent.service) })}
        </Text>

        {/* Top Pick */}
        <Text style={[styles.sectionLabel, { textAlign: textAlignment }]}>
          {t('matching.topRecommendation')}
        </Text>
        <ProviderCard
          name={topProvider.name}
          rating={topProvider.rating || 4.9}
          distance={topProvider.distance ? `${parseFloat(topProvider.distance).toFixed(1)} ${t('tracking.km')}` : `1.2 ${t('tracking.km')}`}
          matchPercent={topProvider.score || topProvider.matchScore || 98}
          price={topProvider.price}
          reason={topProvider.reason || t('matching.topPickReason')}
          isTopPick
          scoringBreakdown={topProvider.scoringBreakdown}
          pricingBreakdown={topProvider.pricingBreakdown}
          whyText={topProvider.whyText}
          onBook={() => handleBook(topProvider)}
          onViewProfile={() => navigation.navigate('ProviderProfile', { provider: topProvider })}
        />

        {/* Others */}
        {others.length > 0 && (
          <>
            <Text style={[styles.sectionLabel, { textAlign: textAlignment }]}>
              {t('matching.otherMatches')}
            </Text>
            {others.map((p: any) => (
              <ProviderCard
                key={p.id}
                name={p.name}
                rating={p.rating || 4.7}
                distance={p.distance ? `${parseFloat(p.distance).toFixed(1)} ${t('tracking.km')}` : `2.5 ${t('tracking.km')}`}
                matchPercent={p.score || p.matchScore || 88}
                price={p.price}
                specialization={p.skills?.join(', ')}
                scoringBreakdown={p.scoringBreakdown}
                pricingBreakdown={p.pricingBreakdown}
                whyText={p.whyText}
                onBook={() => handleBook(p)}
                onViewProfile={() => navigation.navigate('ProviderProfile', { provider: p })}
              />
            ))}
          </>
        )}

        <View style={{ height: Spacing['3xl'] }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  bg: { flex: 1, backgroundColor: Colors.bg },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: Spacing.xl, paddingVertical: Spacing.md,
  },
  backArrow: { fontSize: 22, fontWeight: '700', color: Colors.primary },
  headerBrand: { fontSize: 20, fontWeight: '800', color: Colors.primary },
  scroll: { paddingHorizontal: Spacing.xl, alignItems: 'center' },
  loadingContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing['3xl'] },
  matchIcon: { marginBottom: Spacing.xl, marginTop: Spacing.lg },
  loadingTitle: { ...Typography.h2, textAlign: 'center', marginBottom: Spacing.sm },
  loadingSub: { ...Typography.bodySm, textAlign: 'center', marginBottom: Spacing.lg },
  sectionLabel: {
    ...Typography.h3, alignSelf: 'flex-start',
    marginBottom: Spacing.md, marginTop: Spacing.sm, width: '100%',
  },
  emptyContainer: { alignItems: 'center', justifyContent: 'center', padding: Spacing['3xl'] },
  emptyTitle: { ...Typography.h2, marginBottom: Spacing.sm, textAlign: 'center' },
  emptySub: { ...Typography.bodySm, textAlign: 'center' },
});
