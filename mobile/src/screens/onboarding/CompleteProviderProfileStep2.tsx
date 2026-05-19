import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Alert,
  TouchableOpacity,
  Keyboard,
} from 'react-native';
import AppButton from '../../components/AppButton';
import AppInput from '../../components/AppInput';
import { useAuthStore } from '../../store/authStore';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const SPECIALIZATIONS = [
  'Inverter AC', 'Split AC', 'Central AC',
  'Pipe Leaks', 'Drainage', 'Boiler',
  'Wiring', 'Solar', 'Generator',
  'Deep Cleaning', 'Carpet', 'Move-in/out',
];

export default function CompleteProviderProfileStep2({ navigation, route }: any) {
  const step1Data = route.params || {};
  const { user, createProviderProfile, updateUserDoc, setProfileCompleted, setOnboardingCompleted, login } = useAuthStore();

  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('18:00');
  const [workingDays, setWorkingDays] = useState<string[]>(['Mon', 'Tue', 'Wed', 'Thu', 'Fri']);
  const [specializations, setSpecializations] = useState<string[]>([]);
  const [bio, setBio] = useState('');
  const [loading, setLoading] = useState(false);

  const toggleDay = (d: string) =>
    setWorkingDays((prev) => prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d]);

  const toggleSpec = (s: string) =>
    setSpecializations((prev) => prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s]);

  const handleSubmit = async () => {
    Keyboard.dismiss();
    if (workingDays.length === 0) {
      Alert.alert('Validation', 'Please select at least one working day');
      return;
    }
    setLoading(true);
    try {
      const uid = user?.uid || `p_${Date.now()}`;
      await createProviderProfile(uid, {
        name: step1Data.businessName || user?.name,
        skills: step1Data.services || [],
        baseRate: step1Data.baseRate || 1000,
        serviceRadius: step1Data.serviceRadius || 5,
        radiusKm: step1Data.serviceRadius || 5,
        experience: step1Data.experience || '0',
        workingHours: { start: startTime, end: endTime, days: workingDays },
        specialization: specializations,
        bio,
        location: { lat: 24.815, lng: 67.050 },
        phone: user?.phone || '',
        email: user?.email || '',
      });
      await updateUserDoc(uid, {
        name: step1Data.businessName || user?.name,
        role: 'provider',
        onboardingCompleted: true,
        profileCompleted: true,
      });
      setProfileCompleted();
      setOnboardingCompleted();
      if (user) {
        login({
          ...user,
          role: 'provider',
          name: step1Data.businessName || user?.name,
          onboardingCompleted: true,
          profileCompleted: true,
        });
      }
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Could not save profile');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView style={styles.bg} contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        {/* Progress */}
        <View style={styles.progressBar}>
          <View style={[styles.progressFill, { width: '100%' }]} />
        </View>
        <Text style={styles.stepLabel}>Step 2 of 2 — Availability & Specialization</Text>

        <Text style={styles.title}>When are you available?</Text>
        <Text style={styles.subtitle}>Customers will only see you during your working hours</Text>

        <View style={styles.card}>
          {/* Working Days */}
          <Text style={styles.sectionLabel}>Working Days</Text>
          <View style={styles.daysRow}>
            {DAYS.map((d) => (
              <TouchableOpacity
                key={d}
                onPress={() => toggleDay(d)}
                style={[styles.dayChip, workingDays.includes(d) && styles.dayChipSelected]}
              >
                <Text style={[styles.dayText, workingDays.includes(d) && styles.dayTextSelected]}>
                  {d}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Hours */}
          <View style={styles.hoursRow}>
            <View style={{ flex: 1 }}>
              <AppInput
                label="Start Time"
                placeholder="09:00"
                value={startTime}
                onChangeText={setStartTime}
              />
            </View>
            <Text style={styles.toText}>to</Text>
            <View style={{ flex: 1 }}>
              <AppInput
                label="End Time"
                placeholder="18:00"
                value={endTime}
                onChangeText={setEndTime}
              />
            </View>
          </View>

          {/* Specializations */}
          <Text style={styles.sectionLabel}>Specializations (optional)</Text>
          <View style={styles.specGrid}>
            {SPECIALIZATIONS.map((s) => (
              <Text
                key={s}
                onPress={() => toggleSpec(s)}
                style={[styles.specChip, specializations.includes(s) && styles.specChipSelected]}
              >
                {s}
              </Text>
            ))}
          </View>

          {/* Bio */}
          <AppInput
            label="Short Bio (optional)"
            placeholder="Tell customers about your experience and skills..."
            value={bio}
            onChangeText={setBio}
            multiline
            numberOfLines={3}
            hint="e.g. 10+ years experience in AC and electrical work. Fast and reliable."
          />

          {/* Document placeholder */}
          <View style={styles.docPlaceholder}>
            <Text style={styles.docIcon}>📄</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.docTitle}>CNIC / ID Document</Text>
              <Text style={styles.docSub}>Upload for verification (optional for demo)</Text>
            </View>
            <TouchableOpacity style={styles.docBtn}>
              <Text style={styles.docBtnText}>Upload</Text>
            </TouchableOpacity>
          </View>

          <AppButton
            label="Complete Profile 🎉"
            onPress={handleSubmit}
            loading={loading}
            style={{ marginTop: 8 }}
          />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  bg: { flex: 1, backgroundColor: '#F9FAFB' },
  container: { padding: 24, paddingTop: 48, paddingBottom: 32 },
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
  sectionLabel: { fontSize: 13, fontWeight: '600', color: '#374151', marginBottom: 10, marginTop: 4 },
  daysRow: { flexDirection: 'row', gap: 8, marginBottom: 16, flexWrap: 'wrap' },
  dayChip: {
    width: 44, height: 44, borderRadius: 12,
    borderWidth: 1.5, borderColor: '#E5E7EB',
    backgroundColor: '#FFF',
    alignItems: 'center', justifyContent: 'center',
  },
  dayChipSelected: { backgroundColor: '#2563EB', borderColor: '#2563EB' },
  dayText: { fontSize: 11, fontWeight: '700', color: '#6B7280' },
  dayTextSelected: { color: '#FFF' },
  hoursRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 4 },
  toText: { fontSize: 14, color: '#6B7280', marginTop: 8, fontWeight: '600' },
  specGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  specChip: {
    paddingVertical: 7, paddingHorizontal: 12,
    borderRadius: 16, borderWidth: 1.5, borderColor: '#E5E7EB',
    backgroundColor: '#FFF', fontSize: 12, color: '#374151', fontWeight: '600',
    overflow: 'hidden',
  },
  specChipSelected: { backgroundColor: '#F0FDF4', borderColor: '#16A34A', color: '#15803D' },
  docPlaceholder: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#F9FAFB', borderRadius: 12,
    borderWidth: 1.5, borderColor: '#E5E7EB',
    borderStyle: 'dashed', padding: 14, marginBottom: 16,
  },
  docIcon: { fontSize: 24, marginRight: 12 },
  docTitle: { fontSize: 14, fontWeight: '600', color: '#111827' },
  docSub: { fontSize: 12, color: '#9CA3AF', marginTop: 2 },
  docBtn: {
    backgroundColor: '#EFF6FF', borderRadius: 8,
    paddingVertical: 6, paddingHorizontal: 12,
  },
  docBtnText: { fontSize: 13, fontWeight: '700', color: '#2563EB' },
});
