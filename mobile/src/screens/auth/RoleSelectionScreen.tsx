import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import AppButton from '../../components/AppButton';
import { useAuthStore } from '../../store/authStore';
import { useTranslation } from 'react-i18next';

type RoleOption = 'customer' | 'provider';

export default function RoleSelectionScreen({ navigation }: any) {
  const { t, i18n } = useTranslation();
  const isUrdu = i18n.language === 'ur';
  const textAlignment = isUrdu ? 'right' : 'left';

  const [selected, setSelected] = useState<RoleOption | null>(null);
  const [loading, setLoading] = useState(false);
  const { setRole, user, updateUserDoc } = useAuthStore();

  const handleContinue = async () => {
    if (!selected) return;
    setLoading(true);
    setRole(selected);
    if (user?.uid) {
      await updateUserDoc(user.uid, { role: selected, onboardingCompleted: false });
    }
    setLoading(false);
  };

  const roles: { id: RoleOption; icon: string; title: string; subtitle: string; features: string[] }[] = [
    {
      id: 'customer',
      icon: '🏠',
      title: t('auth.serviceRequesterTitle', 'Service Requester'),
      subtitle: t('auth.serviceRequesterSubtitle', 'I need home services'),
      features: [
        t('auth.reqFeature1', 'AI-powered service matching'),
        t('auth.reqFeature2', 'Real-time provider tracking'),
        t('auth.reqFeature3', 'Transparent pricing'),
        t('auth.reqFeature4', 'Rate & review providers'),
      ],
    },
    {
      id: 'provider',
      icon: '🔧',
      title: t('auth.serviceProviderTitle', 'Service Provider'),
      subtitle: t('auth.serviceProviderSubtitle', 'I offer home services'),
      features: [
        t('auth.provFeature1', 'Receive job requests nearby'),
        t('auth.provFeature2', 'Manage your schedule'),
        t('auth.provFeature3', 'Track your earnings'),
        t('auth.provFeature4', 'Build your reputation'),
      ],
    },
  ];

  return (
    <ScrollView style={styles.bg} contentContainerStyle={styles.container}>
      <View style={styles.header}>
        <Text style={[styles.title, { textAlign: textAlignment }]}>{t('auth.roleSelectionTitle', 'What brings you here?')}</Text>
        <Text style={[styles.subtitle, { textAlign: textAlignment }]}>{t('auth.roleSelectionSubtitle', 'Choose your role to get started')}</Text>
      </View>

      <View style={styles.cardsContainer}>
        {roles.map((role) => {
          const isSelected = selected === role.id;
          return (
            <TouchableOpacity
              key={role.id}
              style={[styles.card, isSelected && styles.cardSelected]}
              onPress={() => setSelected(role.id)}
              activeOpacity={0.85}
            >
              {isSelected && (
                <View style={[styles.checkBadge, isUrdu ? { left: 16, right: undefined } : { right: 16, left: undefined }]}>
                  <Text style={styles.checkMark}>✓</Text>
                </View>
              )}
              <View style={[styles.roleIconBox, isSelected && styles.roleIconBoxSelected, isUrdu && { alignSelf: 'flex-end' }]}>
                <Text style={styles.roleIcon}>{role.icon}</Text>
              </View>
              <Text style={[styles.roleTitle, isSelected && styles.roleTitleSelected, { textAlign: textAlignment }]}>
                {role.title}
              </Text>
              <Text style={[styles.roleSubtitle, { textAlign: textAlignment }]}>{role.subtitle}</Text>
              <View style={styles.featureList}>
                {role.features.map((f) => (
                  <View key={f} style={[styles.featureRow, isUrdu && { flexDirection: 'row-reverse' }]}>
                    <Text style={[styles.featureDot, isSelected && styles.featureDotSelected, isUrdu ? { marginLeft: 8, marginRight: 0 } : { marginRight: 8 }]}>•</Text>
                    <Text style={[styles.featureText, { textAlign: textAlignment }]}>{f}</Text>
                  </View>
                ))}
              </View>
            </TouchableOpacity>
          );
        })}
      </View>

      <AppButton
        label={
          selected
            ? selected === 'customer'
              ? t('auth.btnContinueAsCustomer', 'Continue as Service Requester')
              : t('auth.btnContinueAsProvider', 'Continue as Service Provider')
            : t('auth.btnSelectRole', 'Select a Role to Continue')
        }
        onPress={handleContinue}
        loading={loading}
        disabled={!selected}
        style={{ marginTop: 8, marginBottom: 32 }}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  bg: { flex: 1, backgroundColor: '#F9FAFB' },
  container: { padding: 24, paddingTop: 48 },
  header: { marginBottom: 28, alignItems: 'center' },
  title: { fontSize: 26, fontWeight: '800', color: '#111827', textAlign: 'center' },
  subtitle: { fontSize: 14, color: '#6B7280', marginTop: 6, textAlign: 'center' },
  cardsContainer: { gap: 16, marginBottom: 24 },
  card: {
    backgroundColor: '#FFF',
    borderRadius: 20,
    padding: 24,
    borderWidth: 2,
    borderColor: '#E5E7EB',
    position: 'relative',
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  cardSelected: {
    borderColor: '#2563EB',
    backgroundColor: '#EFF6FF',
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 6,
  },
  checkBadge: {
    position: 'absolute',
    top: 16,
    right: 16,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#2563EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkMark: { color: '#FFF', fontWeight: '800', fontSize: 14 },
  roleIconBox: {
    width: 64,
    height: 64,
    borderRadius: 18,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  roleIconBoxSelected: { backgroundColor: '#DBEAFE' },
  roleIcon: { fontSize: 30 },
  roleTitle: { fontSize: 20, fontWeight: '700', color: '#111827', marginBottom: 4 },
  roleTitleSelected: { color: '#1D4ED8' },
  roleSubtitle: { fontSize: 14, color: '#6B7280', marginBottom: 14 },
  featureList: { gap: 6 },
  featureRow: { flexDirection: 'row', alignItems: 'center' },
  featureDot: { fontSize: 14, color: '#9CA3AF', marginRight: 8 },
  featureDotSelected: { color: '#2563EB' },
  featureText: { fontSize: 13, color: '#374151' },
});
