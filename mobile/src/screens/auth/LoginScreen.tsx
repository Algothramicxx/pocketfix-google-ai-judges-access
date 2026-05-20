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
import { useAuthStore } from '../../store/authStore';
import { ENABLE_MOCK_AUTH, DEMO_CUSTOMER } from '../../config/demo';
import { auth } from '../../lib/firebase';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { useTranslation } from 'react-i18next';

export default function LoginScreen({ navigation }: any) {
  const { t, i18n } = useTranslation();
  const isUrdu = i18n.language === 'ur';
  const textAlignment = isUrdu ? 'right' : 'left';

  const [phoneOrEmail, setPhoneOrEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<{ phone?: string; password?: string }>({});
  const login = useAuthStore((s) => s.login);

  const validate = () => {
    const e: typeof errors = {};
    if (!phoneOrEmail.trim()) e.phone = t('auth.phoneRequired', 'Phone or email is required');
    if (!password.trim()) e.password = t('auth.passwordRequired', 'Password is required');
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleLogin = async () => {
    Keyboard.dismiss();
    if (!validate()) return;
    setLoading(true);
    try {
      if (ENABLE_MOCK_AUTH) {
        // Demo shortcut — instant login as customer
        await new Promise((r) => setTimeout(r, 800));
        navigation.navigate('OTPVerification', {
          phoneOrEmail,
          mode: 'login',
        });
      } else {
        await signInWithEmailAndPassword(auth, phoneOrEmail, password);
        // onAuthStateChanged in App.tsx will handle redirect
      }
    } catch (e: any) {
      Alert.alert(t('auth.loginFailed', 'Login Failed'), e.message || t('errors.somethingWentWrong', 'Something went wrong'));
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = (role: 'customer' | 'provider') => {
    const demo = role === 'customer' ? DEMO_CUSTOMER : { uid: 'p_1', phone: '+923009876543', name: 'Ali AC Services', email: '' };
    login({
      uid: demo.uid,
      phone: demo.phone,
      name: demo.name,
      email: demo.email,
      role,
      onboardingCompleted: true,
      profileCompleted: true,
    });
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
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.logoBox}>
            <Text style={styles.logoIcon}>🔧</Text>
          </View>
          <Text style={styles.appName}>PocketFix</Text>
          <Text style={styles.tagline}>{t('auth.tagline', 'Your AI Service Partner')}</Text>
        </View>

        {/* Card */}
        <View style={styles.card}>
          <Text style={[styles.cardTitle, { textAlign: textAlignment }]}>{t('auth.welcomeBack', 'Welcome back')}</Text>
          <Text style={[styles.cardSubtitle, { textAlign: textAlignment }]}>{t('auth.signInToContinue', 'Sign in to continue')}</Text>

          <AppInput
            label={t('auth.phoneOrEmail', 'Phone or Email')}
            placeholder={t('auth.phonePlaceholder', 'e.g. 0300-1234567 or ali@email.com')}
            value={phoneOrEmail}
            onChangeText={setPhoneOrEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            error={errors.phone}
          />
          <AppInput
            label={t('auth.password', 'Password')}
            placeholder={t('auth.enterPassword', 'Enter password')}
            value={password}
            onChangeText={setPassword}
            isPassword
            error={errors.password}
          />

          <TouchableOpacity
            onPress={() => navigation.navigate('ForgotPassword')}
            style={[styles.forgotBtn, isUrdu && { alignSelf: 'flex-start' }]}
          >
            <Text style={styles.forgotText}>{t('auth.forgotPassword', 'Forgot Password?')}</Text>
          </TouchableOpacity>

          <AppButton label={t('auth.signIn', 'Sign In')} onPress={handleLogin} loading={loading} />

          <View style={styles.divider}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>{t('auth.or', 'OR')}</Text>
            <View style={styles.dividerLine} />
          </View>

          {/* Demo shortcuts */}
          <Text style={styles.demoLabel}>{t('auth.demoMode', '⚡ Demo Mode — Quick Entry')}</Text>
          <View style={[styles.demoRow, isUrdu && { flexDirection: 'row-reverse' }]}>
            <TouchableOpacity
              style={[styles.demoCard, styles.demoCustomer]}
              onPress={() => handleDemoLogin('customer')}
            >
              <Text style={styles.demoCardIcon}>👤</Text>
              <Text style={styles.demoCardTitle}>{t('auth.customer', 'Customer')}</Text>
              <Text style={styles.demoCardSub}>{t('auth.requestServices', 'Request services')}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.demoCard, styles.demoProvider]}
              onPress={() => handleDemoLogin('provider')}
            >
              <Text style={styles.demoCardIcon}>🔧</Text>
              <Text style={styles.demoCardTitle}>{t('auth.provider', 'Provider')}</Text>
              <Text style={styles.demoCardSub}>{t('auth.acceptJobs', 'Accept jobs')}</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Footer */}
        <View style={[styles.footer, isUrdu && { flexDirection: 'row-reverse' }]}>
          <Text style={styles.footerText}>{t('auth.noAccount', "Don't have an account? ")}</Text>
          <TouchableOpacity onPress={() => navigation.navigate('CreateAccount')}>
            <Text style={styles.footerLink}>{t('auth.createAccount', 'Create Account')}</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  bg: { flex: 1, backgroundColor: '#F9FAFB' },
  container: { flexGrow: 1, padding: 24, paddingTop: 60 },
  header: { alignItems: 'center', marginBottom: 32 },
  logoBox: {
    width: 72,
    height: 72,
    borderRadius: 20,
    backgroundColor: '#2563EB',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    shadowColor: '#2563EB',
    shadowOpacity: 0.4,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  logoIcon: { fontSize: 32 },
  appName: { fontSize: 28, fontWeight: '800', color: '#111827', letterSpacing: -0.5 },
  tagline: { fontSize: 14, color: '#6B7280', marginTop: 4 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 24,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
    marginBottom: 24,
  },
  cardTitle: { fontSize: 22, fontWeight: '700', color: '#111827', marginBottom: 4 },
  cardSubtitle: { fontSize: 14, color: '#6B7280', marginBottom: 24 },
  forgotBtn: { alignSelf: 'flex-end', marginBottom: 20, marginTop: -8 },
  forgotText: { fontSize: 13, color: '#2563EB', fontWeight: '600' },
  divider: { flexDirection: 'row', alignItems: 'center', marginVertical: 20 },
  dividerLine: { flex: 1, height: 1, backgroundColor: '#E5E7EB' },
  dividerText: { fontSize: 12, color: '#9CA3AF', marginHorizontal: 12, fontWeight: '600' },
  demoLabel: { fontSize: 12, color: '#6B7280', textAlign: 'center', marginBottom: 12 },
  demoRow: { flexDirection: 'row', gap: 12 },
  demoCard: {
    flex: 1,
    borderRadius: 14,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1.5,
  },
  demoCustomer: { backgroundColor: '#EFF6FF', borderColor: '#BFDBFE' },
  demoProvider: { backgroundColor: '#F0FDF4', borderColor: '#BBF7D0' },
  demoCardIcon: { fontSize: 24, marginBottom: 6 },
  demoCardTitle: { fontSize: 14, fontWeight: '700', color: '#111827' },
  demoCardSub: { fontSize: 11, color: '#6B7280', marginTop: 2 },
  footer: { flexDirection: 'row', justifyContent: 'center', paddingBottom: 24 },
  footerText: { color: '#6B7280', fontSize: 14 },
  footerLink: { color: '#2563EB', fontWeight: '700', fontSize: 14 },
});
