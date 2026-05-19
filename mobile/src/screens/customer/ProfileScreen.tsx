import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useAuthStore } from '../../store/authStore';
import AppButton from '../../components/AppButton';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Spacing, Radius, Shadows, Typography } from '../../theme/tokens';
import { doc, onSnapshot, collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { useDrawer } from '../../context/DrawerContext';

const MENU = [
  { icon: '📍', label: 'Saved Addresses', screen: 'BillingAddress' },
  { icon: '💳', label: 'Payment Methods' },
  { icon: '🔔', label: 'Notifications' },
  { icon: '🌐', label: 'Language', sub: 'English / Urdu' },
  { icon: '🛡️', label: 'Privacy & Security' },
  { icon: '❓', label: 'Help & Support', screen: 'Dispute' },
];

export default function ProfileScreen({ navigation }: any) {
  const { user, logout } = useAuthStore();
  const insets = useSafeAreaInsets();
  const { openDrawer } = useDrawer();

  const [customerDoc, setCustomerDoc] = useState<any>(null);
  const [userDoc, setUserDoc] = useState<any>(null);
  const [bookingCount, setBookingCount] = useState(0);
  const [addressCount, setAddressCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user?.uid) return;

    // 1. Listen to customers/{uid}
    const unsubCust = onSnapshot(doc(db, 'customers', user.uid), (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        setCustomerDoc(data);
        // addresses can be stored as an array field
        setAddressCount(Array.isArray(data.addresses) ? data.addresses.length : (data.address ? 1 : 0));
      }
      setLoading(false);
    }, (err) => {
      console.warn("Cust listen err", err);
      setLoading(false);
    });

    // 2. Listen to users/{uid}
    const unsubUser = onSnapshot(doc(db, 'users', user.uid), (docSnap) => {
      if (docSnap.exists()) {
        setUserDoc(docSnap.data());
      }
    });

    // 3. Listen to booking count
    const q = query(collection(db, 'bookings'), where('customerId', '==', user.uid));
    const unsubBookings = onSnapshot(q, (snap) => {
      setBookingCount(snap.size);
    });

    return () => {
      unsubCust();
      unsubUser();
      unsubBookings();
    };
  }, [user]);

  if (loading) {
    return (
      <View style={[styles.bg, styles.center]}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={[Typography.bodySm, { marginTop: Spacing.md }]}>Loading profile data...</Text>
      </View>
    );
  }

  const name = userDoc?.name || customerDoc?.name || user?.name || 'Customer Partner';
  const email = userDoc?.email || user?.email || 'pankaj.kmalhi@gmail.com';
  const phone = userDoc?.phone || customerDoc?.phone || 'Not provided';
  const preferredLanguage = customerDoc?.preferredLanguage || 'English';
  const role = userDoc?.role || user?.role || 'customer';

  return (
    <View style={[styles.bg, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.hamburgerBtn} onPress={openDrawer} activeOpacity={0.7}>
          <Text style={styles.hamburgerText}>☰</Text>
        </TouchableOpacity>
        <Text style={styles.brand}>PocketFix Profile</Text>
        <View style={{ width: 28 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Profile Hero */}
        <View style={styles.hero}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{(name || 'U').charAt(0).toUpperCase()}</Text>
          </View>
          <Text style={styles.name}>{name}</Text>
          <Text style={styles.emailText}>{email}</Text>
          <Text style={styles.phoneText}>📞 {phone}</Text>
          <Text style={styles.meta}>
            Role: <Text style={{ textTransform: 'uppercase', fontWeight: '800' }}>{role}</Text>
          </Text>
          <TouchableOpacity style={styles.editBtn} activeOpacity={0.8}>
            <Text style={styles.editText}>Edit Profile</Text>
          </TouchableOpacity>
        </View>

        {/* Stats Row */}
        <View style={styles.statsRow}>
          {[
            { val: String(bookingCount), label: 'Bookings' },
            { val: '4.9', label: 'User Score' },
            { val: String(addressCount), label: 'Saved Locations' },
          ].map((s) => (
            <View key={s.label} style={styles.statBox}>
              <Text style={styles.statVal}>{s.val}</Text>
              <Text style={styles.statLabel}>{s.label}</Text>
            </View>
          ))}
        </View>

        {/* Saved Addresses Summary */}
        <Text style={[Typography.label, { marginBottom: Spacing.md, marginTop: Spacing.sm }]}>Location Preferences</Text>
        <View style={styles.addressCard}>
          {customerDoc?.addresses && customerDoc.addresses.length > 0 ? (
            customerDoc.addresses.slice(0, 2).map((addr: any, idx: number) => (
              <View key={idx} style={styles.addressRow}>
                <Text style={{ fontSize: 16 }}>📍</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.addressTitle}>{addr.label || `Saved Address ${idx + 1}`}</Text>
                  <Text style={styles.addressBody}>{addr.address || addr}</Text>
                </View>
              </View>
            ))
          ) : (
            <View style={styles.emptyAddress}>
              <Text style={styles.emptyAddressText}>No saved addresses found. Add one in Saved Addresses.</Text>
            </View>
          )}
        </View>

        {/* Menu Settings */}
        <Text style={[Typography.label, { marginBottom: Spacing.md, marginTop: Spacing.lg }]}>Account Settings</Text>
        <View style={styles.menuCard}>
          {MENU.map((m, i) => (
            <TouchableOpacity
              key={m.label}
              style={[styles.menuRow, i < MENU.length - 1 && styles.menuBorder]}
              onPress={() => m.screen && navigation.navigate(m.screen)}
              activeOpacity={0.7}
            >
              <View style={styles.menuIcon}><Text style={{ fontSize: 18 }}>{m.icon}</Text></View>
              <View style={{ flex: 1 }}>
                <Text style={styles.menuLabel}>{m.label}</Text>
                {m.label === 'Language' ? (
                  <Text style={styles.menuSub}>{preferredLanguage}</Text>
                ) : m.sub ? (
                  <Text style={styles.menuSub}>{m.sub}</Text>
                ) : null}
              </View>
              <Text style={styles.menuArrow}>›</Text>
            </TouchableOpacity>
          ))}
        </View>

        <AppButton label="Sign Out" variant="ghost" onPress={logout} style={{ marginTop: Spacing['3xl'], marginBottom: 110 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  bg: { flex: 1, backgroundColor: Colors.bg },
  center: { justifyContent: 'center', alignItems: 'center' },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: Spacing.xl, paddingVertical: Spacing.md,
    borderBottomWidth: 1, borderBottomColor: Colors.borderLight,
    backgroundColor: Colors.surface,
  },
  hamburgerBtn: { padding: Spacing.xs },
  hamburgerText: { fontSize: 24, fontWeight: '700', color: Colors.text },
  brand: { fontSize: 16, fontWeight: '900', color: Colors.primary, letterSpacing: -0.5 },
  scroll: { paddingHorizontal: Spacing.xl },
  
  // Hero
  hero: {
    alignItems: 'center', backgroundColor: Colors.surface, borderRadius: Radius.xl,
    padding: Spacing['2xl'], marginTop: Spacing.md, marginBottom: Spacing.xl,
    borderWidth: 1, borderColor: Colors.border, ...Shadows.md,
  },
  avatar: {
    width: 80, height: 80, borderRadius: 40, backgroundColor: Colors.primaryBg,
    alignItems: 'center', justifyContent: 'center', marginBottom: Spacing.md,
    borderWidth: 3, borderColor: Colors.primary,
  },
  avatarText: { fontSize: 32, fontWeight: '800', color: Colors.primaryDark },
  name: { ...Typography.h2, marginBottom: Spacing.xs },
  emailText: { fontSize: 13, color: Colors.textSecondary, fontWeight: '600', marginBottom: 2 },
  phoneText: { fontSize: 13, color: Colors.textSecondary, fontWeight: '600', marginBottom: Spacing.sm },
  meta: { ...Typography.caption, marginTop: 4 },
  editBtn: {
    marginTop: Spacing.lg, backgroundColor: Colors.primary, borderRadius: Radius.md,
    paddingHorizontal: Spacing['2xl'], paddingVertical: Spacing.sm, ...Shadows.glow,
  },
  editText: { color: '#FFF', fontWeight: '700', fontSize: 13 },
  
  // Stats
  statsRow: { flexDirection: 'row', gap: Spacing.md, marginBottom: Spacing.xl },
  statBox: {
    flex: 1, backgroundColor: Colors.surface, borderRadius: Radius.lg,
    paddingVertical: Spacing.lg, alignItems: 'center',
    borderWidth: 1, borderColor: Colors.border,
  },
  statVal: { fontSize: 20, fontWeight: '800', color: Colors.text },
  statLabel: { ...Typography.caption, marginTop: Spacing.xs },
  
  // Address Summary
  addressCard: {
    backgroundColor: Colors.surface, borderRadius: Radius.lg, padding: Spacing.lg,
    borderWidth: 1, borderColor: Colors.border, gap: Spacing.md, ...Shadows.sm
  },
  addressRow: { flexDirection: 'row', gap: Spacing.md, alignItems: 'center' },
  addressTitle: { fontSize: 14, fontWeight: '700', color: Colors.text },
  addressBody: { fontSize: 12, color: Colors.textMuted, marginTop: 1, fontWeight: '600' },
  emptyAddress: { paddingVertical: Spacing.sm, alignItems: 'center' },
  emptyAddressText: { fontSize: 12, color: Colors.textMuted, textAlign: 'center', fontWeight: '600' },
  
  // Menu
  menuCard: {
    backgroundColor: Colors.surface, borderRadius: Radius.lg, overflow: 'hidden',
    borderWidth: 1, borderColor: Colors.border, ...Shadows.sm,
  },
  menuRow: {
    flexDirection: 'row', alignItems: 'center', paddingVertical: Spacing.lg,
    paddingHorizontal: Spacing.lg, gap: Spacing.md,
  },
  menuBorder: { borderBottomWidth: 1, borderBottomColor: Colors.divider },
  menuIcon: {
    width: 36, height: 36, borderRadius: Radius.sm, backgroundColor: Colors.bg,
    alignItems: 'center', justifyContent: 'center',
  },
  menuLabel: { fontSize: 15, fontWeight: '600', color: Colors.text },
  menuSub: { fontSize: 12, color: Colors.textMuted, marginTop: 1 },
  menuArrow: { fontSize: 22, color: Colors.textMuted, fontWeight: '300' },
});
