import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Alert,
  Keyboard,
} from 'react-native';
import AppButton from '../../components/AppButton';
import AppInput from '../../components/AppInput';
import { ENABLE_MOCK_AUTH } from '../../config/demo';
import { auth } from '../../lib/firebase';
import { createUserWithEmailAndPassword } from 'firebase/auth';

export default function CreateAccountScreen({ navigation }: any) {
  const [name, setName] = useState('');
  const [phoneOrEmail, setPhoneOrEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validate = () => {
    const e: Record<string, string> = {};
    if (!name.trim()) e.name = 'Full name is required';
    if (!phoneOrEmail.trim()) e.phoneOrEmail = 'Phone or email is required';
    if (password.length < 6) e.password = 'Password must be at least 6 characters';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleCreate = async () => {
    Keyboard.dismiss();
    if (!validate()) return;
    setLoading(true);
    try {
      if (ENABLE_MOCK_AUTH) {
        await new Promise((r) => setTimeout(r, 600));
        navigation.navigate('OTPVerification', {
          phoneOrEmail,
          name,
          mode: 'signup',
        });
      } else {
        await createUserWithEmailAndPassword(auth, phoneOrEmail, password);
        navigation.navigate('OTPVerification', { phoneOrEmail, name, mode: 'signup' });
      }
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Could not create account');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        style={styles.bg}
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
      >
        {/* Back */}
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>

        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Create Account</Text>
          <Text style={styles.subtitle}>Join PocketFix — connect with skilled service providers</Text>
        </View>

        {/* Form Card */}
        <View style={styles.card}>
          <AppInput
            label="Full Name"
            placeholder="e.g. Ali Hassan"
            value={name}
            onChangeText={setName}
            autoCapitalize="words"
            error={errors.name}
          />
          <AppInput
            label="Phone or Email"
            placeholder="e.g. 0300-1234567 or ali@email.com"
            value={phoneOrEmail}
            onChangeText={setPhoneOrEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            error={errors.phoneOrEmail}
          />
          <AppInput
            label="Password"
            placeholder="Min. 6 characters"
            value={password}
            onChangeText={setPassword}
            isPassword
            error={errors.password}
            hint="You'll use this to log in next time"
          />

          <AppButton
            label="Create Account & Verify"
            onPress={handleCreate}
            loading={loading}
          />
        </View>

        {/* Benefits */}
        <View style={styles.benefits}>
          {[
            { icon: '⚡', text: 'AI-powered service matching in seconds' },
            { icon: '🔒', text: 'Verified and background-checked providers' },
            { icon: '📍', text: 'Real-time job tracking' },
          ].map((b) => (
            <View key={b.text} style={styles.benefitRow}>
              <Text style={styles.benefitIcon}>{b.icon}</Text>
              <Text style={styles.benefitText}>{b.text}</Text>
            </View>
          ))}
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>Already have an account? </Text>
          <TouchableOpacity onPress={() => navigation.navigate('Login')}>
            <Text style={styles.footerLink}>Sign In</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  bg: { flex: 1, backgroundColor: '#F9FAFB' },
  container: { flexGrow: 1, padding: 24, paddingTop: 56 },
  backBtn: { marginBottom: 24 },
  backText: { fontSize: 15, color: '#2563EB', fontWeight: '600' },
  header: { marginBottom: 28 },
  title: { fontSize: 28, fontWeight: '800', color: '#111827', letterSpacing: -0.5 },
  subtitle: { fontSize: 14, color: '#6B7280', marginTop: 6, lineHeight: 20 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 24,
    shadowColor: '#000',
    shadowOpacity: 0.07,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
    marginBottom: 24,
  },
  benefits: { marginBottom: 32 },
  benefitRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  benefitIcon: { fontSize: 20, marginRight: 12 },
  benefitText: { fontSize: 14, color: '#374151', flex: 1, lineHeight: 20 },
  footer: { flexDirection: 'row', justifyContent: 'center', paddingBottom: 32 },
  footerText: { color: '#6B7280', fontSize: 14 },
  footerLink: { color: '#2563EB', fontWeight: '700', fontSize: 14 },
});
