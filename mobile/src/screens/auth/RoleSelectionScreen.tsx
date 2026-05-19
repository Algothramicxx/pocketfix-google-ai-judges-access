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

type RoleOption = 'customer' | 'provider';

export default function RoleSelectionScreen({ navigation }: any) {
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
    // Note: navigation happens automatically via AuthNavigator conditionally rendering screens based on role
  };

  const roles: { id: RoleOption; icon: string; title: string; subtitle: string; features: string[] }[] = [
    {
      id: 'customer',
      icon: '🏠',
      title: 'Service Requester',
      subtitle: 'I need home services',
      features: [
        'AI-powered service matching',
        'Real-time provider tracking',
        'Transparent pricing',
        'Rate & review providers',
      ],
    },
    {
      id: 'provider',
      icon: '🔧',
      title: 'Service Provider',
      subtitle: 'I offer home services',
      features: [
        'Receive job requests nearby',
        'Manage your schedule',
        'Track your earnings',
        'Build your reputation',
      ],
    },
  ];

  return (
    <ScrollView style={styles.bg} contentContainerStyle={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>What brings you here?</Text>
        <Text style={styles.subtitle}>Choose your role to get started</Text>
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
                <View style={styles.checkBadge}>
                  <Text style={styles.checkMark}>✓</Text>
                </View>
              )}
              <View style={[styles.roleIconBox, isSelected && styles.roleIconBoxSelected]}>
                <Text style={styles.roleIcon}>{role.icon}</Text>
              </View>
              <Text style={[styles.roleTitle, isSelected && styles.roleTitleSelected]}>
                {role.title}
              </Text>
              <Text style={styles.roleSubtitle}>{role.subtitle}</Text>
              <View style={styles.featureList}>
                {role.features.map((f) => (
                  <View key={f} style={styles.featureRow}>
                    <Text style={[styles.featureDot, isSelected && styles.featureDotSelected]}>•</Text>
                    <Text style={styles.featureText}>{f}</Text>
                  </View>
                ))}
              </View>
            </TouchableOpacity>
          );
        })}
      </View>

      <AppButton
        label={selected ? `Continue as ${selected === 'customer' ? 'Service Requester' : 'Service Provider'}` : 'Select a Role to Continue'}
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
