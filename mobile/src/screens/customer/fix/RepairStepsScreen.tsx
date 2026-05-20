import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  Animated, Alert, ActivityIndicator, Image,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { doc, collection, onSnapshot } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { db, functions as fbFunctions } from '../../../lib/firebase';
import { useAuthStore } from '../../../store/authStore';
import { Colors, Spacing, Radius, Shadows, Typography } from '../../../theme/tokens';

type StepStatus = 'locked' | 'active' | 'submitted' | 'approved' | 'needs_correction';

const STATUS_CONFIG: Record<StepStatus, { icon: string; color: string; bg: string }> = {
  locked: { icon: '🔒', color: Colors.textMuted, bg: Colors.bg },
  active: { icon: '▶', color: Colors.primary, bg: Colors.primaryBg },
  submitted: { icon: '⏳', color: Colors.warning, bg: Colors.warningBg },
  approved: { icon: '✅', color: Colors.success, bg: Colors.successBg },
  needs_correction: { icon: '🔄', color: Colors.error, bg: Colors.errorBg },
};

const CATEGORY_TO_SERVICE_MAP: Record<string, string> = {
  plumbing: 'plumbing',
  electrical: 'electrician',
  carpentry: 'carpentry',
  appliance_repair: 'appliances',
  painting: 'painting',
  general: 'general_handyman',
};

