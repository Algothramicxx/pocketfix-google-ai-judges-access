// PocketFix Partner Dispatch Radius Control Screen
import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import MapView, { Marker, Circle } from 'react-native-maps';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Spacing, Radius, Shadows, Typography } from '../../theme/tokens';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { useAuthStore } from '../../store/authStore';
import { KARACHI_DHA_CENTER } from '../../lib/locationUtils';
import { useTranslation } from 'react-i18next';

const RADII = [2, 5, 8, 12, 15];

export default function ServiceRadiusScreen({ navigation }: any) {
  const insets = useSafeAreaInsets();
  const user = useAuthStore(state => state.user);
  const { t, i18n } = useTranslation();
  const isUrdu = i18n.language === 'ur';

  const [radius, setRadius] = useState<number>(5);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Provider Location Coordinates State
  const [latitude, setLatitude] = useState(KARACHI_DHA_CENTER.latitude);
  const [longitude, setLongitude] = useState(KARACHI_DHA_CENTER.longitude);

  useEffect(() => {
    if (!user?.uid) return;
    const fetchProfile = async () => {
      try {
        const snap = await getDoc(doc(db, 'providers', user.uid));
        if (snap.exists()) {
          const data = snap.data();
          if (data.serviceRadius) setRadius(Number(data.serviceRadius));
          if (data.radiusKm) setRadius(Number(data.radiusKm));
          if (data.location?.lat) setLatitude(data.location.lat);
          if (data.location?.lng) setLongitude(data.location.lng);
        }
      } catch (e) {
        console.warn("fetchProfile radius loading failed:", e);
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, [user]);

  const handleSave = async () => {
    if (!user?.uid) return;
    setSaving(true);
    try {
      await updateDoc(doc(db, 'providers', user.uid), {
        serviceRadius: radius,
        radiusKm: radius
      });
      Alert.alert(
        t('map.radiusSavedTitle') || "Success 🎉",
        t('map.radiusSaved') || `Service dispatch radius set to ${radius} KM.`
      );
      navigation.goBack();
    } catch (e: any) {
      Alert.alert(t('common.error') || "Error", (t('provider.profile.saveErrorMsg') || "Failed to save details: ") + e.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <View style={[styles.bg, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  return (
    <View style={[styles.bg, { paddingTop: insets.top }]}>
      <View style={[styles.header, isUrdu && { flexDirection: 'row-reverse' }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Text style={styles.backArrow}>{isUrdu ? '→' : '←'}</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t('serviceRadius.headerTitle')}</Text>
        <View style={{ width: 28 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Radius visualizer card */}
        <View style={[styles.visualCard, isUrdu && { borderLeftWidth: 0, borderRightWidth: 4, borderRightColor: Colors.primary }]}>
          <Text style={[styles.visualTitle, isUrdu && { textAlign: 'right' }]}>{t('serviceRadius.activeCoverage')}</Text>
          <Text style={styles.visualNumber}>{radius} {t('tracking.km')}</Text>
          <Text style={[styles.visualSub, isUrdu && { textAlign: 'center' }]}>{t('serviceRadius.coverageDetail', { radius })}</Text>
        </View>

        {/* Dynamic Boundary Visualizer Map */}
        <Text style={[styles.sectionTitle, isUrdu && { textAlign: 'right' }]}>{t('serviceRadius.boundaryPreview')}</Text>
        <View style={styles.mapContainer}>
          <MapView
            style={StyleSheet.absoluteFillObject}
            region={{
              latitude: latitude,
              longitude: longitude,
              latitudeDelta: radius * 0.035,
              longitudeDelta: radius * 0.035
            }}
            showsUserLocation={false}
            showsMyLocationButton={false}
          >
            <Marker
              coordinate={{ latitude, longitude }}
              title={t('serviceRadius.markerTitle') || "Central Base Location"}
              description={t('serviceRadius.markerDesc') || "Your registered central dispatch address"}
            />
            <Circle
              center={{ latitude, longitude }}
              radius={radius * 1000} // meters
              strokeColor="rgba(37, 99, 235, 0.4)"
              fillColor="rgba(37, 99, 235, 0.12)"
              strokeWidth={2}
            />
          </MapView>
        </View>

        {/* Radius Choice list */}
        <Text style={[styles.sectionTitle, isUrdu && { textAlign: 'right' }]}>{t('serviceRadius.adjustBoundary')}</Text>
        {RADII.map((rad) => {
          const isSelected = radius === rad;
          return (
            <TouchableOpacity 
              key={rad} 
              style={[styles.radCard, isSelected && styles.radCardActive, isUrdu && { flexDirection: 'row-reverse' }]}
              onPress={() => setRadius(rad)}
              activeOpacity={0.8}
            >
              <View style={[styles.radDot, isSelected && styles.radDotActive]} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.radLabel, isSelected && styles.textActive, isUrdu && { textAlign: 'right' }]}>
                  {t('serviceRadius.kmRadius', { rad })}
                </Text>
                <Text style={[styles.radSub, isUrdu && { textAlign: 'right' }]}>
                  {rad <= 5 ? t('serviceRadius.batterySave') : t('serviceRadius.broadCoverage')}
                </Text>
              </View>
            </TouchableOpacity>
          );
        })}

        <TouchableOpacity style={styles.saveBtn} onPress={handleSave} disabled={saving} activeOpacity={0.8}>
          {saving ? (
            <ActivityIndicator size="small" color="#FFF" />
          ) : (
            <Text style={styles.saveText}>{t('serviceRadius.saveSettings')}</Text>
          )}
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  bg: { flex: 1, backgroundColor: Colors.bg },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: Spacing.xl, paddingVertical: Spacing.md,
    borderBottomWidth: 1, borderBottomColor: Colors.borderLight,
    backgroundColor: Colors.surface,
  },
  backBtn: { padding: Spacing.xs },
  backArrow: { fontSize: 22, fontWeight: '700', color: Colors.text },
  headerTitle: { fontSize: 16, fontWeight: '900', color: Colors.text },
  scroll: { padding: Spacing.xl },
  visualCard: {
    backgroundColor: Colors.primaryBg, borderLeftWidth: 4, borderLeftColor: Colors.primary,
    borderRadius: Radius.xl, padding: Spacing.xl, marginBottom: Spacing.xl,
    borderWidth: 1, borderColor: Colors.primaryMuted, alignItems: 'center', ...Shadows.sm,
  },
  visualTitle: { fontSize: 13, fontWeight: '800', color: Colors.primaryDark, marginBottom: 8 },
  visualNumber: { fontSize: 44, fontWeight: '900', color: Colors.primary, marginBottom: 4 },
  visualSub: { fontSize: 11, color: Colors.textSecondary, textAlign: 'center', lineHeight: 17, fontWeight: '600' },
  sectionTitle: { fontSize: 14, fontWeight: '800', color: Colors.text, marginBottom: Spacing.md, letterSpacing: -0.2 },
  
  mapContainer: {
    height: 180, borderRadius: Radius.lg, borderWidth: 1.5, borderColor: Colors.border,
    overflow: 'hidden', marginBottom: Spacing.xl, ...Shadows.sm,
  },

  radCard: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.surface,
    borderWidth: 1.5, borderColor: Colors.border, borderRadius: Radius.lg,
    padding: Spacing.lg, marginBottom: Spacing.md, gap: Spacing.md, ...Shadows.sm,
  },
  radCardActive: { borderColor: Colors.primary, backgroundColor: Colors.primaryBg },
  radDot: { width: 16, height: 16, borderRadius: 8, borderWidth: 2, borderColor: Colors.border },
  radDotActive: { borderColor: Colors.primary, backgroundColor: Colors.primary },
  radLabel: { fontSize: 13, fontWeight: '800', color: Colors.text },
  textActive: { color: Colors.primaryDark },
  radSub: { fontSize: 10, color: Colors.textMuted, marginTop: 4, fontWeight: '500' },
  saveBtn: {
    backgroundColor: Colors.primary, borderRadius: Radius.lg, height: 48,
    alignItems: 'center', justifyContent: 'center', marginTop: Spacing.xl, ...Shadows.glow,
  },
  saveText: { fontSize: 13, fontWeight: '800', color: '#FFF' },
});
