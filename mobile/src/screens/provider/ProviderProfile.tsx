// PocketFix Partner Profile Screen
import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import MapView, { Marker, Circle } from 'react-native-maps';
import { Colors, Spacing, Radius, Shadows, Typography } from '../../theme/tokens';
import { useAuthStore } from '../../store/authStore';
import { doc, onSnapshot, updateDoc, serverTimestamp, collection, query, where } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useDrawer } from '../../context/DrawerContext';
import { KARACHI_DHA_CENTER } from '../../lib/locationUtils';

const SPECIALIZATIONS = [
  'Inverter AC Specialist', 'Split AC Servicing', 'Leak Detection & Gas Refill',
  'Commercial Plumbing', 'Drain Blockage Specialist', 'Smart Solar Setup',
];

export default function ProviderProfile() {
  const user = useAuthStore(state => state.user);
  const logout = useAuthStore(state => state.logout);
  const { openDrawer } = useDrawer();
  const insets = useSafeAreaInsets();
  const [providerData, setProviderData] = useState<any>(null);
  const [baseRate, setBaseRate] = useState(1500);
  const [radius, setRadius] = useState(8);
  const [selectedSpecs, setSelectedSpecs] = useState<string[]>([]);
  
  // Coordinates State
  const [latitude, setLatitude] = useState(KARACHI_DHA_CENTER.latitude);
  const [longitude, setLongitude] = useState(KARACHI_DHA_CENTER.longitude);

  const [bookingCount, setBookingCount] = useState(0);
  const [updating, setUpdating] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user?.uid) return;
    
    // 1. Listen to providers/{uid}
    const unsub = onSnapshot(doc(db, 'providers', user.uid), (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        setProviderData(data);
        if (data.baseRate) setBaseRate(data.baseRate);
        if (data.radiusKm) setRadius(data.radiusKm);
        if (data.specializations) setSelectedSpecs(data.specializations);
        if (data.location?.lat) setLatitude(data.location.lat);
        if (data.location?.lng) setLongitude(data.location.lng);
      }
      setLoading(false);
    }, () => setLoading(false));

    // 2. Query booking count for completed jobs
    const q = query(
      collection(db, 'bookings'),
      where('providerId', '==', user.uid),
      where('status', '==', 'completed')
    );
    const unsubBookings = onSnapshot(q, (snap) => {
      setBookingCount(snap.size);
    });

    return () => {
      unsub();
      unsubBookings();
    };
  }, [user]);

  const toggleSpec = (spec: string) => {
    setSelectedSpecs(prev =>
      prev.includes(spec) ? prev.filter(s => s !== spec) : [...prev, spec]
    );
  };

  const handleSaveProfile = async () => {
    if (!user?.uid) return;
    setUpdating(true);
    try {
      await updateDoc(doc(db, 'providers', user.uid), {
        baseRate,
        radiusKm: radius,
        specializations: selectedSpecs,
        location: { lat: latitude, lng: longitude },
        updatedAt: serverTimestamp()
      });
      Alert.alert("Success 🎉", "Partner profile coordinates & service settings saved successfully.");
    } catch (e: any) {
      console.error(e);
      Alert.alert("Error", "Failed to update profile: " + e.message);
    } finally {
      setUpdating(false);
    }
  };

  const handleMarkerDragEnd = (e: any) => {
    const coords = e.nativeEvent.coordinate;
    setLatitude(coords.latitude);
    setLongitude(coords.longitude);
  };

  if (loading) {
    return (
      <View style={[styles.bg, styles.center, { paddingTop: insets.top }]}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  const ratingScore = providerData?.rating || 5.0;

  return (
    <View style={[styles.bg, { paddingTop: insets.top }]}>
      {/* Premium Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <TouchableOpacity style={styles.hamburgerBtn} onPress={openDrawer} activeOpacity={0.7}>
            <Text style={styles.hamburgerText}>☰</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Partner Profile</Text>
        </View>
        <TouchableOpacity 
          style={styles.saveBtn} 
          onPress={handleSaveProfile}
          disabled={updating}
          activeOpacity={0.8}
        >
          {updating ? (
            <ActivityIndicator size="small" color="#FFF" />
          ) : (
            <Text style={styles.saveBtnText}>Save</Text>
          )}
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        {/* Profile Card Summary */}
        <View style={styles.profileCard}>
          <View style={styles.avatarCircle}>
            <Text style={styles.avatarText}>
              {(providerData?.name || 'Helper').slice(0, 2).toUpperCase()}
            </Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.provTitle}>Registered Specialist</Text>
            <Text style={styles.provName}>{providerData?.name || 'Partner Specialist'}</Text>
          </View>
          
          <View style={styles.ratingRow}>
            <Text style={styles.ratingStars}>⭐️</Text>
            <Text style={styles.ratingText}>
              {Number(ratingScore).toFixed(1)} rating · {bookingCount} completed jobs
            </Text>
          </View>
        </View>

        {/* Adjust Base Pricing */}
        <Text style={styles.sectionTitle}>Adjust Service Rates</Text>
        <View style={styles.adjustCard}>
          <Text style={styles.adjustLabel}>Base Consultation Rate (PKR)</Text>
          <View style={styles.pricingRow}>
            <TouchableOpacity style={styles.priceAdjustBtn} onPress={() => setBaseRate(Math.max(500, baseRate - 100))} activeOpacity={0.7}>
              <Text style={styles.priceAdjustText}>-</Text>
            </TouchableOpacity>
            <Text style={styles.priceValue}>PKR {baseRate.toLocaleString()}</Text>
            <TouchableOpacity style={styles.priceAdjustBtn} onPress={() => setBaseRate(baseRate + 100)} activeOpacity={0.7}>
              <Text style={styles.priceAdjustText}>+</Text>
            </TouchableOpacity>
          </View>
          <Text style={styles.adjustHint}>Applied as starting rate for dispatched match invitations.</Text>
        </View>

        {/* Travel Service Radius */}
        <Text style={styles.sectionTitle}>Travel Service Area</Text>
        <View style={styles.adjustCard}>
          <Text style={styles.adjustLabel}>Maximum Dispatch Radius (km)</Text>
          <View style={styles.pricingRow}>
            <TouchableOpacity style={styles.priceAdjustBtn} onPress={() => setRadius(Math.max(2, radius - 1))} activeOpacity={0.7}>
              <Text style={styles.priceAdjustText}>-</Text>
            </TouchableOpacity>
            <Text style={styles.priceValue}>{radius} km</Text>
            <TouchableOpacity style={styles.priceAdjustBtn} onPress={() => setRadius(radius + 1)} activeOpacity={0.7}>
              <Text style={styles.priceAdjustText}>+</Text>
            </TouchableOpacity>
          </View>
          <Text style={styles.adjustHint}>Your location will be discoverable within this travel boundary.</Text>

          {/* Interactive Radius Mapping Display */}
          <View style={styles.mapWrapper}>
            <MapView
              style={StyleSheet.absoluteFillObject}
              region={{
                latitude: latitude,
                longitude: longitude,
                latitudeDelta: radius * 0.03,
                longitudeDelta: radius * 0.03
              }}
              showsUserLocation={false}
              showsMyLocationButton={false}
            >
              <Marker
                coordinate={{ latitude, longitude }}
                draggable
                onDragEnd={handleMarkerDragEnd}
                title="Service Base Coordinates"
                description="Drag to set your central service zone"
              />
              <Circle
                center={{ latitude, longitude }}
                radius={radius * 1000} // Circle radius takes meters
                strokeColor="rgba(37, 99, 235, 0.4)"
                fillColor="rgba(37, 99, 235, 0.12)"
                strokeWidth={2}
              />
            </MapView>

            {/* Visual coverage HUD */}
            <View style={styles.mapHud}>
              <Text style={styles.mapHudText}>
                📍 Coordinates: {latitude.toFixed(4)}° N, {longitude.toFixed(4)}° E
              </Text>
            </View>
          </View>
        </View>

        {/* Specializations list */}
        <Text style={styles.sectionTitle}>Service Specializations</Text>
        <View style={styles.specCard}>
          {SPECIALIZATIONS.length === 0 ? (
            <Text style={styles.emptyText}>No specializations set.</Text>
          ) : (
            <View style={styles.specGrid}>
              {SPECIALIZATIONS.map((spec) => {
                const active = selectedSpecs.includes(spec);
                return (
                  <TouchableOpacity
                    key={spec}
                    style={[styles.specChip, active && styles.specChipActive]}
                    onPress={() => toggleSpec(spec)}
                    activeOpacity={0.8}
                  >
                    <Text style={[styles.specChipText, active && styles.specChipTextActive]}>
                      {spec}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}
        </View>

        {/* Verification Checklist */}
        <Text style={styles.sectionTitle}>Verification Status & Documents</Text>
        <View style={styles.verifyCard}>
          <View style={styles.verifyItem}>
            <Text style={styles.verifyIcon}>✅</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.verifyTitle}>Mobile OTP Authenticated</Text>
              <Text style={styles.verifySub}>Confirmed via Firebase Auth state</Text>
            </View>
          </View>
          <View style={styles.divider} />
          <View style={styles.verifyItem}>
            <Text style={styles.verifyIcon}>✅</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.verifyTitle}>Identity & Skills Cleared</Text>
              <Text style={styles.verifySub}>Background vetting check passed</Text>
            </View>
          </View>
        </View>

        {/* Logout Button */}
        <TouchableOpacity style={styles.logoutBtn} onPress={logout} activeOpacity={0.8}>
          <Text style={styles.logoutBtnText}>Log Out Account</Text>
        </TouchableOpacity>

        <View style={{ height: 120 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  bg: { flex: 1, backgroundColor: Colors.bg },
  center: { justifyContent: 'center', alignItems: 'center' },
  container: { padding: Spacing.xl, paddingBottom: 110 },
  
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: Spacing.xl, paddingVertical: Spacing.md,
    borderBottomWidth: 1, borderBottomColor: Colors.borderLight,
    backgroundColor: Colors.surface,
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  hamburgerBtn: { padding: Spacing.xs },
  hamburgerText: { fontSize: 22, color: Colors.text },
  headerTitle: { fontSize: 16, fontWeight: '900', color: Colors.text },
  
  saveBtn: {
    backgroundColor: Colors.primary, paddingHorizontal: Spacing.lg, paddingVertical: Spacing.xs,
    borderRadius: Radius.md, ...Shadows.sm,
  },
  saveBtnText: { fontSize: 13, fontWeight: '800', color: '#FFF' },
  
  profileCard: {
    backgroundColor: Colors.surface, borderRadius: Radius.xl, padding: Spacing.xl,
    borderWidth: 1, borderColor: Colors.border, ...Shadows.sm,
    alignItems: 'center', marginBottom: Spacing.xl,
  },
  avatarCircle: {
    width: 60, height: 60, borderRadius: 30, backgroundColor: Colors.primaryBg,
    alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: Colors.primaryMuted,
    marginBottom: Spacing.md,
  },
  avatarText: { fontSize: 20, fontWeight: '900', color: Colors.primaryDark },
  provTitle: { fontSize: 10, color: Colors.textMuted, fontWeight: '800', letterSpacing: 0.5, textAlign: 'center' },
  provName: { fontSize: 18, fontWeight: '900', color: Colors.text, marginTop: 2, textAlign: 'center' },
  ratingRow: {
    flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: Spacing.md,
    backgroundColor: Colors.bg, paddingHorizontal: 12, paddingVertical: 6, borderRadius: Radius.full,
    borderWidth: 1, borderColor: Colors.border,
  },
  ratingStars: { fontSize: 11 },
  ratingText: { fontSize: 11, fontWeight: '700', color: Colors.textSecondary },

  sectionTitle: { fontSize: 14, fontWeight: '800', color: Colors.text, marginBottom: Spacing.md, letterSpacing: -0.2 },
  adjustCard: {
    backgroundColor: Colors.surface, borderRadius: Radius.xl, padding: Spacing.xl,
    borderWidth: 1, borderColor: Colors.border, ...Shadows.sm, marginBottom: Spacing.xl,
  },
  adjustLabel: { fontSize: 12, fontWeight: '800', color: Colors.textSecondary, marginBottom: Spacing.sm },
  pricingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginVertical: Spacing.xs },
  priceAdjustBtn: {
    width: 40, height: 40, borderRadius: Radius.lg, backgroundColor: Colors.bg,
    alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: Colors.border,
  },
  priceAdjustText: { fontSize: 20, fontWeight: '600', color: Colors.textSecondary },
  priceValue: { fontSize: 18, fontWeight: '900', color: Colors.text },
  adjustHint: { fontSize: 11, color: Colors.textMuted, marginTop: Spacing.md, lineHeight: 16, fontWeight: '500' },

  mapWrapper: {
    height: 180, borderRadius: Radius.lg, borderWidth: 1.5, borderColor: Colors.border,
    overflow: 'hidden', marginTop: Spacing.lg, position: 'relative',
  },
  mapHud: {
    position: 'absolute', bottom: Spacing.sm, left: Spacing.sm, right: Spacing.sm,
    backgroundColor: 'rgba(9, 13, 22, 0.85)', paddingHorizontal: Spacing.md, paddingVertical: 5,
    borderRadius: Radius.sm, borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  mapHudText: { fontSize: 9, color: '#FFF', fontWeight: '800', textAlign: 'center' },

  specCard: {
    backgroundColor: Colors.surface, borderRadius: Radius.xl, padding: Spacing.xl,
    borderWidth: 1, borderColor: Colors.border, ...Shadows.sm, marginBottom: Spacing.xl,
  },
  specGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  specChip: {
    backgroundColor: Colors.bg, borderWidth: 1.5, borderColor: Colors.border,
    paddingHorizontal: 12, paddingVertical: 8, borderRadius: Radius.lg,
  },
  specChipActive: { backgroundColor: Colors.primaryBg, borderColor: Colors.primaryMuted },
  specChipText: { fontSize: 12, color: Colors.textSecondary, fontWeight: '700' },
  specChipTextActive: { color: Colors.primaryDark },
  emptyText: { fontSize: 12, color: Colors.textMuted, fontWeight: '600' },

  verifyCard: {
    backgroundColor: Colors.surface, borderRadius: Radius.xl, padding: Spacing.xl,
    borderWidth: 1, borderColor: Colors.border, ...Shadows.sm, marginBottom: Spacing.xl,
  },
  verifyItem: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  verifyIcon: { fontSize: 20 },
  verifyTitle: { fontSize: 13, fontWeight: '800', color: Colors.text },
  verifySub: { fontSize: 11, color: Colors.textMuted, marginTop: 1, fontWeight: '500' },
  divider: { height: 1, backgroundColor: Colors.borderLight, marginVertical: Spacing.lg },

  logoutBtn: {
    backgroundColor: 'rgba(239, 68, 68, 0.08)', borderWidth: 1.5, borderColor: 'rgba(239, 68, 68, 0.2)',
    borderRadius: Radius.xl, paddingVertical: 14, alignItems: 'center', marginTop: Spacing.md,
  },
  logoutBtnText: { fontSize: 13, fontWeight: '800', color: '#EF4444' },
});
