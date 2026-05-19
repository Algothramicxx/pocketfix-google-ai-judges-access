import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import AppButton from '../../components/AppButton';
import AppInput from '../../components/AppInput';

type Step = 'input' | 'success';

export default function ForgotPasswordScreen({ navigation }: any) {
  const [phoneOrEmail, setPhoneOrEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [step, setStep] = useState<Step>('input');

  const handleReset = async () => {
    if (!phoneOrEmail.trim()) {
      setError('Please enter your phone or email');
      return;
    }
    setError('');
    setLoading(true);
    await new Promise((r) => setTimeout(r, 1000));
    setLoading(false);
    setStep('success');
  };

  if (step === 'success') {
    return (
      <View style={styles.bg}>
        <View style={styles.successContainer}>
          <View style={styles.successIcon}>
            <Text style={{ fontSize: 48 }}>📧</Text>
          </View>
          <Text style={styles.successTitle}>Check your inbox</Text>
          <Text style={styles.successSub}>
            We've sent a password reset link to {'\n'}
            <Text style={{ fontWeight: '700', color: '#111827' }}>{phoneOrEmail}</Text>
          </Text>
          <AppButton
            label="Back to Login"
            onPress={() => navigation.navigate('Login')}
            style={{ marginTop: 32 }}
          />
          <TouchableOpacity onPress={handleReset} style={{ marginTop: 16 }}>
            <Text style={styles.resendText}>Didn't receive it? Resend</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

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
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>

        <View style={styles.iconBox}>
          <Text style={{ fontSize: 40 }}>🔑</Text>
        </View>

        <Text style={styles.title}>Forgot Password?</Text>
        <Text style={styles.subtitle}>
          Enter your phone number or email address and we'll send you a reset link.
        </Text>

        <View style={styles.card}>
          <AppInput
            label="Phone or Email"
            placeholder="e.g. 0300-1234567"
            value={phoneOrEmail}
            onChangeText={setPhoneOrEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            error={error}
          />
          <AppButton label="Send Reset Link" onPress={handleReset} loading={loading} />
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>Remember it now? </Text>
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
  backBtn: { marginBottom: 32 },
  backText: { fontSize: 15, color: '#2563EB', fontWeight: '600' },
  iconBox: {
    width: 80,
    height: 80,
    borderRadius: 22,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  title: { fontSize: 26, fontWeight: '800', color: '#111827', marginBottom: 8 },
  subtitle: { fontSize: 14, color: '#6B7280', lineHeight: 21, marginBottom: 28 },
  card: {
    backgroundColor: '#FFF',
    borderRadius: 20,
    padding: 24,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
    marginBottom: 24,
  },
  footer: { flexDirection: 'row', justifyContent: 'center' },
  footerText: { color: '#6B7280', fontSize: 14 },
  footerLink: { color: '#2563EB', fontWeight: '700', fontSize: 14 },
  // Success
  successContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  successIcon: {
    width: 100,
    height: 100,
    borderRadius: 30,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 28,
  },
  successTitle: { fontSize: 26, fontWeight: '800', color: '#111827', marginBottom: 12, textAlign: 'center' },
  successSub: { fontSize: 15, color: '#6B7280', textAlign: 'center', lineHeight: 22 },
  resendText: { fontSize: 14, color: '#2563EB', fontWeight: '600' },
});
