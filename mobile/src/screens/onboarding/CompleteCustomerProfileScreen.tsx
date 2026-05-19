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

const LANGUAGES = ['English', 'Urdu', 'Punjabi', 'Sindhi', 'Pashto'];

export default function CompleteCustomerProfileScreen({ navigation }: any) {
  const { user, createCustomerProfile, updateUserDoc, setProfileCompleted, setOnboardingCompleted, login } = useAuthStore();

  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [language, setLanguage] = useState('English');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validate = () => {
    const e: Record<string, string> = {};
    if (!name.trim()) e.name = 'Name is required';
    if (!phone.trim()) e.phone = 'Phone is required';
    if (!address.trim()) e.address = 'Address is required';
    if (!city.trim()) e.city = 'City is required';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSave = async () => {
    Keyboard.dismiss();
    if (!validate()) return;
    setLoading(true);
    try {
      const uid = user?.uid || 'c_demo1';
      await createCustomerProfile(uid, {
        name,
        phone,
        address: address,
        city,
        preferredLanguage: language,
        selectedAddress: {
          label: 'Home',
          address: address || 'DHA Phase 5, Karachi',
          city: city || 'Karachi, PK',
          latitude: 24.815,
          longitude: 67.050
        },
        addresses: [
          {
            label: 'Home',
            address: address || 'DHA Phase 5, Karachi',
            city: city || 'Karachi, PK',
            latitude: 24.815,
            longitude: 67.050
          }
        ],
        location: { lat: 24.815, lng: 67.050 },
      });
      await updateUserDoc(uid, {
        name,
        phone,
        role: 'customer',
        onboardingCompleted: true,
        profileCompleted: true,
      });
      setProfileCompleted();
      setOnboardingCompleted();
      if (user) {
        login({ ...user, role: 'customer', name, phone, onboardingCompleted: true, profileCompleted: true });
      }
      Alert.alert('Profile Saved!', 'Welcome to PocketFix. Let\'s find you the best provider.', [
        { text: 'Get Started', onPress: () => {} },
      ]);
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
          <View style={styles.progressFill} />
        </View>
        <Text style={styles.stepLabel}>Step 1 of 1 — Customer Profile</Text>

        <Text style={styles.title}>Complete your profile</Text>
        <Text style={styles.subtitle}>Help providers reach you faster</Text>

        <View style={styles.card}>
          <Text style={styles.sectionHeader}>Personal Info</Text>
          <AppInput
            label="Full Name"
            placeholder="e.g. Ali Hassan"
            value={name}
            onChangeText={setName}
            autoCapitalize="words"
            error={errors.name}
          />
          <AppInput
            label="Phone Number"
            placeholder="+92 300 0000000"
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
            error={errors.phone}
          />

          <Text style={styles.sectionHeader}>Location</Text>
          <AppInput
            label="Home Address"
            placeholder="e.g. 12 Gulshan-e-Iqbal, Block 6"
            value={address}
            onChangeText={setAddress}
            error={errors.address}
          />
          <AppInput
            label="City"
            placeholder="e.g. Karachi"
            value={city}
            onChangeText={setCity}
            error={errors.city}
          />

          <Text style={styles.sectionHeader}>Preferences</Text>
          <Text style={styles.inputLabel}>Preferred Language</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.langScroll}>
            {LANGUAGES.map((lang) => (
              <View key={lang} style={{ marginRight: 8 }}>
                <Text
                  onPress={() => setLanguage(lang)}
                  style={[styles.langChip, language === lang && styles.langChipSelected]}
                >
                  {lang}
                </Text>
              </View>
            ))}
          </ScrollView>

          <AppButton
            label="Save & Continue"
            onPress={handleSave}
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
  container: { padding: 24, paddingTop: 48 },
  progressBar: { height: 4, backgroundColor: '#E5E7EB', borderRadius: 4, marginBottom: 8 },
  progressFill: { height: 4, backgroundColor: '#2563EB', borderRadius: 4, width: '100%' },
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
  sectionHeader: {
    fontSize: 13,
    fontWeight: '700',
    color: '#2563EB',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginTop: 16,
    marginBottom: 12,
  },
  inputLabel: { fontSize: 13, fontWeight: '600', color: '#374151', marginBottom: 8 },
  langScroll: { marginBottom: 20 },
  langChip: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    backgroundColor: '#FFF',
    fontSize: 13,
    color: '#374151',
    fontWeight: '600',
    overflow: 'hidden',
  },
  langChipSelected: {
    backgroundColor: '#EFF6FF',
    borderColor: '#2563EB',
    color: '#1D4ED8',
  },
});
