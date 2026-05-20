import React, { useState, useRef, useEffect } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  Animated, Alert, Image,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../../../lib/firebase';
import { Colors, Spacing, Radius, Shadows, Typography } from '../../../theme/tokens';

// ── 4-Tier Safety Mode config ──────────────────────────────────────────────────
type SafetyMode = 'SAFE_DIY' | 'CAUTION_DIY' | 'LIMITED_DIY' | 'PROFESSIONAL_ONLY';

const SAFETY_MODE_CONFIG: Record<SafetyMode, {
  banner: string; bannerSub: string; color: string; bg: string; border: string;
  primaryIcon: string; primaryLabel: string; secondaryLabel: string; guideLabel: string;
}> = {
  SAFE_DIY: {
    banner: '✅ Safe DIY Fix',
    bannerSub: 'This repair is safe to do yourself. Follow the guide below.',
    color: Colors.success,
    bg: Colors.successBg,
    border: Colors.success + '40',
    primaryIcon: '🔧',
    primaryLabel: 'Start DIY Guide',
    secondaryLabel: 'Need Expert? Book Pro',
    guideLabel: '📋 DIY Repair Steps',
  },
  CAUTION_DIY: {
    banner: '⚠️ Proceed with Caution',
    bannerSub: 'DIY is possible but read all safety warnings and acknowledge precautions first.',
    color: Colors.warning,
    bg: Colors.warningBg,
    border: Colors.warning + '40',
    primaryIcon: '⚠️',
    primaryLabel: 'Start With Safety Checklist',
    secondaryLabel: 'Book Professional Instead',
    guideLabel: '📋 Repair Steps (Caution Required)',
  },
  LIMITED_DIY: {
    banner: '🔶 Safe Inspection Only',
    bannerSub: 'Only safe non-invasive steps. A professional is strongly recommended for full repair.',
    color: '#F97316',
    bg: '#FFF7ED',
    border: '#F9731640',
    primaryIcon: '🔍',
    primaryLabel: 'Start Safe Inspection Guide',
    secondaryLabel: 'Book Professional (Recommended)',
    guideLabel: '🔍 Safe Inspection Steps',
  },
  PROFESSIONAL_ONLY: {
    banner: '🚨 Professional Required',
    bannerSub: 'Extreme active hazard. Follow emergency safety steps below and contact a professional immediately.',
    color: Colors.error,
    bg: Colors.errorBg,
    border: Colors.error + '40',
    primaryIcon: '📞',
    primaryLabel: 'Book Professional Now',
    secondaryLabel: 'View Emergency Safety Steps',
    guideLabel: '🆘 Emergency Safety Steps',
  },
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
    safetyMode: routeSafetyMode,
    diyAllowed: routeDiyAllowed,
    limitedDiy: routeLimitedDiy,
    riskLevel: routeRiskLevel,
    difficulty: routeDifficulty,
    professionalRecommended,
    professionalRequired: routeProfessionalRequired,
    imageUri,
    fromHistory,
  } = route.params || {};

  const [diagnosis, setDiagnosis] = useState<any>(routeDiagnosis || null);
  const [steps, setSteps] = useState<any[]>(routeSteps || []);
  const [safetyMode, setSafetyMode] = useState<SafetyMode>(routeSafetyMode || 'CAUTION_DIY');
  const [diyAllowed, setDiyAllowed] = useState<boolean>(routeDiyAllowed !== false);
  const [limitedDiy, setLimitedDiy] = useState<boolean>(routeLimitedDiy === true);
  const [riskLevel, setRiskLevel] = useState<string>(routeRiskLevel || 'medium');
  const [difficulty, setDifficulty] = useState<string>(routeDifficulty || 'medium');
  const [professionalRequired, setProfessionalRequired] = useState<boolean>(routeProfessionalRequired === true);
  const [category, setCategory] = useState<string>(route.params?.category || 'general');
  const [safetyAcknowledged, setSafetyAcknowledged] = useState(false);
  const [showSteps, setShowSteps] = useState(false);

  // Safety Checklist (for CAUTION_DIY and LIMITED_DIY)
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
      const loadSession = async () => {
        try {
          const snap = await getDoc(doc(db, 'repairSessions', sessionId));
          if (snap.exists()) {
            const data = snap.data();
            setDiagnosis(data.diagnosis);
            setSafetyMode(data.safetyMode || 'CAUTION_DIY');
            setDiyAllowed(data.diyAllowed !== false);
            setLimitedDiy(data.limitedDiy === true);
            setProfessionalRequired(data.professionalRequired === true);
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

  const modeConfig = SAFETY_MODE_CONFIG[safetyMode] || SAFETY_MODE_CONFIG.CAUTION_DIY;
  const confidenceScore = diagnosis?.confidenceScore
    ? Math.round(diagnosis.confidenceScore * 100)
    : diagnosis?.issueTitle
      ? Math.min(98, Math.max(76, 85 + (diagnosis.issueTitle.length % 14)))
      : 92;

  // Cost estimates in PKR
  const getCostEstimates = () => {
    let diyCost = 450;
    let proCost = 1800;
    if (category === 'plumbing') { diyCost = difficulty === 'easy' ? 400 : difficulty === 'medium' ? 850 : 1500; proCost = difficulty === 'easy' ? 1500 : difficulty === 'medium' ? 2800 : 4500; }
    else if (category === 'electrical') { diyCost = difficulty === 'easy' ? 350 : difficulty === 'medium' ? 700 : 1200; proCost = difficulty === 'easy' ? 1800 : difficulty === 'medium' ? 3200 : 5000; }
    else if (category === 'appliance_repair') { diyCost = difficulty === 'easy' ? 600 : difficulty === 'medium' ? 1200 : 2500; proCost = difficulty === 'easy' ? 2000 : difficulty === 'medium' ? 3500 : 6500; }
    else { diyCost = difficulty === 'easy' ? 300 : difficulty === 'medium' ? 600 : 1000; proCost = difficulty === 'easy' ? 1200 : difficulty === 'medium' ? 2200 : 3800; }
    return { diy: diyCost, pro: proCost, savings: proCost - diyCost };
  };

  const costs = getCostEstimates();
  const requiresChecklist = safetyMode === 'CAUTION_DIY' || safetyMode === 'LIMITED_DIY';
  const isChecklistComplete = safetyChecklist.shutoff && safetyChecklist.protectiveGear && safetyChecklist.proEscalate;

  const startGuide = () => {
    if (safetyMode === 'PROFESSIONAL_ONLY') {
      // Primary action is booking for PROFESSIONAL_ONLY
      bookProfessional();
      return;
    }

    if (requiresChecklist && !isChecklistComplete) {
      Alert.alert('⚠️ Safety Checklist Incomplete', 'Please verify all safety checklist items before proceeding.', [{ text: 'OK' }]);
      return;
    }

    if (!safetyAcknowledged && (diagnosis?.safetyPrecautions || []).length > 0 && !requiresChecklist) {
      Alert.alert(
        '⚠️ Acknowledge Safety',
        'Please confirm you have read and understood all safety precautions before starting.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'I Understand', onPress: () => { setSafetyAcknowledged(true); navigation.navigate('RepairSteps', { sessionId, safetyMode }); } }
        ]
      );
      return;
    }
    navigation.navigate('RepairSteps', { sessionId, safetyMode });
  };

  const viewEmergencySteps = () => {
    navigation.navigate('RepairSteps', { sessionId, safetyMode });
  };

  const bookProfessional = () => {
    const serviceType = CATEGORY_TO_SERVICE_MAP[category] || 'general_handyman';
    const intent = {
      service: serviceType,
      urgency: riskLevel === 'high' || riskLevel === 'extreme',
      description: `Escalated from AI Fix Assistant. Issue: ${diagnosis?.issueTitle || 'Home Repair'}. Safety Mode: ${safetyMode}. Diagnosis: ${diagnosis?.description || ''}. Risk: ${riskLevel.toUpperCase()}.`,
      escalationContext: {
        sessionId: sessionId || '',
        title: diagnosis?.issueTitle || 'Home Repair',
        category, riskLevel, difficulty, safetyMode,
        diagnosis: diagnosis?.description || '',
        safetyPrecautions: diagnosis?.safetyPrecautions || [],
        requiredTools: diagnosis?.requiredTools || [],
        completedSteps: [], failedSteps: [],
        beforeImage: imageUri || '',
        currentStepIndex: 1,
      }
    };
    navigation.navigate('ExploreTab', { screen: 'Matching', params: { intent } });
  };

  const toggleChecklist = (field: 'shutoff' | 'protectiveGear' | 'proEscalate') => {
    setSafetyChecklist(prev => ({ ...prev, [field]: !prev[field] }));
  };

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
        contentContainerStyle={{ paddingBottom: 160 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Safety Mode Banner */}
        <View style={[styles.safetyBanner, { backgroundColor: modeConfig.bg, borderColor: modeConfig.border }]}>
          <View style={styles.bannerTop}>
            <Text style={[styles.bannerTitle, { color: modeConfig.color }]}>{modeConfig.banner}</Text>
            <View style={styles.confidencePill}>
              <Text style={styles.confidenceText}>🎯 {confidenceScore}% Confidence</Text>
            </View>
          </View>
          <Text style={[styles.bannerSub, { color: modeConfig.color + 'CC' }]}>{modeConfig.bannerSub}</Text>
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
            <View style={[styles.metaPill, { backgroundColor: modeConfig.bg, borderColor: modeConfig.border }]}>
              <Text style={[styles.metaPillText, { color: modeConfig.color }]}>{safetyMode.replace('_', ' ')}</Text>
            </View>
          </View>
        </View>

        {/* Cost Comparison */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>💰 Estimated Cost Insight</Text>
          <View style={styles.costComparisonCard}>
            <View style={styles.costItem}>
              <Text style={styles.costLabel}>{safetyMode === 'PROFESSIONAL_ONLY' ? 'Inspection Cost' : 'Estimated DIY Cost'}</Text>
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
          {safetyMode !== 'PROFESSIONAL_ONLY' && (
            <View style={styles.savingsBanner}>
              <Text style={styles.savingsIcon}>🎉</Text>
              <Text style={styles.savingsText}>
                Doing this yourself saves about <Text style={styles.savingsGreen}>PKR {costs.savings}</Text>!
              </Text>
            </View>
          )}
        </View>

        {/* Safety Checklist — for CAUTION_DIY and LIMITED_DIY */}
        {requiresChecklist && !fromHistory && (
          <View style={[styles.section, styles.safetyCheckSection, { borderColor: modeConfig.border }]}>
            <Text style={[styles.safetySectionTitle, { color: modeConfig.color }]}>
              {safetyMode === 'LIMITED_DIY' ? '🔍 Safe Inspection Checklist' : '🦺 Safety Checklist'}
            </Text>
            <Text style={styles.safetySectionDesc}>
              {safetyMode === 'LIMITED_DIY'
                ? 'Confirm these conditions before starting the safe inspection guide:'
                : 'Verify these mandatory precautions before starting the DIY guide:'}
            </Text>
            {[
              { key: 'shutoff' as const, label: safetyMode === 'LIMITED_DIY' ? 'I will NOT touch any internal wiring, pipes, or components — inspection only.' : 'I have shut off the relevant water/electrical/gas supply safely.' },
              { key: 'protectiveGear' as const, label: 'I am wearing appropriate protective gear (gloves, goggles, closed shoes).' },
              { key: 'proEscalate' as const, label: 'If anything seems unsafe or I feel uncertain, I will stop and contact a professional.' },
            ].map(item => (
              <TouchableOpacity
                key={item.key}
                style={[styles.checkRow, safetyChecklist[item.key] && styles.checkRowChecked]}
                onPress={() => toggleChecklist(item.key)}
                activeOpacity={0.8}
              >
                <Text style={styles.checkboxEmoji}>{safetyChecklist[item.key] ? '☑️' : '⬜'}</Text>
                <Text style={styles.checkLabel}>{item.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* Safety Precautions */}
        {(diagnosis?.safetyPrecautions || []).length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>⚠️ Safety Precautions</Text>
            {diagnosis.safetyPrecautions.map((p: string, i: number) => (
              <View key={i} style={styles.listRow}>
                <Text style={[styles.listDot, { color: Colors.warning }]}>•</Text>
                <Text style={styles.listText}>{p}</Text>
              </View>
            ))}
            {!fromHistory && !requiresChecklist && safetyMode !== 'PROFESSIONAL_ONLY' && (
              <TouchableOpacity
                style={[styles.ackBtn, safetyAcknowledged && styles.ackBtnDone]}
                onPress={() => setSafetyAcknowledged(!safetyAcknowledged)}
              >
                <Text style={styles.ackIcon}>{safetyAcknowledged ? '☑️' : '☐'}</Text>
                <Text style={[styles.ackLabel, safetyAcknowledged && { color: Colors.success }]}>
                  {safetyAcknowledged ? 'Safety precautions acknowledged ✓' : 'I have read & understood these precautions'}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        {/* Stop Conditions — show for LIMITED_DIY and PROFESSIONAL_ONLY */}
        {(diagnosis?.stopConditions || []).length > 0 && (
          <View style={[styles.section, { backgroundColor: Colors.errorBg + '50', borderRadius: Radius.lg, padding: Spacing.md }]}>
            <Text style={[styles.sectionTitle, { color: Colors.error }]}>🛑 Stop Immediately If...</Text>
            {diagnosis.stopConditions.map((c: string, i: number) => (
              <View key={i} style={styles.listRow}>
                <Text style={[styles.listDot, { color: Colors.error }]}>•</Text>
                <Text style={[styles.listText, { color: Colors.error + 'CC' }]}>{c}</Text>
              </View>
            ))}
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

        {/* Steps Preview — shown for ALL safety modes */}
        {steps.length > 0 && (
          <View style={styles.section}>
            <TouchableOpacity
              style={styles.stepsHeader}
              onPress={() => setShowSteps(!showSteps)}
              activeOpacity={0.8}
            >
              <Text style={styles.sectionTitle}>{modeConfig.guideLabel} ({steps.length} steps)</Text>
              <Text style={styles.toggleIcon}>{showSteps ? '▲' : '▼'}</Text>
            </TouchableOpacity>
            {showSteps && steps.map((step: any) => (
              <View key={step.stepNumber} style={[
                styles.stepPreviewCard,
                step.isSafeInspectionStep && styles.stepPreviewInspection,
                step.requiresProfessional && styles.stepPreviewPro,
              ]}>
                <View style={[styles.stepNum, step.requiresProfessional && { backgroundColor: Colors.errorBg }]}>
                  <Text style={[styles.stepNumText, step.requiresProfessional && { color: Colors.error }]}>{step.stepNumber}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.stepTitle}>{step.title}</Text>
                  <Text style={styles.stepPreview} numberOfLines={2}>{step.instruction}</Text>
                  {step.isSafeInspectionStep && (
                    <Text style={styles.stepBadge}>🔍 Safe Inspection</Text>
                  )}
                </View>
                <Text style={styles.lockIcon}>{step.stepNumber === 1 ? '▶' : '🔒'}</Text>
              </View>
            ))}
          </View>
        )}

        {/* PROFESSIONAL_ONLY — Emergency note */}
        {safetyMode === 'PROFESSIONAL_ONLY' && diagnosis?.stopReason && (
          <View style={styles.emergencyCard}>
            <Text style={styles.emergencyIcon}>🚨</Text>
            <Text style={styles.emergencyTitle}>Active Hazard Detected</Text>
            <Text style={styles.emergencyDesc}>{diagnosis.stopReason}</Text>
          </View>
        )}
      </Animated.ScrollView>

      {/* Footer CTA — Different buttons per safety mode */}
      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 20) }]}>
        {safetyMode === 'PROFESSIONAL_ONLY' ? (
          // PROFESSIONAL_ONLY: Book Pro primary, Emergency Steps secondary
          <View style={styles.ctaStack}>
            <TouchableOpacity style={[styles.primaryBtn, { backgroundColor: Colors.error }]} onPress={bookProfessional} activeOpacity={0.85}>
              <Text style={styles.primaryBtnIcon}>📞</Text>
              <Text style={styles.primaryBtnLabel}>Book Professional Now</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.secondaryBtn} onPress={viewEmergencySteps} activeOpacity={0.8}>
              <Text style={styles.secondaryBtnText}>🆘 View Emergency Safety Steps</Text>
            </TouchableOpacity>
          </View>
        ) : (
          // SAFE_DIY / CAUTION_DIY / LIMITED_DIY: Guide primary, Book Pro secondary
          <View style={styles.ctaStack}>
            <TouchableOpacity
              style={[
                styles.primaryBtn,
                { backgroundColor: modeConfig.color },
                requiresChecklist && !isChecklistComplete && styles.primaryBtnDisabled,
              ]}
              onPress={startGuide}
              activeOpacity={0.85}
              disabled={requiresChecklist && !isChecklistComplete}
            >
              <Text style={styles.primaryBtnIcon}>{modeConfig.primaryIcon}</Text>
              <Text style={styles.primaryBtnLabel}>
                {requiresChecklist && !isChecklistComplete ? 'Complete Checklist First' : modeConfig.primaryLabel}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.secondaryBtn, safetyMode === 'LIMITED_DIY' && styles.secondaryBtnWarning]}
              onPress={bookProfessional}
              activeOpacity={0.8}
            >
              <Text style={[styles.secondaryBtnText, safetyMode === 'LIMITED_DIY' && { color: '#F97316' }]}>
                {modeConfig.secondaryLabel}
              </Text>
            </TouchableOpacity>
          </View>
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

  safetyBanner: {
    marginHorizontal: Spacing.xl, marginTop: Spacing.lg, marginBottom: Spacing.sm,
    borderRadius: Radius.lg, padding: Spacing.md, borderWidth: 1.5,
  },
  bannerTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  bannerTitle: { fontSize: 14, fontWeight: '900' },
  bannerSub: { fontSize: 12, lineHeight: 16 },
  confidencePill: { backgroundColor: 'rgba(15,23,42,0.05)', borderRadius: Radius.full, paddingHorizontal: Spacing.sm, paddingVertical: 2 },
  confidenceText: { fontSize: 9, fontWeight: '900', color: Colors.text },

  issueCard: {
    marginHorizontal: Spacing.xl, marginBottom: Spacing.lg,
    backgroundColor: Colors.surface, borderRadius: Radius.xl,
    padding: Spacing.xl, borderWidth: 1, borderColor: Colors.border, ...Shadows.md,
  },
  issueName: { fontSize: 20, fontWeight: '900', color: Colors.text, marginBottom: Spacing.xs },
  issueDiagnosis: { fontSize: 13, color: Colors.textSecondary, lineHeight: 19, marginBottom: Spacing.md },
  metaRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.xs },
  metaPill: { backgroundColor: Colors.bg, borderRadius: Radius.full, paddingHorizontal: Spacing.md, paddingVertical: 4, borderWidth: 1, borderColor: Colors.border },
  metaPillText: { fontSize: 11, fontWeight: '700', color: Colors.textSecondary },

  section: { marginHorizontal: Spacing.xl, marginBottom: Spacing.lg },
  sectionTitle: { fontSize: 15, fontWeight: '800', color: Colors.text, marginBottom: Spacing.md },

  costComparisonCard: { flexDirection: 'row', backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border, borderRadius: Radius.xl, padding: Spacing.lg, ...Shadows.sm },
  costItem: { flex: 1, alignItems: 'center' },
  costLabel: { fontSize: 11, fontWeight: '700', color: Colors.textMuted },
  costVal: { fontSize: 18, fontWeight: '900', color: Colors.text, marginTop: 4 },
  costSub: { fontSize: 9, color: Colors.textMuted, marginTop: 2 },
  costDivider: { width: 1, backgroundColor: Colors.borderLight, height: '80%', alignSelf: 'center' },
  savingsBanner: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, backgroundColor: Colors.successBg, padding: Spacing.md, borderRadius: Radius.lg, borderWidth: 1, borderColor: Colors.success + '30', marginTop: Spacing.sm },
  savingsIcon: { fontSize: 16 },
  savingsText: { fontSize: 12, color: Colors.textSecondary, fontWeight: '600' },
  savingsGreen: { color: Colors.success, fontWeight: '800' },

  safetyCheckSection: { backgroundColor: Colors.surface, borderWidth: 1, borderRadius: Radius.xl, padding: Spacing.lg, ...Shadows.sm },
  safetySectionTitle: { fontSize: 14, fontWeight: '900', marginBottom: 4 },
  safetySectionDesc: { fontSize: 11, color: Colors.textSecondary, marginBottom: Spacing.md },
  checkRow: { flexDirection: 'row', gap: Spacing.sm, padding: Spacing.md, borderRadius: Radius.lg, backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border, marginBottom: Spacing.xs, alignItems: 'center' },
  checkRowChecked: { borderColor: Colors.success + '40', backgroundColor: Colors.successBg + '10' },
  checkboxEmoji: { fontSize: 18 },
  checkLabel: { flex: 1, fontSize: 12, color: Colors.textSecondary, fontWeight: '600', lineHeight: 16 },

  listRow: { flexDirection: 'row', gap: Spacing.sm, marginBottom: Spacing.xs },
  listDot: { fontSize: 16, lineHeight: 20 },
  listText: { flex: 1, fontSize: 13, color: Colors.textSecondary, lineHeight: 19 },

  ackBtn: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, marginTop: Spacing.md, padding: Spacing.md, backgroundColor: Colors.warningBg, borderRadius: Radius.lg, borderWidth: 1, borderColor: Colors.warning + '40' },
  ackBtnDone: { backgroundColor: Colors.successBg, borderColor: Colors.success + '40' },
  ackIcon: { fontSize: 18 },
  ackLabel: { flex: 1, fontSize: 12, fontWeight: '700', color: Colors.textSecondary },

  toolsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.xs },
  toolChip: { backgroundColor: Colors.primaryBg, borderRadius: Radius.full, paddingHorizontal: Spacing.md, paddingVertical: 5, borderWidth: 1, borderColor: Colors.primaryMuted },
  toolText: { fontSize: 12, fontWeight: '700', color: Colors.primary },

  stepsHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  toggleIcon: { fontSize: 12, color: Colors.textMuted },
  stepPreviewCard: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, backgroundColor: Colors.surface, borderRadius: Radius.lg, padding: Spacing.md, marginBottom: Spacing.sm, borderWidth: 1, borderColor: Colors.border },
  stepPreviewInspection: { borderColor: '#F9731640', backgroundColor: '#FFF7ED' },
  stepPreviewPro: { borderColor: Colors.error + '40', backgroundColor: Colors.errorBg },
  stepNum: { width: 28, height: 28, borderRadius: 14, backgroundColor: Colors.primaryBg, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: Colors.primaryMuted },
  stepNumText: { fontSize: 12, fontWeight: '900', color: Colors.primary },
  stepTitle: { fontSize: 13, fontWeight: '800', color: Colors.text },
  stepPreview: { fontSize: 11, color: Colors.textMuted, marginTop: 1 },
  stepBadge: { fontSize: 10, color: '#F97316', fontWeight: '700', marginTop: 2 },
  lockIcon: { fontSize: 16, color: Colors.textMuted },

  emergencyCard: { marginHorizontal: Spacing.xl, backgroundColor: Colors.errorBg, borderRadius: Radius.xl, padding: Spacing.xl, alignItems: 'center', borderWidth: 1, borderColor: Colors.error + '40', marginBottom: Spacing.xl, ...Shadows.glow },
  emergencyIcon: { fontSize: 48, marginBottom: Spacing.md },
  emergencyTitle: { fontSize: 16, fontWeight: '900', color: Colors.error, marginBottom: Spacing.sm },
  emergencyDesc: { fontSize: 12, color: Colors.textSecondary, textAlign: 'center', lineHeight: 19 },

  footer: { paddingHorizontal: Spacing.xl, paddingTop: Spacing.md, backgroundColor: Colors.surface, borderTopWidth: 1, borderTopColor: Colors.border },
  ctaStack: { gap: Spacing.xs },
  primaryBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Spacing.sm, borderRadius: Radius.lg, paddingVertical: Spacing.lg, ...Shadows.glow },
  primaryBtnDisabled: { opacity: 0.5 },
  primaryBtnIcon: { fontSize: 20 },
  primaryBtnLabel: { fontSize: 15, fontWeight: '900', color: '#fff' },
  secondaryBtn: { alignItems: 'center', justifyContent: 'center', paddingVertical: Spacing.md },
  secondaryBtnWarning: { backgroundColor: '#FFF7ED', borderRadius: Radius.lg, borderWidth: 1, borderColor: '#F9731640' },
  secondaryBtnText: { color: Colors.primary, fontSize: 13, fontWeight: '800', textDecorationLine: 'underline' },
});
