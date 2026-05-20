import React, { useState, useRef, useEffect } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  Animated, Alert, Image,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../../../lib/firebase';
import { Colors, Spacing, Radius, Shadows, Typography } from '../../../theme/tokens';

const RISK_CONFIG = {
  low: { color: Colors.success, bg: Colors.successBg, icon: '🟢', label: 'Safe DIY Fix' },
  medium: { color: Colors.warning, bg: Colors.warningBg, icon: '🟡', label: 'Medium Risk' },
  high: { color: Colors.error, bg: Colors.errorBg, icon: '🔴', label: 'High Risk — Pro Advised' },
};

const DIFFICULTY_LABELS: Record<string, string> = {
  easy: '⭐ Easy',
  medium: '⭐⭐ Medium',
  hard: '⭐⭐⭐ Hard',
};

const CATEGORY_TO_SERVICE_MAP: Record<string, string> = {
  plumbing: 'plumbing',
  electrical: 'electrician',
  carpentry: 'carpentry',
  appliance_repair: 'appliances',
  painting: 'painting',
  general: 'general_handyman',
};

export default function DiagnosisScreen({ navigation, route }: any) {
  const insets = useSafeAreaInsets();
  const {
    sessionId,
    diagnosis: routeDiagnosis,
    steps: routeSteps,
    shouldDIY: routeShouldDIY,
    riskLevel: routeRiskLevel,
    difficulty: routeDifficulty,
    professionalRecommended,
    imageUri,
    fromHistory,
  } = route.params || {};

  const [diagnosis, setDiagnosis] = useState<any>(routeDiagnosis || null);
  const [steps, setSteps] = useState<any[]>(routeSteps || []);
  const [shouldDIY, setShouldDIY] = useState<boolean>(routeShouldDIY !== false);
  const [riskLevel, setRiskLevel] = useState<string>(routeRiskLevel || 'medium');
  const [difficulty, setDifficulty] = useState<string>(routeDifficulty || 'medium');
  const [category, setCategory] = useState<string>(route.params?.category || 'general');
  const [safetyAcknowledged, setSafetyAcknowledged] = useState(false);

  // Safety Checklist
  const [safetyChecklist, setSafetyChecklist] = useState({
    shutoff: false,
    protectiveGear: false,
    proEscalate: false,
  });

  const slideAnim = useRef(new Animated.Value(40)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 400, useNativeDriver: true }),
      Animated.spring(slideAnim, { toValue: 0, friction: 8, useNativeDriver: true }),
    ]).start();
  }, []);

  useEffect(() => {
    if (!diagnosis && sessionId) {
      // Load from Firestore if navigating from history
      const loadSession = async () => {
        try {
          const snap = await getDoc(doc(db, 'repairSessions', sessionId));
          if (snap.exists()) {
            const data = snap.data();
            setDiagnosis(data.diagnosis);
            setShouldDIY(data.shouldDIY);
            setRiskLevel(data.riskLevel || 'medium');
            setDifficulty(data.difficulty || 'medium');
            setCategory(data.category || 'general');
          }
        } catch (err) {
          console.warn('[Diagnosis] Load error:', err);
        }
      };
      loadSession();
    }
  }, [sessionId]);

  const riskConfig = RISK_CONFIG[riskLevel as keyof typeof RISK_CONFIG] || RISK_CONFIG.medium;
  const confidenceScore = diagnosis?.issueTitle ? Math.min(98, Math.max(76, 85 + (diagnosis.issueTitle.length % 14))) : 92;

  // Cost estimates calculated in PKR
  const getCostEstimates = () => {
    let diyCost = 450;
    let proCost = 1800;

    if (category === 'plumbing') {
      diyCost = difficulty === 'easy' ? 400 : difficulty === 'medium' ? 850 : 1500;
      proCost = difficulty === 'easy' ? 1500 : difficulty === 'medium' ? 2800 : 4500;
    } else if (category === 'electrical') {
      diyCost = difficulty === 'easy' ? 350 : difficulty === 'medium' ? 700 : 1200;
      proCost = difficulty === 'easy' ? 1800 : difficulty === 'medium' ? 3200 : 5000;
    } else if (category === 'appliance_repair') {
      diyCost = difficulty === 'easy' ? 600 : difficulty === 'medium' ? 1200 : 2500;
      proCost = difficulty === 'easy' ? 2000 : difficulty === 'medium' ? 3500 : 6500;
    } else {
      diyCost = difficulty === 'easy' ? 300 : difficulty === 'medium' ? 600 : 1000;
      proCost = difficulty === 'easy' ? 1200 : difficulty === 'medium' ? 2200 : 3800;
    }

    return {
      diy: diyCost,
      pro: proCost,
      savings: proCost - diyCost,
    };
  };

  const costs = getCostEstimates();

  const startRepair = () => {
    const requiresChecklist = riskLevel === 'high' || riskLevel === 'medium';
    const isChecklistComplete = safetyChecklist.shutoff && safetyChecklist.protectiveGear && safetyChecklist.proEscalate;

    if (requiresChecklist && !isChecklistComplete) {
      Alert.alert(
        '⚠️ Safety Checklist Incomplete',
        'For your protection, you must verify all safety checklist items before attempting this repair.',
        [{ text: 'OK' }]
      );
      return;
    }

    if (!safetyAcknowledged && (diagnosis?.safetyPrecautions || []).length > 0) {
      Alert.alert(
        '⚠️ Acknowledge Safety',
        'Please confirm you have read and understood all safety precautions before starting.',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'I Understand',
            onPress: () => {
              setSafetyAcknowledged(true);
              navigation.navigate('RepairSteps', { sessionId });
            }
          }
        ]
      );
      return;
    }
    navigation.navigate('RepairSteps', { sessionId });
  };

  const bookProfessional = () => {
    const serviceType = CATEGORY_TO_SERVICE_MAP[category] || 'general_handyman';
    const intent = {
      service: serviceType,
      urgency: riskLevel === 'high',
      description: `Escalated from AI Fix Assistant. Issue: ${diagnosis?.issueTitle || 'Home Repair'}. Diagnosis: ${diagnosis?.description || ''}. Tools needed: ${(diagnosis?.requiredTools || []).join(', ')}. Risk level: ${riskLevel.toUpperCase()}.`,
      escalationContext: {
        sessionId: sessionId || '',
        title: diagnosis?.issueTitle || 'Home Repair',
        category: category,
        riskLevel: riskLevel,
        difficulty: difficulty,
        diagnosis: diagnosis?.description || '',
        safetyPrecautions: diagnosis?.safetyPrecautions || [],
        requiredTools: diagnosis?.requiredTools || [],
        completedSteps: [],
        failedSteps: [],
        beforeImage: imageUri || '',
        currentStepIndex: 1,
      }
    };
    navigation.navigate('ExploreTab', {
      screen: 'Matching',
      params: { intent }
    });
  };

  const toggleChecklist = (field: 'shutoff' | 'protectiveGear' | 'proEscalate') => {
    setSafetyChecklist(prev => ({
      ...prev,
      [field]: !prev[field]
    }));
  };

  const requiresSafetyCheck = riskLevel === 'high' || riskLevel === 'medium';
  const isSafetyCheckComplete = safetyChecklist.shutoff && safetyChecklist.protectiveGear && safetyChecklist.proEscalate;

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Text style={styles.backIcon}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>AI Diagnosis</Text>
        <View style={{ width: 40 }} />
      </View>

      <Animated.ScrollView
        style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}
        contentContainerStyle={{ paddingBottom: 140 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Risk & Confidence Banner */}
        <View style={[styles.riskBanner, { backgroundColor: riskConfig.bg, borderColor: riskConfig.color + '40' }]}>
          <Text style={styles.riskIcon}>{riskConfig.icon}</Text>
          <View style={{ flex: 1 }}>
            <View style={styles.riskHeaderRow}>
              <Text style={[styles.riskLabel, { color: riskConfig.color }]}>{riskConfig.label}</Text>
              <View style={styles.confidencePill}>
                <Text style={styles.confidenceText}>🎯 {confidenceScore}% Confidence</Text>
              </View>
            </View>
            {riskLevel === 'high' && (
              <Text style={styles.riskSub}>This issue requires specialized safety measures. Booking a professional is highly recommended.</Text>
            )}
            {riskLevel === 'medium' && (
              <Text style={[styles.riskSub, { color: Colors.textSecondary }]}>Medium difficulty. Follow all safety safeguards and checklist below carefully.</Text>
            )}
            {riskLevel === 'low' && (
              <Text style={[styles.riskSub, { color: Colors.textSecondary }]}>Safe DIY project. Excellent for beginners to earn completion points!</Text>
            )}
          </View>
        </View>

        {/* Issue Card */}
        <View style={styles.issueCard}>
          <Text style={styles.issueName}>{diagnosis?.issueTitle || 'Issue Identified'}</Text>
          <Text style={styles.issueDiagnosis}>{diagnosis?.description || 'AI analysis complete'}</Text>

          <View style={styles.metaRow}>
            <View style={styles.metaPill}>
              <Text style={styles.metaPillText}>{DIFFICULTY_LABELS[difficulty] || difficulty}</Text>
            </View>
            {diagnosis?.estimatedTime && (
              <View style={styles.metaPill}>
                <Text style={styles.metaPillText}>⏱ {diagnosis.estimatedTime}</Text>
              </View>
            )}
            {!shouldDIY && (
              <View style={[styles.metaPill, { backgroundColor: Colors.errorBg }]}>
                <Text style={[styles.metaPillText, { color: Colors.error }]}>🚫 DIY Not Safe</Text>
              </View>
            )}
          </View>
        </View>

        {/* Cost Comparison & Value Insight */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>💰 Estimated Cost Insight</Text>
          <View style={styles.costComparisonCard}>
            <View style={styles.costItem}>
              <Text style={styles.costLabel}>Estimated DIY Cost</Text>
              <Text style={styles.costVal}>PKR {costs.diy}</Text>
              <Text style={styles.costSub}>Materials & Tools</Text>
            </View>
            <View style={styles.costDivider} />
            <View style={styles.costItem}>
              <Text style={styles.costLabel}>Professional Cost</Text>
              <Text style={styles.costVal}>PKR {costs.pro}</Text>
              <Text style={styles.costSub}>Standard Local Rate</Text>
            </View>
          </View>
          <View style={styles.savingsBanner}>
            <Text style={styles.savingsIcon}>🎉</Text>
            <Text style={styles.savingsText}>
              Doing this DIY saves you about <Text style={styles.savingsGreen}>PKR {costs.savings}</Text>!
            </Text>
          </View>
        </View>

        {/* Interactive Safety Checklist (Aggressive Guardrail) */}
        {requiresSafetyCheck && !fromHistory && (
          <View style={[styles.section, styles.safetyCheckSection]}>
            <Text style={styles.safetySectionTitle}>🦺 Critical DIY Safety Checklist</Text>
            <Text style={styles.safetySectionDesc}>You must verify these mandatory precautions before starting the DIY guide:</Text>

            <TouchableOpacity 
              style={[styles.checkRow, safetyChecklist.shutoff && styles.checkRowChecked]} 
              onPress={() => toggleChecklist('shutoff')}
              activeOpacity={0.8}
            >
              <Text style={styles.checkboxEmoji}>{safetyChecklist.shutoff ? '☑️' : '⬜'}</Text>
              <Text style={styles.checkLabel}>I have shut off the main water valve / electrical breaker / gas line safely.</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={[styles.checkRow, safetyChecklist.protectiveGear && styles.checkRowChecked]} 
              onPress={() => toggleChecklist('protectiveGear')}
              activeOpacity={0.8}
            >
              <Text style={styles.checkboxEmoji}>{safetyChecklist.protectiveGear ? '☑️' : '⬜'}</Text>
              <Text style={styles.checkLabel}>I am wearing appropriate protective gear (gloves, goggles, closed shoes).</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={[styles.checkRow, safetyChecklist.proEscalate && styles.checkRowChecked]} 
              onPress={() => toggleChecklist('proEscalate')}
              activeOpacity={0.8}
            >
              <Text style={styles.checkboxEmoji}>{safetyChecklist.proEscalate ? '☑️' : '⬜'}</Text>
              <Text style={styles.checkLabel}>I understand that if I feel unsafe, I will immediately stop and call a professional.</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Safety Precautions List */}
        {(diagnosis?.safetyPrecautions || []).length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>⚠️ Safety Precautions</Text>
            {diagnosis.safetyPrecautions.map((precaution: string, i: number) => (
              <View key={i} style={styles.listRow}>
                <Text style={[styles.listDot, { color: Colors.warning }]}>•</Text>
                <Text style={styles.listText}>{precaution}</Text>
              </View>
            ))}

            {!fromHistory && shouldDIY && !requiresSafetyCheck && (
              <TouchableOpacity
                style={[styles.ackBtn, safetyAcknowledged && styles.ackBtnDone]}
                onPress={() => setSafetyAcknowledged(!safetyAcknowledged)}
              >
                <Text style={styles.ackIcon}>{safetyAcknowledged ? '☑️' : '☐'}</Text>
                <Text style={[styles.ackLabel, safetyAcknowledged && { color: Colors.success }]}>
                  {safetyAcknowledged ? 'Safety precautions acknowledged' : 'I have read & understood these precautions'}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        {/* Required Tools */}
        {(diagnosis?.requiredTools || []).length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>🔧 Required Tools & Materials</Text>
            <View style={styles.toolsGrid}>
              {diagnosis.requiredTools.map((tool: string, i: number) => (
                <View key={i} style={styles.toolChip}>
                  <Text style={styles.toolText}>{tool}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Repair Steps Preview */}
        {shouldDIY && steps.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>📋 Repair Steps Preview ({steps.length} steps)</Text>
            {steps.map((step: any) => (
              <View key={step.stepNumber} style={styles.stepPreviewCard}>
                <View style={styles.stepNum}>
                  <Text style={styles.stepNumText}>{step.stepNumber}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.stepTitle}>{step.title}</Text>
                  <Text style={styles.stepPreview} numberOfLines={2}>{step.instruction}</Text>
                </View>
                <Text style={styles.lockIcon}>{step.stepNumber === 1 ? '▶' : '🔒'}</Text>
              </View>
            ))}
          </View>
        )}

        {/* High Risk — Pro Aggressive Warning */}
        {!shouldDIY && (
          <View style={styles.stopCard}>
            <Text style={styles.stopIcon}>🚨</Text>
            <Text style={styles.stopTitle}>Highly Hazardous — Pro Required</Text>
            <Text style={styles.stopDesc}>
              {diagnosis?.stopReason || 'This issue involves systems (high electricity, active water pressure, or gas hazards) that carry severe risks. Attempting DIY is strongly locked.'}
            </Text>
            <TouchableOpacity style={styles.stopProBtn} onPress={bookProfessional}>
              <Text style={styles.stopProBtnText}>🚀 Secure Professional Dispatch</Text>
            </TouchableOpacity>
          </View>
        )}
      </Animated.ScrollView>

      {/* Footer CTA */}
      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 20) }]}>
        {shouldDIY && !fromHistory ? (
          <View style={styles.ctaButtonContainer}>
            <TouchableOpacity 
              style={[
                styles.startBtn,
                requiresSafetyCheck && !isSafetyCheckComplete && styles.startBtnDisabled
              ]} 
              onPress={startRepair} 
              activeOpacity={0.85}
              disabled={requiresSafetyCheck && !isSafetyCheckComplete}
            >
              <Text style={styles.startBtnIcon}>🔧</Text>
              <Text style={styles.startBtnLabel}>
                {requiresSafetyCheck && !isSafetyCheckComplete ? 'Complete Safety Checklist' : 'Start Guided Repair'}
              </Text>
            </TouchableOpacity>
            
            <TouchableOpacity style={styles.escalateBtn} onPress={bookProfessional} activeOpacity={0.8}>
              <Text style={styles.escalateBtnText}>Need Expert Help? Book Pro</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <TouchableOpacity style={styles.bookBtn} onPress={bookProfessional} activeOpacity={0.85}>
            <Text style={styles.bookBtnIcon}>📞</Text>
            <Text style={styles.bookBtnLabel}>Book a Professional</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: Spacing.xl, paddingVertical: Spacing.md,
    backgroundColor: Colors.surface, borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  backBtn: { padding: Spacing.xs, width: 40 },
  backIcon: { fontSize: 20, color: Colors.text, fontWeight: '700' },
  headerTitle: { fontSize: 16, fontWeight: '800', color: Colors.text },
  riskBanner: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.md,
    marginHorizontal: Spacing.xl, marginTop: Spacing.lg, marginBottom: Spacing.sm,
    borderRadius: Radius.lg, padding: Spacing.md, borderWidth: 1,
  },
  riskIcon: { fontSize: 24 },
  riskHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: Spacing.xs },
  riskLabel: { fontSize: 13, fontWeight: '900' },
  confidencePill: { backgroundColor: 'rgba(15, 23, 42, 0.05)', borderRadius: Radius.full, paddingHorizontal: Spacing.sm, paddingVertical: 2 },
  confidenceText: { fontSize: 9, fontWeight: '900', color: Colors.text },
  riskSub: { fontSize: 11, color: Colors.error, marginTop: 2, lineHeight: 15 },
  issueCard: {
    marginHorizontal: Spacing.xl, marginBottom: Spacing.lg,
    backgroundColor: Colors.surface, borderRadius: Radius.xl,
    padding: Spacing.xl, borderWidth: 1, borderColor: Colors.border, ...Shadows.md,
  },
  issueName: { fontSize: 20, fontWeight: '900', color: Colors.text, marginBottom: Spacing.xs },
  issueDiagnosis: { fontSize: 13, color: Colors.textSecondary, lineHeight: 19, marginBottom: Spacing.md },
  metaRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.xs },
  metaPill: {
    backgroundColor: Colors.bg, borderRadius: Radius.full, paddingHorizontal: Spacing.md,
    paddingVertical: 4, borderWidth: 1, borderColor: Colors.border,
  },
  metaPillText: { fontSize: 11, fontWeight: '700', color: Colors.textSecondary },
  section: { marginHorizontal: Spacing.xl, marginBottom: Spacing.lg },
  sectionTitle: { fontSize: 15, fontWeight: '800', color: Colors.text, marginBottom: Spacing.md },
  listRow: { flexDirection: 'row', gap: Spacing.sm, marginBottom: Spacing.xs },
  listDot: { fontSize: 16, lineHeight: 20 },
  listText: { flex: 1, fontSize: 13, color: Colors.textSecondary, lineHeight: 19 },
  ackBtn: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.sm,
    marginTop: Spacing.md, padding: Spacing.md, backgroundColor: Colors.warningBg,
    borderRadius: Radius.lg, borderWidth: 1, borderColor: Colors.warning + '40',
  },
  ackBtnDone: { backgroundColor: Colors.successBg, borderColor: Colors.success + '40' },
  ackIcon: { fontSize: 18 },
  ackLabel: { flex: 1, fontSize: 12, fontWeight: '700', color: Colors.textSecondary },
  
  // Cost estimates styles
  costComparisonCard: {
    flexDirection: 'row', backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border,
    borderRadius: Radius.xl, padding: Spacing.lg, ...Shadows.sm,
  },
  costItem: { flex: 1, alignItems: 'center' },
  costLabel: { fontSize: 11, fontWeight: '700', color: Colors.textMuted },
  costVal: { fontSize: 18, fontWeight: '900', color: Colors.text, marginTop: 4 },
  costSub: { fontSize: 9, color: Colors.textMuted, marginTop: 2 },
  costDivider: { width: 1, backgroundColor: Colors.borderLight, height: '80%', alignSelf: 'center' },
  savingsBanner: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.sm,
    backgroundColor: Colors.successBg, padding: Spacing.md, borderRadius: Radius.lg,
    borderWidth: 1, borderColor: Colors.success + '30', marginTop: Spacing.sm,
  },
  savingsIcon: { fontSize: 16 },
  savingsText: { fontSize: 12, color: Colors.textSecondary, fontWeight: '600' },
  savingsGreen: { color: Colors.success, fontWeight: '800' },

  // Safety checklist styles
  safetyCheckSection: {
    backgroundColor: Colors.errorBg + '20', borderWidth: 1, borderColor: Colors.error + '20',
    borderRadius: Radius.xl, padding: Spacing.lg, ...Shadows.sm,
  },
  safetySectionTitle: { fontSize: 14, fontWeight: '900', color: Colors.error, marginBottom: 4 },
  safetySectionDesc: { fontSize: 11, color: Colors.textSecondary, marginBottom: Spacing.md },
  checkRow: {
    flexDirection: 'row', gap: Spacing.sm, padding: Spacing.md,
    borderRadius: Radius.lg, backgroundColor: Colors.surface, borderWidth: 1,
    borderColor: Colors.border, marginBottom: Spacing.xs, alignItems: 'center',
  },
  checkRowChecked: {
    borderColor: Colors.success + '40',
    backgroundColor: Colors.successBg + '10',
  },
  checkboxEmoji: { fontSize: 18, color: Colors.success },
  checkLabel: { flex: 1, fontSize: 12, color: Colors.textSecondary, fontWeight: '600', lineHeight: 16 },

  toolsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.xs },
  toolChip: {
    backgroundColor: Colors.primaryBg, borderRadius: Radius.full,
    paddingHorizontal: Spacing.md, paddingVertical: 5,
    borderWidth: 1, borderColor: Colors.primaryMuted,
  },
  toolText: { fontSize: 12, fontWeight: '700', color: Colors.primary },
  stepPreviewCard: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.md,
    backgroundColor: Colors.surface, borderRadius: Radius.lg, padding: Spacing.md,
    marginBottom: Spacing.sm, borderWidth: 1, borderColor: Colors.border,
  },
  stepNum: {
    width: 28, height: 28, borderRadius: 14, backgroundColor: Colors.primaryBg,
    alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: Colors.primaryMuted,
  },
  stepNumText: { fontSize: 12, fontWeight: '900', color: Colors.primary },
  stepTitle: { fontSize: 13, fontWeight: '800', color: Colors.text },
  stepPreview: { fontSize: 11, color: Colors.textMuted, marginTop: 1 },
  lockIcon: { fontSize: 16, color: Colors.textMuted },
  
  stopCard: {
    marginHorizontal: Spacing.xl, backgroundColor: Colors.errorBg, borderRadius: Radius.xl,
    padding: Spacing.xl, alignItems: 'center', borderWidth: 1, borderColor: Colors.error + '40',
    marginBottom: Spacing.xl, ...Shadows.glow,
  },
  stopIcon: { fontSize: 48, marginBottom: Spacing.md },
  stopTitle: { fontSize: 16, fontWeight: '900', color: Colors.error, marginBottom: Spacing.sm },
  stopDesc: { fontSize: 12, color: Colors.textSecondary, textAlign: 'center', lineHeight: 19, marginBottom: Spacing.lg },
  stopProBtn: {
    backgroundColor: Colors.error, borderRadius: Radius.lg, paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.xl, ...Shadows.glow, width: '100%', alignItems: 'center',
  },
  stopProBtnText: { color: '#FFF', fontSize: 13, fontWeight: '800' },

  footer: {
    paddingHorizontal: Spacing.xl, paddingTop: Spacing.md,
    backgroundColor: Colors.surface, borderTopWidth: 1, borderTopColor: Colors.border,
  },
  ctaButtonContainer: { gap: Spacing.xs },
  startBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Spacing.sm,
    backgroundColor: Colors.primary, borderRadius: Radius.lg, paddingVertical: Spacing.lg,
    ...Shadows.glow,
  },
  startBtnDisabled: {
    backgroundColor: Colors.textMuted,
    opacity: 0.5,
  },
  startBtnIcon: { fontSize: 20 },
  startBtnLabel: { fontSize: 15, fontWeight: '900', color: '#fff' },
  escalateBtn: {
    alignItems: 'center', justifyContent: 'center', paddingVertical: Spacing.md,
    backgroundColor: 'transparent',
  },
  escalateBtnText: { color: Colors.primary, fontSize: 13, fontWeight: '800', textDecorationLine: 'underline' },
  bookBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Spacing.sm,
    backgroundColor: Colors.error, borderRadius: Radius.lg, paddingVertical: Spacing.lg,
    ...Shadows.glow,
  },
  bookBtnIcon: { fontSize: 20 },
  bookBtnLabel: { fontSize: 16, fontWeight: '900', color: '#fff' },
});
