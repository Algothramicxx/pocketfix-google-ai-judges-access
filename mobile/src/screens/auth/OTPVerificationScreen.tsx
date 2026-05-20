import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Keyboard,
} from 'react-native';
import AppButton from '../../components/AppButton';
import { useAuthStore } from '../../store/authStore';
import { ENABLE_MOCK_AUTH, MOCK_OTP, DEMO_CUSTOMER } from '../../config/demo';
import { httpsCallable } from 'firebase/functions';
import { functions as firebaseFunctions, auth } from '../../lib/firebase';
import { useTranslation } from 'react-i18next';

const OTP_LENGTH = 6;

export default function OTPVerificationScreen({ navigation, route }: any) {
  const { t, i18n } = useTranslation();
  const isUrdu = i18n.language === 'ur';
  const textAlignment = isUrdu ? 'right' : 'left';

  const { phoneOrEmail = '', name = '', mode = 'login' } = route.params || {};
  const isEmail = phoneOrEmail.includes('@');

  const [otp, setOtp] = useState<string[]>(Array(OTP_LENGTH).fill(''));
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [timer, setTimer] = useState(30);
  const [canResend, setCanResend] = useState(false);
  const [sentOnce, setSentOnce] = useState(false);
  const [demoOtpHint, setDemoOtpHint] = useState(''); // shown when Cloud Fn returns demo:true

  const inputs = useRef<(TextInput | null)[]>([]);
  const { login, createUserDoc, updateUserDoc } = useAuthStore();

  // Auto-send OTP when screen mounts (for email flow)
  useEffect(() => {
    if (isEmail && !ENABLE_MOCK_AUTH) {
      handleSendOTP();
    } else if (ENABLE_MOCK_AUTH && isEmail) {
      // Mock mode: pretend we sent it
      setSentOnce(true);
      startTimer();
    } else {
      setSentOnce(true);
      startTimer();
    }
  }, []);

  const startTimer = () => {
    setTimer(30);
    setCanResend(false);
  };

  useEffect(() => {
    if (timer <= 0) { setCanResend(true); return; }
    const t = setTimeout(() => setTimer((p) => p - 1), 1000);
    return () => clearTimeout(t);
  }, [timer]);

  // ─── Send OTP via Cloud Function ─────────────────────────────────────────
  const handleSendOTP = async () => {
    if (!isEmail) {
      // Phone OTP not yet wired — show demo fallback
      setSentOnce(true);
      startTimer();
      return;
    }
    setSending(true);
    setError('');
    try {
      const sendFn = httpsCallable(firebaseFunctions, 'sendEmailOTP');
      const res = await sendFn({ email: phoneOrEmail }) as any;
      setSentOnce(true);
      startTimer();
      if (res.data?.demo) {
        // Secrets not set — OTP is in Cloud Functions logs, show hint
        setDemoOtpHint(t('auth.secretsNotConfigured', 'Secrets not configured — check Firebase Functions logs for the OTP code.'));
      }
    } catch (e: any) {
      setError(e.message || t('auth.verificationFailed', 'Could not send OTP. Try again.'));
      setSentOnce(true); // allow retry
    } finally {
      setSending(false);
    }
  };

  const handleResend = async () => {
    setOtp(Array(OTP_LENGTH).fill(''));
    setError('');
    setDemoOtpHint('');
    inputs.current[0]?.focus();
    if (ENABLE_MOCK_AUTH) {
      startTimer();
    } else {
      await handleSendOTP();
    }
  };

  // ─── Change handler ────────────────────────────────────────────────────────
  const handleChange = (val: string, idx: number) => {
    if (!/^\d*$/.test(val)) return;
    const next = [...otp];
    next[idx] = val.slice(-1);
    setOtp(next);
    setError('');
    if (val && idx < OTP_LENGTH - 1) inputs.current[idx + 1]?.focus();
    if (!val && idx > 0) inputs.current[idx - 1]?.focus();
  };

  // ─── Verify ───────────────────────────────────────────────────────────────
  const handleVerify = async () => {
    const code = otp.join('');
    if (code.length < OTP_LENGTH) {
      setError(t('auth.verifyDigitsError', 'Please enter all 6 digits'));
      return;
    }
    Keyboard.dismiss();
    setLoading(true);
    setError('');

    try {
      if (ENABLE_MOCK_AUTH) {
        // ── MOCK path ──────────────────────────────────────────────────────
        if (code !== MOCK_OTP) {
          setError(t('auth.wrongDemoCodeError', 'Wrong code. Demo OTP is: 123456'));
          setLoading(false);
          return;
        }
        await new Promise((r) => setTimeout(r, 700));
        await completeAuth();
      } else {
        // ── REAL path — call verifyEmailOTP Cloud Function ─────────────────
        const verifyFn = httpsCallable(firebaseFunctions, 'verifyEmailOTP');
        const res = await verifyFn({ email: phoneOrEmail, otp: code }) as any;
        if (res.data?.valid) {
          await completeAuth();
        } else {
          setError(t('auth.verificationFailed', 'Verification failed. Please try again.'));
        }
      }
    } catch (e: any) {
      // HttpsError message is in e.message
      setError(e.message || t('auth.verificationFailed', 'Verification failed.'));
    } finally {
      setLoading(false);
    }
  };

  // ─── Auth completion ──────────────────────────────────────────────────────
  const completeAuth = async () => {
    const uid = !ENABLE_MOCK_AUTH && auth.currentUser ? auth.currentUser.uid : (mode === 'login' ? DEMO_CUSTOMER.uid : `u_${Date.now()}`);
    
    if (mode === 'login') {
      login({
        uid,
        phone: isEmail ? '' : phoneOrEmail,
        email: isEmail ? phoneOrEmail : '',
        name: name || DEMO_CUSTOMER.name,
        role: null,
        onboardingCompleted: false,
        profileCompleted: false,
        otpVerified: true,
      });
      // App.tsx routing will handle redirect based on profile state
    } else {
      // Signup → go to role selection
      const profile = {
        uid,
        phone: isEmail ? '' : phoneOrEmail,
        email: isEmail ? phoneOrEmail : '',
        name,
        role: null as null,
        onboardingCompleted: false,
        profileCompleted: false,
        otpVerified: true,
      };
      await updateUserDoc(uid, { otpVerified: true });
      login(profile);
    }
  };

  // ─── Render ───────────────────────────────────────────────────────────────
  if (sending) {
    return (
      <View style={[styles.bg, { alignItems: 'center', justifyContent: 'center' }]}>
        <ActivityIndicator size="large" color="#2563EB" />
        <Text style={{ marginTop: 16, color: '#6B7280', fontSize: 15 }}>{t('auth.sendingOtp', 'Sending OTP to {{phoneOrEmail}}…', { phoneOrEmail })}</Text>
      </View>
    );
  }

  return (
    <View style={styles.bg}>
      <TouchableOpacity onPress={() => navigation.goBack()} style={[styles.backBtn, isUrdu && { alignSelf: 'flex-end' }]}>
        <Text style={styles.backText}>← {t('common.back', 'Back')}</Text>
      </TouchableOpacity>

      <View style={styles.content}>
        <View style={styles.iconBox}>
          <Text style={{ fontSize: 40 }}>{isEmail ? '📧' : '💬'}</Text>
        </View>

        <Text style={[styles.title, { textAlign: textAlignment }]}>
          {isEmail ? t('auth.checkEmail', 'Check your email') : t('auth.verifyNumber', 'Verify your number')}
        </Text>
        <Text style={[styles.subtitle, { textAlign: textAlignment }]}>
          {isEmail
            ? t('auth.sentCodeEmail', "We've sent a 6-digit code to")
            : t('auth.sentCodePhone', "Enter the 6-digit code sent to")}
          {'\n'}
          <Text style={styles.phone}>{phoneOrEmail}</Text>
        </Text>

        {/* Method badge */}
        <View style={styles.methodBadge}>
          <Text style={styles.methodText}>
            {isEmail
              ? ENABLE_MOCK_AUTH
                ? t('auth.mockModeBadge', '🔧 Mock Mode — use code: 123456')
                : t('auth.realEmailBadge', '📬 Real email sent via Gmail SMTP')
              : t('auth.smsBadge', '📱 SMS / Phone OTP')}
          </Text>
        </View>

        {/* OTP Boxes */}
        <View style={[styles.otpRow, isUrdu && { flexDirection: 'row-reverse' }]}>
          {otp.map((digit, idx) => (
            <TextInput
              key={idx}
              ref={(r) => { inputs.current[idx] = r; }}
              style={[
                styles.otpBox,
                digit ? styles.otpBoxFilled : null,
                error ? styles.otpBoxError : null,
              ]}
              value={digit}
              onChangeText={(v) => handleChange(v, idx)}
              keyboardType="number-pad"
              maxLength={1}
              textAlign="center"
              autoFocus={idx === 0}
              selectTextOnFocus
            />
          ))}
        </View>

        {error ? <Text style={styles.errorText}>{error}</Text> : null}

        {demoOtpHint ? (
          <View style={styles.demoBanner}>
            <Text style={styles.demoBannerText}>⚠️ {demoOtpHint}</Text>
          </View>
        ) : null}

        <AppButton
          label={t('auth.verifyContinue', 'Verify & Continue')}
          onPress={handleVerify}
          loading={loading}
          disabled={!sentOnce}
          style={{ marginTop: 24, width: '100%' }}
        />

        <View style={styles.resendRow}>
          {canResend ? (
            <TouchableOpacity onPress={handleResend}>
              <Text style={styles.resendLink}>
                {isEmail && !ENABLE_MOCK_AUTH ? t('auth.resendEmail', '📧 Resend Email') : t('auth.resendCode', 'Resend Code')}
              </Text>
            </TouchableOpacity>
          ) : (
            <Text style={styles.timerText}>
              {t('auth.resendIn', 'Resend in {{timer}}s', { timer })}
            </Text>
          )}
        </View>

        <TouchableOpacity
          onPress={() => navigation.navigate('Login')}
          style={{ marginTop: 16 }}
        >
          <Text style={styles.changeText}>
            {isEmail ? t('auth.useDifferentEmail', '✏️ Use a different email') : t('auth.useDifferentNumber', '✏️ Use a different number')}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bg: { flex: 1, backgroundColor: '#F9FAFB', padding: 24, paddingTop: 56 },
  backBtn: { marginBottom: 32 },
  backText: { fontSize: 15, color: '#2563EB', fontWeight: '600' },
  content: { alignItems: 'center' },
  iconBox: {
    width: 80, height: 80, borderRadius: 22,
    backgroundColor: '#EFF6FF',
    alignItems: 'center', justifyContent: 'center', marginBottom: 24,
  },
  title: {
    fontSize: 26, fontWeight: '800', color: '#111827',
    marginBottom: 8, textAlign: 'center',
  },
  subtitle: {
    fontSize: 14, color: '#6B7280', lineHeight: 22,
    textAlign: 'center', marginBottom: 16,
  },
  phone: { fontWeight: '700', color: '#111827' },
  methodBadge: {
    backgroundColor: '#F0FDF4', borderRadius: 20,
    paddingVertical: 6, paddingHorizontal: 14,
    marginBottom: 28,
  },
  methodText: { fontSize: 12, color: '#15803D', fontWeight: '600' },
  otpRow: { flexDirection: 'row', gap: 10, marginBottom: 8 },
  otpBox: {
    width: 48, height: 56, borderRadius: 12,
    borderWidth: 2, borderColor: '#E5E7EB',
    backgroundColor: '#FFF', fontSize: 22, fontWeight: '700', color: '#111827',
  },
  otpBoxFilled: { borderColor: '#2563EB', backgroundColor: '#EFF6FF' },
  otpBoxError: { borderColor: '#DC2626' },
  errorText: {
    fontSize: 13, color: '#DC2626', marginTop: 8, textAlign: 'center', width: '100%',
  },
  demoBanner: {
    backgroundColor: '#FEF3C7', borderRadius: 10,
    paddingVertical: 10, paddingHorizontal: 14,
    marginTop: 12, width: '100%',
  },
  demoBannerText: { fontSize: 12, color: '#92400E', textAlign: 'center' },
  resendRow: { marginTop: 20, alignItems: 'center' },
  resendLink: { fontSize: 14, color: '#2563EB', fontWeight: '700' },
  timerText: { fontSize: 14, color: '#9CA3AF' },
  changeText: { fontSize: 13, color: '#6B7280' },
});
