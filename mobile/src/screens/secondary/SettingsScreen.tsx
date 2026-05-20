import React, { useState } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, Switch, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Spacing, Radius, Shadows, Typography } from '../../theme/tokens';
import { useAuthStore } from '../../store/authStore';
import { useTranslation } from 'react-i18next';

export default function SettingsScreen({ navigation }: any) {
  const insets = useSafeAreaInsets();
  const logout = useAuthStore(state => state.logout);
  const { t, i18n } = useTranslation();
  const isUrdu = i18n.language === 'ur';

  const [pushEnabled, setPushEnabled] = useState(true);
  const [smsEnabled, setSmsEnabled] = useState(false);
  const [telemetryEnabled, setTelemetryEnabled] = useState(true);

  const handleLogout = () => {
    Alert.alert(t('auth.logout'), t('auth.confirmLogout'), [
      { text: t('common.cancel'), style: "cancel" },
      { text: t('auth.logout'), style: "destructive", onPress: () => logout() }
    ]);
  };

  const handleDeleteAccount = () => {
    Alert.alert(
      t('settings.deleteConfirmTitle'),
      t('settings.deleteConfirmMsg'),
      [
        { text: t('common.cancel'), style: "cancel" },
        { text: t('common.confirm'), style: "destructive", onPress: () => Alert.alert(t('settings.deleteDispatchedTitle'), t('settings.deleteDispatchedMsg')) }
      ]
    );
  };

  return (
    <View style={[styles.bg, { paddingTop: insets.top }]}>
      <View style={[styles.header, isUrdu && { flexDirection: 'row-reverse' }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Text style={styles.backArrow}>{isUrdu ? '→' : '←'}</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t('settings.systemSettings')}</Text>
        <View style={{ width: 28 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Notifications */}
        <Text style={[styles.sectionTitle, isUrdu && { textAlign: 'right' }]}>{t('settings.alertConfig')}</Text>
        <View style={styles.card}>
          <View style={[styles.row, isUrdu && { flexDirection: 'row-reverse' }]}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.rowLabel, isUrdu && { textAlign: 'right' }]}>{t('settings.pushNotifications')}</Text>
              <Text style={[styles.rowSub, isUrdu && { textAlign: 'right' }]}>{t('settings.pushNotificationsSub')}</Text>
            </View>
            <Switch 
              value={pushEnabled} 
              onValueChange={setPushEnabled}
              trackColor={{ false: Colors.border, true: Colors.primaryMuted }}
              thumbColor={pushEnabled ? Colors.primary : '#F4F3F4'}
            />
          </View>
          <View style={styles.divider} />
          <View style={[styles.row, isUrdu && { flexDirection: 'row-reverse' }]}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.rowLabel, isUrdu && { textAlign: 'right' }]}>{t('settings.smsUpdates')}</Text>
              <Text style={[styles.rowSub, isUrdu && { textAlign: 'right' }]}>{t('settings.smsUpdatesSub')}</Text>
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
        <Text style={[styles.sectionTitle, isUrdu && { textAlign: 'right' }]}>{t('settings.preferences')}</Text>
        <View style={styles.card}>
          <TouchableOpacity style={[styles.rowClick, isUrdu && { flexDirection: 'row-reverse' }]} onPress={() => navigation.navigate('Language')}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.rowLabel, isUrdu && { textAlign: 'right' }]}>{t('settings.appLanguage')}</Text>
              <Text style={[styles.rowSub, isUrdu && { textAlign: 'right' }]}>
                {t('settings.appLanguageSub')}: {i18n.language === 'ur' ? 'اردو' : i18n.language === 'roman' ? 'Roman Urdu' : 'English'}
              </Text>
            </View>
            <Text style={styles.chevron}>{isUrdu ? '←' : '→'}</Text>
          </TouchableOpacity>
          <View style={styles.divider} />
          <TouchableOpacity style={[styles.rowClick, isUrdu && { flexDirection: 'row-reverse' }]} onPress={() => navigation.navigate('Theme')}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.rowLabel, isUrdu && { textAlign: 'right' }]}>{t('settings.themeCustomization')}</Text>
              <Text style={[styles.rowSub, isUrdu && { textAlign: 'right' }]}>{t('settings.themeCustomizationSub')}</Text>
            </View>
            <Text style={styles.chevron}>{isUrdu ? '←' : '→'}</Text>
          </TouchableOpacity>
        </View>

        {/* Security */}
        <Text style={[styles.sectionTitle, isUrdu && { textAlign: 'right' }]}>{t('settings.dataCompliance')}</Text>
        <View style={styles.card}>
          <View style={[styles.row, isUrdu && { flexDirection: 'row-reverse' }]}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.rowLabel, isUrdu && { textAlign: 'right' }]}>{t('settings.aiTelemetry')}</Text>
              <Text style={[styles.rowSub, isUrdu && { textAlign: 'right' }]}>{t('settings.aiTelemetrySub')}</Text>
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
          <Text style={styles.logoutText}>{t('auth.logout')}</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.deleteBtn} onPress={handleDeleteAccount}>
          <Text style={styles.deleteText}>{t('settings.deleteAccount')}</Text>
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
