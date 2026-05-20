// PocketFix Premium Address Selector & GPS Pin Drop Screen
import React, { useState, useEffect } from 'react';
import { 
  View, Text, ScrollView, StyleSheet, TouchableOpacity, ActivityIndicator, Alert, Platform 
} from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import * as Location from 'expo-location';
import AppButton from '../../components/AppButton';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Spacing, Radius, Shadows, Typography } from '../../theme/tokens';
import { doc, onSnapshot, updateDoc, setDoc, arrayUnion } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { useAuthStore } from '../../store/authStore';
import { KARACHI_DHA_CENTER, reverseGeocodeKarachi } from '../../lib/locationUtils';
import { useTranslation } from 'react-i18next';

export default function BillingAddressScreen({ navigation }: any) {
  const { t, i18n } = useTranslation();
  const isUr = i18n.language === 'ur';
  const insets = useSafeAreaInsets();
  const user = useAuthStore(state => state.user);
  
  const [addresses, setAddresses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [locating, setLocating] = useState(false);
  const [hasInitialized, setHasInitialized] = useState(false);

  // Map Region State
  const [region, setRegion] = useState({
    latitude: KARACHI_DHA_CENTER.latitude,
    longitude: KARACHI_DHA_CENTER.longitude,
    latitudeDelta: 0.015,
    longitudeDelta: 0.015,
  });

  // Selected details
  const [selectedAddress, setSelectedAddress] = useState('DHA Phase 5 Commercial Area, Karachi');
  const [selectedCoords, setSelectedCoords] = useState({
    latitude: KARACHI_DHA_CENTER.latitude,
    longitude: KARACHI_DHA_CENTER.longitude,
  });

  // 1. Listen to customer document for real-time address lists
  useEffect(() => {
    if (!user?.uid) return;
    setLoading(true);
    const unsub = onSnapshot(doc(db, 'customers', user.uid), (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        if (Array.isArray(data.addresses)) {
          setAddresses(data.addresses);
        } else if (data.address) {
          setAddresses([{ 
            label: 'Primary Address', 
            address: data.address, 
            city: 'Karachi, PK',
            latitude: KARACHI_DHA_CENTER.latitude,
            longitude: KARACHI_DHA_CENTER.longitude
          }]);
        }

        // Center map and initialize picker states on first load
        if (!hasInitialized) {
          if (data.selectedAddress?.address) {
            setSelectedAddress(data.selectedAddress.address);
            if (data.selectedAddress.latitude && data.selectedAddress.longitude) {
              const coords = {
                latitude: data.selectedAddress.latitude,
                longitude: data.selectedAddress.longitude,
              };
              setSelectedCoords(coords);
              setRegion({
                ...coords,
                latitudeDelta: 0.015,
                longitudeDelta: 0.015,
              });
            }
          } else if (data.address) {
            setSelectedAddress(data.address);
          }
          setHasInitialized(true);
        }
      }
      setLoading(false);
    }, (err) => {
      console.warn("Addresses fetch failed", err);
      setLoading(false);
    });

    return () => unsub();
  }, [user, hasInitialized]);

  // Request GPS Permissions and secure current location
  const triggerGPSLocate = async () => {
    setLocating(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          t('map.permissionDeniedTitle'), 
          t('map.permissionDeniedMsg'),
          [{ text: t('common.ok') }]
        );
        setLocating(false);
        return;
      }

      const loc = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced
      });

      const newCoords = {
        latitude: loc.coords.latitude,
        longitude: loc.coords.longitude,
      };

      setSelectedCoords(newCoords);
      setRegion({
        ...newCoords,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
      });

      const addrStr = reverseGeocodeKarachi(loc.coords.latitude, loc.coords.longitude);
      setSelectedAddress(addrStr);
    } catch (e: any) {
      console.warn(e);
      Alert.alert(t('map.gpsTimeoutTitle'), t('map.gpsTimeout'));
    } finally {
      setLocating(false);
    }
  };

  // Handle Dragging/Moving the marker pin on the map
  const handleMarkerDragEnd = (e: any) => {
    const coords = e.nativeEvent.coordinate;
    setSelectedCoords(coords);
    const addrStr = reverseGeocodeKarachi(coords.latitude, coords.longitude);
    setSelectedAddress(addrStr);
  };

  // Handle region changes when user pans the map
  const handleRegionChangeComplete = (newRegion: any) => {
    // Only update region to match panned area, keeps pin at selectedCoords
  };

  // Save selected map pin location as a new address into Firestore
  const handleAddNewAddress = async () => {
    if (!user?.uid) return;
    setSaving(true);
    try {
      const labelValue = addresses.length === 0 ? 'Home' : addresses.length === 1 ? 'Office' : `Saved Area ${addresses.length + 1}`;
      const labelTranslated = addresses.length === 0 ? t('map.labelHome') : addresses.length === 1 ? t('map.labelOffice') : `Saved Area ${addresses.length + 1}`;
      const newAddr = {
        label: labelValue,
        address: selectedAddress,
        city: 'Karachi, PK',
        latitude: selectedCoords.latitude,
        longitude: selectedCoords.longitude
      };
      
      // Update both addresses list and set as current selected address using setDoc with merge
      await setDoc(doc(db, 'customers', user.uid), {
        addresses: arrayUnion(newAddr),
        selectedAddress: newAddr
      }, { merge: true });
      
      Alert.alert(t('map.locationSavedTitle'), t('map.locationSavedMsg', { label: labelTranslated }));
    } catch (e: any) {
      console.error("handleAddNewAddress failed:", e);
      Alert.alert(t('common.error'), t('errors.somethingWentWrong') + ": " + e.message);
    } finally {
      setSaving(false);
    }
  };

  // Automatically save current map location as selected address and go back
  const handleConfirmReturn = async () => {
    if (!user?.uid) {
      navigation.goBack();
      return;
    }
    setSaving(true);
    try {
      const activeAddr = {
        label: 'Active Dispatch',
        address: selectedAddress,
        city: 'Karachi, PK',
        latitude: selectedCoords.latitude,
        longitude: selectedCoords.longitude
      };
      
      // Update the active dispatch location in the user's Firestore customer document
      await setDoc(doc(db, 'customers', user.uid), {
        selectedAddress: activeAddr
      }, { merge: true });
      
      navigation.goBack();
    } catch (e: any) {
      console.error("handleConfirmReturn failed:", e);
      Alert.alert(t('common.error'), t('errors.somethingWentWrong') + ": " + e.message);
    } finally {
      setSaving(false);
    }
  };

  // Quick select an existing saved address to center/focus map
  const handleQuickSelect = async (addr: any) => {
    if (!addr.latitude || !addr.longitude) return;
    const coords = { latitude: addr.latitude, longitude: addr.longitude };
    setSelectedCoords(coords);
    setSelectedAddress(addr.address);
    setRegion({
      ...coords,
      latitudeDelta: 0.015,
      longitudeDelta: 0.015
    });

    if (user?.uid) {
      try {
        await setDoc(doc(db, 'customers', user.uid), {
          selectedAddress: addr
        }, { merge: true });
      } catch (e) {
        console.warn("Selected address updates failed", e);
      }
    }
  };

  const getLabelText = (label: string, idx: number) => {
    if (label === 'Home') return t('map.labelHome');
    if (label === 'Office') return t('map.labelOffice');
    if (label === 'Primary Address') return t('map.labelPrimary');
    return label || `${t('map.markerTitle')} ${idx + 1}`;
  };

  return (
    <View style={[styles.bg, { paddingTop: insets.top }]}>
      {/* Premium Header */}
      <View style={[styles.header, isUr && { flexDirection: 'row-reverse' }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} activeOpacity={0.7} style={styles.backBtn}>
          <Text style={styles.backArrow}>{isUr ? '→' : '←'}</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t('map.headerTitle')}</Text>
        <View style={{ width: 28 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Dynamic Interactive Google Map */}
        <View style={styles.mapContainer}>
          <MapView 
            style={StyleSheet.absoluteFillObject}
            region={region}
            onRegionChangeComplete={handleRegionChangeComplete}
            showsUserLocation
            showsMyLocationButton={false}
          >
            <Marker
              coordinate={selectedCoords}
              draggable
              onDragEnd={handleMarkerDragEnd}
              title={t('map.markerTitle')}
              description={t('map.markerDesc')}
            />
          </MapView>

          {/* Coordinate Lock Banner */}
          <View style={styles.coordBar}>
            <Text style={styles.coordText}>
              {t('map.coordinates', { lat: selectedCoords.latitude.toFixed(5), lng: selectedCoords.longitude.toFixed(5) })}
            </Text>
          </View>

          {/* Premium GPS Trigger Overlay Button */}
          <TouchableOpacity 
            style={[styles.gpsBtn, locating && styles.gpsBtnLocating]}
            onPress={triggerGPSLocate}
            disabled={locating}
            activeOpacity={0.8}
          >
            {locating ? (
              <ActivityIndicator size="small" color="#FFF" />
            ) : (
              <Text style={{ fontSize: 18 }}>🎯</Text>
            )}
          </TouchableOpacity>
        </View>

        {/* Selected Address Display Bar */}
        <View style={[styles.searchBar, isUr && { flexDirection: 'row-reverse' }]}>
          <Text style={[styles.searchIcon, isUr && { marginLeft: 10, marginRight: 0 }]}>📍</Text>
          <Text style={[styles.searchPlaceholder, isUr && { textAlign: 'right' }]} numberOfLines={1}>
            {locating ? t('map.gpsLocating') : selectedAddress}
          </Text>
        </View>

        {/* Saved Addresses List */}
        <Text style={[styles.sectionTitle, isUr && { textAlign: 'right' }]}>{t('map.savedAddresses')}</Text>
        {loading ? (
          <ActivityIndicator size="small" color={Colors.primary} style={{ marginVertical: Spacing.lg }} />
        ) : addresses.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={[styles.emptyCardText, isUr && { textAlign: 'right' }]}>{t('map.noSavedAddresses')}</Text>
          </View>
        ) : (
          addresses.map((a, idx) => (
            <TouchableOpacity 
              key={idx} 
              style={[
                styles.addressCard,
                selectedAddress === a.address && styles.selectedAddressCard,
                isUr && { flexDirection: 'row-reverse' }
              ]}
              onPress={() => handleQuickSelect(a)}
              activeOpacity={0.8}
            >
              <View style={styles.addressIcon}>
                <Text style={{ fontSize: 16 }}>🏠</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.addressLabel, isUr && { textAlign: 'right' }]}>{getLabelText(a.label, idx)}</Text>
                <Text style={[styles.addressText, isUr && { textAlign: 'right' }]} numberOfLines={1}>{a.address || a}</Text>
                <Text style={[styles.addressCity, isUr && { textAlign: 'right' }]}>{a.city || 'Karachi, PK'}</Text>
              </View>
              {selectedAddress === a.address && (
                <Text style={styles.activeCheck}>{t('map.activeBadge')}</Text>
              )}
            </TouchableOpacity>
          ))
        )}

        {/* Add new button */}
        <TouchableOpacity 
          style={[styles.addBtn, saving && { opacity: 0.7 }]}
          onPress={handleAddNewAddress}
          disabled={saving}
          activeOpacity={0.8}
        >
          {saving ? (
            <ActivityIndicator size="small" color={Colors.primary} />
          ) : (
            <Text style={styles.addBtnText}>{t('map.saveLocationBtn')}</Text>
          )}
        </TouchableOpacity>

        <AppButton
          label={t('map.confirmReturnBtn')}
          onPress={handleConfirmReturn}
          loading={saving}
          style={{ marginTop: Spacing.xl, marginBottom: Spacing['3xl'] }}
        />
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
  mapContainer: {
    height: 240, backgroundColor: Colors.surface, borderRadius: Radius.xl,
    borderWidth: 1.5, borderColor: Colors.border, overflow: 'hidden', marginBottom: Spacing.lg,
    position: 'relative', ...Shadows.sm,
  },
  coordBar: {
    position: 'absolute', top: Spacing.sm, left: Spacing.sm,
    backgroundColor: 'rgba(9, 13, 22, 0.8)', borderRadius: Radius.md, paddingHorizontal: Spacing.sm,
    paddingVertical: 5, borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  coordText: { fontSize: 9, color: '#FFF', fontWeight: '700', fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace' },
  gpsBtn: {
    position: 'absolute', bottom: Spacing.md, right: Spacing.md, width: 44, height: 44,
    borderRadius: 22, backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center',
    ...Shadows.md,
  },
  gpsBtnLocating: { backgroundColor: Colors.textSecondary },
  searchBar: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.surface,
    borderRadius: Radius.lg, paddingHorizontal: Spacing.lg, height: 48,
    borderWidth: 1.5, borderColor: Colors.border, marginBottom: Spacing.xl, ...Shadows.sm,
  },
  searchIcon: { fontSize: 16, marginRight: 10 },
  searchPlaceholder: { fontSize: 13, color: Colors.text, fontWeight: '700', flex: 1 },
  sectionTitle: { fontSize: 14, fontWeight: '800', marginBottom: Spacing.md, color: Colors.text, letterSpacing: -0.2 },
  
  addressCard: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.surface,
    borderRadius: Radius.xl, padding: Spacing.lg, marginBottom: Spacing.md, gap: Spacing.md,
    borderWidth: 1, borderColor: Colors.border, ...Shadows.sm,
  },
  selectedAddressCard: {
    borderColor: Colors.primaryMuted,
    backgroundColor: Colors.primaryBg,
  },
  addressIcon: {
    width: 40, height: 40, borderRadius: Radius.lg, backgroundColor: Colors.primaryBg,
    alignItems: 'center', justifyContent: 'center',
  },
  addressLabel: { fontSize: 14, fontWeight: '800', color: Colors.text },
  addressText: { fontSize: 12, color: Colors.textSecondary, marginTop: 1, fontWeight: '600' },
  addressCity: { fontSize: 11, color: Colors.textMuted },
  activeCheck: { fontSize: 11, fontWeight: '800', color: Colors.primary, paddingHorizontal: 8, paddingVertical: 4, backgroundColor: Colors.surface, borderRadius: Radius.sm, borderWidth: 1, borderColor: Colors.primaryMuted },

  addBtn: {
    borderWidth: 2, borderColor: Colors.primaryMuted, borderStyle: 'dashed', borderRadius: Radius.xl,
    paddingVertical: Spacing.lg, alignItems: 'center', backgroundColor: Colors.surface, marginTop: Spacing.xs,
  },
  addBtnText: { fontSize: 13, fontWeight: '800', color: Colors.primary },
  
  emptyCard: {
    backgroundColor: Colors.surface, borderRadius: Radius.xl, padding: Spacing.xl,
    borderWidth: 1, borderColor: Colors.border, marginBottom: Spacing.lg, alignItems: 'center'
  },
  emptyCardText: { fontSize: 12, color: Colors.textMuted, textAlign: 'center', fontWeight: '600', lineHeight: 18 }
});
