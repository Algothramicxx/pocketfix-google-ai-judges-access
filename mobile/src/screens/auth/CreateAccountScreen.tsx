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
import { useTranslation } from 'react-i18next';

export default function CreateAccountScreen({ navigation }: any) {
  const { t, i18n } = useTranslation();
  const isUrdu = i18n.language === 'ur';
  const textAlignment = isUrdu ? 'right' : 'left';

  const [name, setName] = useState('');
  const [phoneOrEmail, setPhoneOrEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validate = () => {
    const e: Record<string, string> = {};
    if (!name.trim()) e.name = t('auth.fullNameRequired', 'Full name is required');
    if (!phoneOrEmail.trim()) e.phoneOrEmail = t('auth.phoneRequired', 'Phone or email is required');
    if (password.length < 6) e.password = t('auth.passwordMinLength', 'Password must be at least 6 characters');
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
      Alert.alert(t('common.error', 'Error'), e.message || t('auth.createAccountFailed', 'Could not create account'));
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
        <TouchableOpacity onPress={() => navigation.goBack()} style={[styles.backBtn, isUrdu && { alignSelf: 'flex-end' }]}>
          <Text style={styles.backText}>← {t('common.back', 'Back')}</Text>
        </TouchableOpacity>

        {/* Header */}
        <View style={styles.header}>
          <Text style={[styles.title, { textAlign: textAlignment }]}>{t('auth.createAccount', 'Create Account')}</Text>
          <Text style={[styles.subtitle, { textAlign: textAlignment }]}>{t('auth.joinTagline', 'Join PocketFix — connect with skilled service providers')}</Text>
        </View>

        {/* Form Card */}
        <View style={styles.card}>
          <AppInput
            label={t('auth.fullName', 'Full Name')}
            placeholder={t('auth.namePlaceholder', 'e.g. Ali Hassan')}
            value={name}
            onChangeText={setName}
            autoCapitalize="words"
            error={errors.name}
            style={{ textAlign: textAlignment }}
          />
          <AppInput
            label={t('auth.phoneOrEmail', 'Phone or Email')}
            placeholder={t('auth.phonePlaceholder', 'e.g. 0300-1234567 or ali@email.com')}
            value={phoneOrEmail}
            onChangeText={setPhoneOrEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            error={errors.phoneOrEmail}
            style={{ textAlign: textAlignment }}
          />
          <AppInput
            label={t('auth.password', 'Password')}
            placeholder={t('auth.passwordPlaceholder', 'Min. 6 characters')}
            value={password}
            onChangeText={setPassword}
            isPassword
            error={errors.password}
            hint={t('auth.passwordHint', "You'll use this to log in next time")}
            style={{ textAlign: textAlignment }}
          />

          <AppButton
            label={t('auth.createAccountVerify', 'Create Account & Verify')}
            onPress={handleCreate}
            loading={loading}
          />
        </View>

        {/* Benefits */}
        <View style={styles.benefits}>
          {[
            { icon: '⚡', text: t('auth.benefitAi', 'AI-powered service matching in seconds') },
            { icon: '🔒', text: t('auth.benefitVerified', 'Verified and background-checked providers') },
            { icon: '📍', text: t('auth.benefitTracking', 'Real-time job tracking') },
          ].map((b) => (
            <View key={b.text} style={[styles.benefitRow, isUrdu && { flexDirection: 'row-reverse' }]}>
              <Text style={[styles.benefitIcon, isUrdu ? { marginLeft: 12, marginRight: 0 } : { marginRight: 12 }]}>{b.icon}</Text>
              <Text style={[styles.benefitText, { textAlign: textAlignment }]}>{b.text}</Text>
            </View>
          ))}
        </View>

        <View style={[styles.footer, isUrdu && { flexDirection: 'row-reverse' }]}>
          <Text style={styles.footerText}>{t('auth.alreadyHaveAccount', 'Already have an account?')} </Text>
          <TouchableOpacity onPress={() => navigation.navigate('Login')}>
            <Text style={styles.footerLink}>{t('auth.signIn', 'Sign In')}</Text>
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
