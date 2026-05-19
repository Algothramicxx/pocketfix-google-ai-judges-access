import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Alert,
  Keyboard,
} from 'react-native';
import AppButton from '../../components/AppButton';
import AppInput from '../../components/AppInput';
import { useAuthStore } from '../../store/authStore';
import { SERVICE_CATALOG } from '../../constants/services';

export default function CompleteProviderProfileStep1({ navigation }: any) {
  const { user } = useAuthStore();
  const [businessName, setBusinessName] = useState(user?.name || '');
  const [selectedServices, setSelectedServices] = useState<string[]>([]);
  const [experience, setExperience] = useState('');
  const [serviceRadius, setServiceRadius] = useState('5');
  const [baseRate, setBaseRate] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const toggleService = (id: string) => {
    setSelectedServices((prev) =>
      prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]
    );
  };

  const validate = () => {
    const e: Record<string, string> = {};
    if (!businessName.trim()) e.businessName = 'Business name is required';
    if (selectedServices.length === 0) e.services = 'Select at least one service category';
    if (!baseRate.trim() || isNaN(Number(baseRate))) e.baseRate = 'Valid base rate is required (PKR)';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleNext = () => {
    Keyboard.dismiss();
    if (!validate()) return;
    navigation.navigate('CompleteProviderProfileStep2', {
      businessName,
      services: selectedServices,
      experience,
      serviceRadius: parseFloat(serviceRadius) || 5,
      baseRate: parseFloat(baseRate) || 1000,
    });
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView style={styles.bg} contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        {/* Progress */}
        <View style={styles.progressBar}>
          <View style={[styles.progressFill, { width: '50%' }]} />
        </View>
        <Text style={styles.stepLabel}>Step 1 of 2 — Business Info</Text>

        <Text style={styles.title}>Set up your provider profile</Text>
        <Text style={styles.subtitle}>Help customers discover your services</Text>

        <View style={styles.card}>
          <AppInput
            label="Business / Provider Name"
            placeholder="e.g. Ali's AC & Electrical Services"
            value={businessName}
            onChangeText={setBusinessName}
            autoCapitalize="words"
            error={errors.businessName}
          />

          <Text style={styles.sectionLabel}>Service Categories</Text>
          {errors.services ? <Text style={styles.errorText}>{errors.services}</Text> : null}
          <View style={styles.servicesGrid}>
            {SERVICE_CATALOG.map((cat) => {
              const isSelected = selectedServices.includes(cat.id);
              return (
                <Text
                  key={cat.id}
                  onPress={() => toggleService(cat.id)}
                  style={[styles.serviceChip, isSelected && styles.serviceChipSelected]}
                >
                  {cat.icon} {cat.displayName}
                </Text>
              );
            })}
          </View>

          <AppInput
            label="Years of Experience"
            placeholder="e.g. 5"
            value={experience}
            onChangeText={setExperience}
            keyboardType="numeric"
          />

          <AppInput
            label="Service Radius (km)"
            placeholder="e.g. 5"
            value={serviceRadius}
            onChangeText={setServiceRadius}
            keyboardType="numeric"
            hint="How far are you willing to travel for jobs?"
          />

          <AppInput
            label="Base Rate (PKR)"
            placeholder="e.g. 1500"
            value={baseRate}
            onChangeText={setBaseRate}
            keyboardType="numeric"
            error={errors.baseRate}
            hint="Your starting price per visit"
          />

          <AppButton label="Next: Availability →" onPress={handleNext} style={{ marginTop: 8 }} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  bg: { flex: 1, backgroundColor: '#F9FAFB' },
  container: { padding: 24, paddingTop: 48 },
  progressBar: { height: 4, backgroundColor: '#E5E7EB', borderRadius: 4, marginBottom: 8 },
  progressFill: { height: 4, backgroundColor: '#2563EB', borderRadius: 4 },
  stepLabel: { fontSize: 12, color: '#2563EB', fontWeight: '600', marginBottom: 20 },
  title: { fontSize: 26, fontWeight: '800', color: '#111827', marginBottom: 6 },
  subtitle: { fontSize: 14, color: '#6B7280', marginBottom: 24 },
  card: {
    backgroundColor: '#FFF',
    borderRadius: 20,
    padding: 24,
    shadowColor: '#000',
    shadowOpacity: 0.07,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  sectionLabel: { fontSize: 13, fontWeight: '600', color: '#374151', marginBottom: 8, marginTop: 4 },
  errorText: { fontSize: 12, color: '#DC2626', marginBottom: 8 },
  servicesGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  serviceChip: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    backgroundColor: '#FFF',
    fontSize: 13,
    color: '#374151',
    fontWeight: '600',
    overflow: 'hidden',
  },
  serviceChipSelected: {
    backgroundColor: '#EFF6FF',
    borderColor: '#2563EB',
    color: '#1D4ED8',
  },
});
