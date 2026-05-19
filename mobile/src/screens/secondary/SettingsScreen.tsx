import React, { useState } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, Switch, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Spacing, Radius, Shadows, Typography } from '../../theme/tokens';
import { useAuthStore } from '../../store/authStore';

export default function SettingsScreen({ navigation }: any) {
  const insets = useSafeAreaInsets();
  const logout = useAuthStore(state => state.logout);

  const [pushEnabled, setPushEnabled] = useState(true);
  const [smsEnabled, setSmsEnabled] = useState(false);
  const [telemetryEnabled, setTelemetryEnabled] = useState(true);

  const handleLogout = () => {
    Alert.alert("Logout", "Are you sure you want to end your current PocketFix session?", [
      { text: "Cancel", style: "cancel" },
      { text: "Logout", style: "destructive", onPress: () => logout() }
    ]);
  };

  const handleDeleteAccount = () => {
    Alert.alert(
      "⚠ Delete Account Permanently",
      "This action is irreversible. You will lose all your dispatch logs, recommended ranking weights, and saved addresses.",
      [
        { text: "Keep Account", style: "cancel" },
        { text: "Confirm Delete", style: "destructive", onPress: () => Alert.alert("Request Dispatched", "Your deletion request has been submitted to compliance.") }
      ]
    );
  };

  return (
    <View style={[styles.bg, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Text style={styles.backArrow}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>System Settings</Text>
        <View style={{ width: 28 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Notifications */}
        <Text style={styles.sectionTitle}>Alert Configurations</Text>
        <View style={styles.card}>
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.rowLabel}>Push Notifications</Text>
              <Text style={styles.rowSub}>Receive real-time match & chat notifications</Text>
            </View>
            <Switch 
              value={pushEnabled} 
              onValueChange={setPushEnabled}
              trackColor={{ false: Colors.border, true: Colors.primaryMuted }}
              thumbColor={pushEnabled ? Colors.primary : '#F4F3F4'}
            />
          </View>
          <View style={styles.divider} />
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.rowLabel}>SMS Booking Updates</Text>
              <Text style={styles.rowSub}>Get urgent text updates when offline</Text>
            </View>
            <Switch 
              value={smsEnabled} 
              onValueChange={setSmsEnabled}
              trackColor={{ false: Colors.border, true: Colors.primaryMuted }}
              thumbColor={smsEnabled ? Colors.primary : '#F4F3F4'}
            />
          </View>
        </View>

        {/* Preferences */}
        <Text style={styles.sectionTitle}>Preferences</Text>
        <View style={styles.card}>
          <TouchableOpacity style={styles.rowClick} onPress={() => navigation.navigate('Language')}>
            <View style={{ flex: 1 }}>
              <Text style={styles.rowLabel}>App Language</Text>
              <Text style={styles.rowSub}>Currently: English (Urdu / Roman Urdu optional)</Text>
            </View>
            <Text style={styles.chevron}>→</Text>
          </TouchableOpacity>
          <View style={styles.divider} />
          <TouchableOpacity style={styles.rowClick} onPress={() => navigation.navigate('Theme')}>
            <View style={{ flex: 1 }}>
              <Text style={styles.rowLabel}>Theme Customization</Text>
              <Text style={styles.rowSub}>Currently: Premium Light System</Text>
            </View>
            <Text style={styles.chevron}>→</Text>
          </TouchableOpacity>
        </View>

        {/* Security */}
        <Text style={styles.sectionTitle}>Data Compliance</Text>
        <View style={styles.card}>
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.rowLabel}>AI Diagnostic Telemetry</Text>
              <Text style={styles.rowSub}>Share telemetry logs to improve LLM matchmaking</Text>
            </View>
            <Switch 
              value={telemetryEnabled} 
              onValueChange={setTelemetryEnabled}
              trackColor={{ false: Colors.border, true: Colors.primaryMuted }}
              thumbColor={telemetryEnabled ? Colors.primary : '#F4F3F4'}
            />
          </View>
        </View>

        {/* Actions */}
        <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
          <Text style={styles.logoutText}>Log Out of PocketFix</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.deleteBtn} onPress={handleDeleteAccount}>
          <Text style={styles.deleteText}>Delete Account Permanently</Text>
        </TouchableOpacity>

        <View style={{ height: 40 }} />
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
  sectionTitle: { fontSize: 14, fontWeight: '800', color: Colors.text, marginBottom: Spacing.md, letterSpacing: -0.2, marginTop: Spacing.md },
  card: {
    backgroundColor: Colors.surface, borderRadius: Radius.lg, borderWidth: 1,
    borderColor: Colors.border, overflow: 'hidden', marginBottom: Spacing.lg, ...Shadows.sm,
  },
  row: { flexDirection: 'row', alignItems: 'center', padding: Spacing.lg, justifyContent: 'space-between' },
  rowClick: { flexDirection: 'row', alignItems: 'center', padding: Spacing.lg, justifyContent: 'space-between' },
  rowLabel: { fontSize: 13, fontWeight: '800', color: Colors.text },
  rowSub: { fontSize: 11, color: Colors.textMuted, marginTop: 2, fontWeight: '500', marginRight: Spacing.md },
  divider: { height: 1, backgroundColor: Colors.borderLight },
  chevron: { fontSize: 16, color: Colors.textMuted, fontWeight: '700' },
  logoutBtn: {
    backgroundColor: Colors.surface, borderRadius: Radius.lg, height: 48,
    alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: Colors.border,
    marginTop: Spacing.xl, marginBottom: Spacing.md, ...Shadows.sm,
  },
  logoutText: { fontSize: 13, fontWeight: '800', color: Colors.error },
  deleteBtn: {
    backgroundColor: 'transparent', height: 44, alignItems: 'center', justifyContent: 'center',
  },
  deleteText: { fontSize: 12, fontWeight: '700', color: Colors.textMuted, textDecorationLine: 'underline' },
});