export default function RepairStepsScreen({ navigation, route }: any) {
  const insets = useSafeAreaInsets();
  const { user } = useAuthStore();
  const { sessionId, safetyMode: routeSafetyMode } = route.params || {};

  const [session, setSession] = useState<any>(null);
  const [steps, setSteps] = useState<any[]>([]);
  const [safetyMode, setSafetyMode] = useState<string>(routeSafetyMode || 'CAUTION_DIY');
  const [verifying, setVerifying] = useState(false);
  const [currentActiveStep, setCurrentActiveStep] = useState(1);
  const [proofImages, setProofImages] = useState<Record<number, { uri: string; base64: string }>>({});

  // Anti-Spam States
  const [retries, setRetries] = useState<Record<number, number>>({});
  const [cooldownActive, setCooldownActive] = useState(false);
  const [cooldownSeconds, setCooldownSeconds] = useState(0);

  const progressAnim = useRef(new Animated.Value(0)).current;

  // Cooldown Countdown Interval
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (cooldownActive && cooldownSeconds > 0) {
      timer = setInterval(() => {
        setCooldownSeconds(prev => {
          if (prev <= 1) {
            setCooldownActive(false);
            // Reset retries for current step on cooldown completion
            setRetries(prevRetries => ({ ...prevRetries, [currentActiveStep]: 0 }));
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [cooldownActive, cooldownSeconds, currentActiveStep]);

  useEffect(() => {
    if (!sessionId) return;

    // Listen to session
    const sessionUnsub = onSnapshot(doc(db, 'repairSessions', sessionId), (snap) => {
      if (snap.exists()) {
        const data = snap.data();
        setSession(data);
        setSafetyMode(data.safetyMode || routeSafetyMode || 'CAUTION_DIY');
        setCurrentActiveStep(data.currentStep || 1);

        // Animate progress bar
        const progressRatio = ((data.currentStep || 1) - 1) / (data.totalSteps || 1);
        Animated.spring(progressAnim, { toValue: progressRatio, friction: 8, useNativeDriver: false }).start();

        // Check completion states
        if (data.status === 'awaiting_after_image') {
          navigation.navigate('RepairCompletion', { sessionId, sessionData: data });
        } else if (data.status === 'stopped_unsafe') {
          Alert.alert(
            '🚨 Safety Stop',
            'AI detected a safety hazard in this session. This repair session has been stopped. Please contact a professional.',
            [{ text: 'OK', onPress: () => navigation.goBack() }]
          );
        }
      }
    }, (err) => console.warn('[RepairSteps] Session listener error:', err));

    // Listen to steps subcollection
    const stepsUnsub = onSnapshot(
      collection(db, 'repairSessions', sessionId, 'steps'),
      (snap) => {
        const stepsData = snap.docs
          .map(d => ({ id: d.id, ...d.data() }))
          .sort((a: any, b: any) => a.stepNumber - b.stepNumber);
        setSteps(stepsData);
      },
      (err) => console.warn('[RepairSteps] Steps listener error:', err)
    );

    return () => {
      sessionUnsub();
      stepsUnsub();
    };
  }, [sessionId]);

  const pickProofImage = async (stepNumber: number) => {
    if (cooldownActive) {
      Alert.alert('⏳ Cooldown Active', `Please wait ${cooldownSeconds}s to review instructions and try again.`);
      return;
    }

    try {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) {
        Alert.alert('Permission Required', 'Camera access is needed for proof photos.');
        return;
      }

      Alert.alert(
        'Proof Photo',
        'Choose how to provide your proof image',
        [
          {
            text: '📷 Take Photo',
            onPress: async () => {
              const result = await ImagePicker.launchCameraAsync({
                mediaTypes: 'Images' as any,
                quality: 0.6,
                base64: true,
                allowsEditing: true,
                aspect: [4, 3],
              });
              if (!result.canceled && result.assets[0]) {
                const asset = result.assets[0];
                setProofImages(prev => ({
                  ...prev,
                  [stepNumber]: { uri: asset.uri, base64: asset.base64 || '' }
                }));
              }
            }
          },
          {
            text: '🖼️ From Gallery',
            onPress: async () => {
              const result = await ImagePicker.launchImageLibraryAsync({
                mediaTypes: 'Images' as any,
                quality: 0.6,
                base64: true,
                allowsEditing: true,
                aspect: [4, 3],
              });
              if (!result.canceled && result.assets[0]) {
                const asset = result.assets[0];
                setProofImages(prev => ({
                  ...prev,
                  [stepNumber]: { uri: asset.uri, base64: asset.base64 || '' }
                }));
              }
            }
          },
          { text: 'Cancel', style: 'cancel' }
        ]
      );
    } catch (err) {
      console.warn('[RepairSteps] Image picker error:', err);
    }
  };

  const submitProof = async (step: any) => {
    if (cooldownActive) {
      Alert.alert('⏳ Cooldown Active', `Please wait ${cooldownSeconds}s to review instructions.`);
      return;
    }

    const proof = proofImages[step.stepNumber];
    if (!proof?.base64) {
      Alert.alert('Required', 'Please select or capture a proof photo first.');
      return;
    }

    // 1. Quality Safeguard: checking base64 payload size
    if (proof.base64.length < 15000) {
      Alert.alert('⚠️ Photo Rejected', 'The photo uploaded is blurry or too small. Please take a clear, detailed photo of the completed step.');
      return;
    }

    // 2. Anti-Spam: duplicate checking
    const isDuplicate = Object.entries(proofImages).some(([sNum, img]) => {
      return parseInt(sNum) !== step.stepNumber && img.base64 === proof.base64;
    });

    if (isDuplicate) {
      Alert.alert('⚠️ Duplicate Detected', 'You cannot reuse the same photo across different steps. Please capture your actual progress.');
      return;
    }

    setVerifying(true);

    try {
      const verifyRepairStep = httpsCallable(fbFunctions, 'verifyRepairStep');
      const result: any = await verifyRepairStep({
        sessionId,
        stepNumber: step.stepNumber,
        proofImageBase64: proof.base64,
        mimeType: 'image/jpeg',
        userId: user?.uid,
        language: session?.language || 'en',
      });

      if (result.data.stopSession) {
        Alert.alert('🚨 Safety Alert', result.data.safetyWarning || 'Safety risk detected. Session stopped.');
      } else if (result.data.approved) {
        // Success: Reset retries for this step
        setRetries(prev => ({ ...prev, [step.stepNumber]: 0 }));
        if (result.data.isLastStep) {
          // Will navigate automatically via session listener
        } else {
          Alert.alert('✅ Step Approved!', result.data.feedback, [{ text: 'Continue' }]);
        }
      } else {
        // Verification failed
        const currentRetries = (retries[step.stepNumber] || 0) + 1;
        setRetries(prev => ({ ...prev, [step.stepNumber]: currentRetries }));

        if (currentRetries >= 3) {
          setCooldownActive(true);
          setCooldownSeconds(30);
          Alert.alert(
            '⏳ Cooldown Activated',
            'AI verification failed 3 times. Verification locked for 30s so you can review instructions and correct your repair.',
            [{ text: 'I Understand' }]
          );
        } else {
          Alert.alert(
            '🔄 Needs Correction (Attempt ' + currentRetries + '/3)',
            result.data.feedback || 'The AI could not verify the expected outcome. Please review instructions and try again.',
            [{ text: 'OK' }]
          );
        }
      }
    } catch (err: any) {
      console.error('[RepairSteps] Verify error:', err);
      Alert.alert('Verification Failed', 'Could not verify your step. Please try again.\n' + (err.message || ''));
    } finally {
      setVerifying(false);
    }
  };

  const bookProfessional = () => {
    const serviceType = CATEGORY_TO_SERVICE_MAP[session?.category] || 'general_handyman';
    const approvedStepTitles = steps.filter(s => s.status === 'approved').map(s => `Step ${s.stepNumber}: ${s.title}`);
    const failedStepTitles = steps.filter(s => s.status === 'needs_correction').map(s => `Step ${s.stepNumber}: ${s.title}`);

    const intent = {
      service: serviceType,
      urgency: session?.riskLevel === 'high',
      description: `Escalated mid-repair session. Complete steps: ${approvedStepTitles.length}/${session?.totalSteps || 6}. Failed steps: ${failedStepTitles.join(', ') || 'None'}. Problem: ${session?.diagnosis?.issueTitle || 'Home Repair'}.`,
      escalationContext: {
        sessionId: sessionId || '',
        title: session?.diagnosis?.issueTitle || 'Home Repair',
        category: session?.category || 'general',
        riskLevel: session?.riskLevel || 'medium',
        difficulty: session?.difficulty || 'medium',
        diagnosis: session?.diagnosis?.description || '',
        safetyPrecautions: session?.diagnosis?.safetyPrecautions || [],
        requiredTools: session?.diagnosis?.requiredTools || [],
        completedSteps: approvedStepTitles,
        failedSteps: failedStepTitles,
        beforeImage: session?.beforeImageUrl || '',
        currentStepIndex: currentActiveStep,
      }
    };
    navigation.navigate('ExploreTab', {
      screen: 'Matching',
      params: { intent }
    });
  };

  const progressWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  if (!session) {
    return (
      <View style={[styles.container, { alignItems: 'center', justifyContent: 'center' }]}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={{ color: Colors.textMuted, marginTop: Spacing.md }}>Loading repair session...</Text>
      </View>
    );
  }

  const completedSteps = steps.filter((s: any) => s.status === 'approved').length;
  const totalSteps = session.totalSteps || steps.length;

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Text style={styles.backIcon}>←</Text>
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {session.diagnosis?.issueTitle || 'Repair Guide'}
          </Text>
          <Text style={styles.headerSub}>Step {currentActiveStep} of {totalSteps}</Text>
        </View>
        <View style={{ width: 40 }} />
      </View>

      {/* Progress Bar */}
      <View style={styles.progressSection}>
        <View style={styles.progressTrack}>
          <Animated.View style={[styles.progressFill, { width: progressWidth }]} />
        </View>
        <Text style={styles.progressLabel}>{completedSteps}/{totalSteps} steps complete</Text>
      </View>

      {/* Safety Mode Banner */}
      {safetyMode === 'PROFESSIONAL_ONLY' && (
        <View style={styles.proOnlyBanner}>
          <Text style={styles.proOnlyBannerText}>🚨 Emergency Safety Steps — Contact a Professional Immediately</Text>
        </View>
      )}
      {safetyMode === 'LIMITED_DIY' && (
        <View style={styles.limitedBanner}>
          <Text style={styles.limitedBannerText}>🔍 Safe Inspection Guide — Non-invasive steps only. Book a pro for full repair.</Text>
        </View>
      )}
      {safetyMode === 'CAUTION_DIY' && (
        <View style={styles.cautionBanner}>
          <Text style={styles.cautionBannerText}>⚠️ Caution Mode — Follow all safety notes carefully on each step.</Text>
        </View>
      )}

      {/* Professional Escalation Banner */}
      <View style={styles.escalateBanner}>
        <View style={{ flex: 1 }}>
          <Text style={styles.escalateTitle}>Stuck or Unsafe?</Text>
          <Text style={styles.escalateSub}>Escalate immediately to a vetted technician with all AI logs prefilled.</Text>
        </View>
        <TouchableOpacity style={styles.escalateBannerBtn} onPress={bookProfessional}>
          <Text style={styles.escalateBannerBtnText}>Book Pro 🚀</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={{ paddingBottom: 140 }}
        showsVerticalScrollIndicator={false}
      >
        {steps.map((step: any) => {
          const statusCfg = STATUS_CONFIG[step.status as StepStatus] || STATUS_CONFIG.locked;
          const isActive = step.status === 'active' || step.status === 'needs_correction';
          const proof = proofImages[step.stepNumber];
          const isCurrentCooldown = cooldownActive && currentActiveStep === step.stepNumber;

          return (
            <View
              key={step.id}
              style={[
                styles.stepCard,
                isActive && styles.stepCardActive,
                step.status === 'approved' && styles.stepCardApproved,
                step.status === 'needs_correction' && styles.stepCardError,
              ]}
            >
              {/* Step Header */}
              <View style={styles.stepHeader}>
                <View style={[styles.stepNumBadge, { backgroundColor: statusCfg.bg }]}>
                  <Text style={[styles.stepNumText, { color: statusCfg.color }]}>
                    {step.status === 'approved' ? '✓' : step.stepNumber}
                  </Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.stepTitle}>{step.title}</Text>
                  {step.isSafeInspectionStep && (
                    <Text style={styles.inspectionBadge}>🔍 Safe Inspection Step</Text>
                  )}
                  {step.requiresProfessional && (
                    <Text style={styles.proBadge}>👷 Requires Professional</Text>
                  )}
                  {step.status === 'locked' && (
                    <Text style={styles.stepLocked}>Complete previous steps to unlock</Text>
                  )}
                </View>
                <Text style={{ fontSize: 18 }}>{statusCfg.icon}</Text>
              </View>

              {/* Step Content (only visible for active/correction/approved) */}
              {(isActive || step.status === 'approved') && (
                <>
                  <Text style={styles.stepInstruction}>{step.instruction}</Text>

                  {step.safetyNote ? (
                    <View style={styles.safetyNote}>
                      <Text style={styles.safetyNoteIcon}>⚠️</Text>
                      <Text style={styles.safetyNoteText}>{step.safetyNote}</Text>
                    </View>
                  ) : null}

                  <View style={styles.expectedOutcome}>
                    <Text style={styles.expectedLabel}>✓ Expected Outcome:</Text>
                    <Text style={styles.expectedText}>{step.expectedOutcome}</Text>
                  </View>

                  {/* Feedback for corrections */}
                  {step.status === 'needs_correction' && step.feedback && (
                    <View style={styles.feedbackCard}>
                      <Text style={styles.feedbackIcon}>💬</Text>
                      <Text style={styles.feedbackText}>{step.feedback}</Text>
                    </View>
                  )}

                  {/* Approved feedback */}
                  {step.status === 'approved' && step.feedback && (
                    <View style={styles.approvedFeedback}>
                      <Text style={styles.feedbackIcon}>🎉</Text>
                      <Text style={styles.approvedFeedbackText}>{step.feedback}</Text>
                    </View>
                  )}

                  {/* Proof Photo Upload (only for active steps) */}
                  {isActive && (
                    <View style={styles.proofSection}>
                      <Text style={styles.proofLabel}>📸 Upload Proof Photo</Text>
                      {proof ? (
                        <TouchableOpacity onPress={() => pickProofImage(step.stepNumber)} disabled={isCurrentCooldown}>
                          <Image source={{ uri: proof.uri }} style={styles.proofPreview as any} resizeMode="cover" />
                          <Text style={styles.changePhoto}>Tap to change photo</Text>
                        </TouchableOpacity>
                      ) : (
                        <TouchableOpacity
                          style={[styles.proofPickBtn, isCurrentCooldown && { opacity: 0.5 }]}
                          onPress={() => pickProofImage(step.stepNumber)}
                          disabled={isCurrentCooldown}
                        >
                          <Text style={styles.proofPickIcon}>📷</Text>
                          <Text style={styles.proofPickLabel}>Take Proof Photo</Text>
                        </TouchableOpacity>
                      )}

                      <TouchableOpacity
                        style={[
                          styles.submitBtn, 
                          (!proof || verifying || isCurrentCooldown) && styles.submitBtnDisabled
                        ]}
                        onPress={() => submitProof(step)}
                        disabled={!proof || verifying || isCurrentCooldown}
                        activeOpacity={0.85}
                      >
                        {verifying ? (
                          <ActivityIndicator color="#fff" size="small" />
                        ) : isCurrentCooldown ? (
                          <Text style={styles.submitBtnLabel}>
                            ⏳ Locked for {cooldownSeconds}s
                          </Text>
                        ) : (
                          <>
                            <Text style={styles.submitBtnIcon}>🤖</Text>
                            <Text style={styles.submitBtnLabel}>
                              {step.status === 'needs_correction' ? 'Retry with AI Verification' : 'Submit & Verify with AI'}
                            </Text>
                          </>
                        )}
                      </TouchableOpacity>
                    </View>
                  )}
                </>
              )}
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  header: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: Spacing.xl, paddingVertical: Spacing.md,
    backgroundColor: Colors.surface, borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  backBtn: { width: 40, padding: Spacing.xs },
  backIcon: { fontSize: 20, color: Colors.text, fontWeight: '700' },
  headerCenter: { flex: 1, alignItems: 'center' },
  headerTitle: { fontSize: 15, fontWeight: '800', color: Colors.text },
  headerSub: { fontSize: 11, color: Colors.textMuted, fontWeight: '600' },
  progressSection: { padding: Spacing.xl, backgroundColor: Colors.surface, borderBottomWidth: 1, borderBottomColor: Colors.border },
  progressTrack: { height: 8, backgroundColor: Colors.border, borderRadius: Radius.full, overflow: 'hidden', marginBottom: Spacing.xs },
  progressFill: { height: 8, backgroundColor: Colors.primary, borderRadius: Radius.full },
  progressLabel: { fontSize: 11, color: Colors.textMuted, fontWeight: '700', textAlign: 'center' },
  
  // Professional escalation banner
  escalateBanner: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.primaryBg,
    paddingHorizontal: Spacing.xl, paddingVertical: Spacing.md, gap: Spacing.md,
    borderBottomWidth: 1, borderBottomColor: Colors.primaryMuted,
  },
  escalateTitle: { fontSize: 13, fontWeight: '900', color: Colors.primary },
  escalateSub: { fontSize: 11, color: Colors.textSecondary, marginTop: 2, lineHeight: 15 },
  escalateBannerBtn: {
    backgroundColor: Colors.primary, borderRadius: Radius.md, paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md, ...Shadows.glow,
  },
  escalateBannerBtnText: { color: '#FFF', fontSize: 11, fontWeight: '900' },

  scroll: { flex: 1 },
  stepCard: {
    marginHorizontal: Spacing.xl, marginTop: Spacing.md,
    backgroundColor: Colors.surface, borderRadius: Radius.xl,
    padding: Spacing.lg, borderWidth: 1, borderColor: Colors.border, ...Shadows.sm,
  },
  stepCardActive: { borderColor: Colors.primaryMuted, backgroundColor: Colors.primaryBg + '20', ...Shadows.glow },
  stepCardApproved: { borderColor: Colors.success + '50', backgroundColor: Colors.successBg + '30' },
  stepCardError: { borderColor: Colors.error + '50', backgroundColor: Colors.errorBg + '30' },
  stepHeader: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, marginBottom: Spacing.sm },
  stepNumBadge: {
    width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center',
  },
  stepNumText: { fontSize: 13, fontWeight: '900' },
  stepTitle: { fontSize: 14, fontWeight: '800', color: Colors.text },
  stepLocked: { fontSize: 11, color: Colors.textMuted, fontWeight: '500' },
  stepInstruction: { fontSize: 13, color: Colors.textSecondary, lineHeight: 20, marginBottom: Spacing.md },
  safetyNote: {
    flexDirection: 'row', gap: Spacing.sm, backgroundColor: Colors.warningBg,
    borderRadius: Radius.lg, padding: Spacing.sm, marginBottom: Spacing.md,
    borderWidth: 1, borderColor: Colors.warning + '40',
  },
  safetyNoteIcon: { fontSize: 16 },
  safetyNoteText: { flex: 1, fontSize: 12, color: Colors.textSecondary, lineHeight: 16 },
  expectedOutcome: {
    backgroundColor: Colors.bg, borderRadius: Radius.lg, padding: Spacing.md, marginBottom: Spacing.md,
    borderWidth: 1, borderColor: Colors.border,
  },
  expectedLabel: { fontSize: 11, fontWeight: '800', color: Colors.success, marginBottom: 2 },
  expectedText: { fontSize: 12, color: Colors.textSecondary, lineHeight: 17 },
  feedbackCard: {
    flexDirection: 'row', gap: Spacing.sm, backgroundColor: Colors.errorBg,
    borderRadius: Radius.lg, padding: Spacing.md, marginBottom: Spacing.md,
  },
  feedbackIcon: { fontSize: 16 },
  feedbackText: { flex: 1, fontSize: 12, color: Colors.textSecondary, lineHeight: 17 },
  approvedFeedback: {
    flexDirection: 'row', gap: Spacing.sm, backgroundColor: Colors.successBg,
    borderRadius: Radius.lg, padding: Spacing.md, marginBottom: Spacing.sm,
  },
  approvedFeedbackText: { flex: 1, fontSize: 12, color: Colors.success, lineHeight: 17, fontWeight: '700' },
  proofSection: { marginTop: Spacing.sm },
  proofLabel: { fontSize: 13, fontWeight: '800', color: Colors.text, marginBottom: Spacing.sm },
  proofPreview: {
    width: '100%', height: 160, borderRadius: Radius.lg, marginBottom: 4,
  },
  changePhoto: { fontSize: 11, color: Colors.primary, fontWeight: '700', textAlign: 'center', marginBottom: Spacing.md },
  proofPickBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: Spacing.sm, backgroundColor: Colors.bg, borderRadius: Radius.lg,
    paddingVertical: Spacing.lg, borderWidth: 2, borderStyle: 'dashed' as any,
    borderColor: Colors.border, marginBottom: Spacing.md,
  },
  proofPickIcon: { fontSize: 24 },
  proofPickLabel: { fontSize: 14, fontWeight: '700', color: Colors.textMuted },
  submitBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: Spacing.sm, backgroundColor: Colors.primary, borderRadius: Radius.lg,
    paddingVertical: Spacing.md, ...Shadows.glow,
  },
  submitBtnDisabled: { backgroundColor: Colors.textMuted, opacity: 0.5 },
  submitBtnIcon: { fontSize: 18 },
  submitBtnLabel: { fontSize: 14, fontWeight: '800', color: '#fff' },

  // Safety mode banners
  proOnlyBanner: {
    backgroundColor: Colors.errorBg, paddingHorizontal: Spacing.xl, paddingVertical: Spacing.sm,
    borderBottomWidth: 1, borderBottomColor: Colors.error + '40',
  },
  proOnlyBannerText: { fontSize: 12, fontWeight: '800', color: Colors.error, textAlign: 'center' },
  limitedBanner: {
    backgroundColor: '#FFF7ED', paddingHorizontal: Spacing.xl, paddingVertical: Spacing.sm,
    borderBottomWidth: 1, borderBottomColor: '#F9731640',
  },
  limitedBannerText: { fontSize: 12, fontWeight: '800', color: '#F97316', textAlign: 'center' },
  cautionBanner: {
    backgroundColor: Colors.warningBg, paddingHorizontal: Spacing.xl, paddingVertical: Spacing.sm,
    borderBottomWidth: 1, borderBottomColor: Colors.warning + '40',
  },
  cautionBannerText: { fontSize: 12, fontWeight: '800', color: Colors.warning, textAlign: 'center' },

  // Step type badges
  inspectionBadge: { fontSize: 10, fontWeight: '700', color: '#F97316', marginTop: 2 },
  proBadge: { fontSize: 10, fontWeight: '700', color: Colors.error, marginTop: 1 },
});
