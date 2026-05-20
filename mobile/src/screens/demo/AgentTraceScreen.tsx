import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, Platform, ActivityIndicator } from 'react-native';
import { collection, query, orderBy, limit, onSnapshot, doc, setDoc, updateDoc, serverTimestamp, arrayUnion } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { EmptyState } from '../../components/EmptyState';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Spacing, Radius, Shadows, Typography } from '../../theme/tokens';
import AgentWorkflowTimeline, { WorkflowStep } from '../../components/AgentWorkflowTimeline';

// 9 Core Agents configuration
const AGENT_META: Record<string, { color: string; bg: string; icon: string; phase: string; description: string }> = {
  IntentAgent:             { color: '#3B82F6', bg: '#EFF6FF', icon: '🧠', phase: 'OBSERVE', description: 'Extracts customer request parameters and Roman Urdu keywords.' },
  VisionDiagnosisAgent:    { color: '#8B5CF6', bg: '#F5F3FF', icon: '👁️', phase: 'REASON', description: 'Performs Gemini Vision analysis on images of home damage.' },
  SafetyAgent:             { color: '#EF4444', bg: '#FEF2F2', icon: '🛡️', phase: 'DECIDE', description: 'Identifies home repair hazards, flags severity, and triggers safety locks.' },
  MatchingAgent:           { color: '#10B981', bg: '#ECFDF5', icon: '🎯', phase: 'REASON', description: 'Scores service providers based on distance, rating, and load.' },
  SchedulingAgent:         { color: '#F59E0B', bg: '#FFFBEB', icon: '📅', phase: 'DECIDE', description: 'Finds optimal slots and handles real-time calendar synchronization.' },
  PricingAgent:            { color: '#EC4899', bg: '#FDF2F8', icon: '💵', phase: 'PLAN', description: 'Computes dynamic, transparent rates based on distance and urgency.' },
  BookingAgent:            { color: '#06B6D4', bg: '#ECFEFF', icon: '🚗', phase: 'ACT', description: 'Dispatches jobs, triggers notifications, and tracks live GPS simulator steps.' },
  RecoveryAgent:           { color: '#6366F1', bg: '#EEF2FF', icon: '🔄', phase: 'RECOVER', description: 'Automatically heals failures, handles reassignments, and manages fallback engines.' },
  DisputeAgent:            { color: '#84CC16', bg: '#F7FEE7', icon: '⚖️', phase: 'VERIFY', description: 'Evaluates proof of completion, manages auto-refunds, and handles customer complaints.' }
};

const PHASE_COLORS: Record<string, { bg: string; text: string; border: string }> = {
  OBSERVE:     { bg: 'rgba(59, 130, 246, 0.1)', text: '#60A5FA', border: 'rgba(59, 130, 246, 0.2)' },
  REASON:      { bg: 'rgba(16, 185, 129, 0.1)', text: '#34D399', border: 'rgba(16, 185, 129, 0.2)' },
  PLAN:        { bg: 'rgba(236, 72, 153, 0.1)', text: '#F472B6', border: 'rgba(236, 72, 153, 0.2)' },
  DECIDE:      { bg: 'rgba(245, 158, 11, 0.1)', text: '#FBBF24', border: 'rgba(245, 158, 11, 0.2)' },
  ACT:         { bg: 'rgba(6, 182, 212, 0.1)',  text: '#22D3EE', border: 'rgba(6, 182, 212, 0.2)' },
  RECOVER:     { bg: 'rgba(99, 102, 241, 0.1)', text: '#818CF8', border: 'rgba(99, 102, 241, 0.2)' },
  VERIFY:      { bg: 'rgba(132, 204, 22, 0.1)', text: '#A3E635', border: 'rgba(132, 204, 22, 0.2)' }
};

// Deterministic Scenarios
const SCENARIO_1_STEPS: Omit<WorkflowStep, 'createdAt'>[] = [
  {
    agent: 'IntentAgent',
    stage: 'OBSERVE',
    observation: 'Customer requested: "same day AC service AC chal nahi raha garam hawa de raha hai" in Gulshan-e-Iqbal, Karachi.',
    reasoning: 'Extracted intent in Roman Urdu. Identified category: "ac_repair", urgency level: "high" (same day required). Identified user coordinates: 24.9180, 67.0971.',
    decision: 'Dispatch parsing parameters to Matching Engine.',
    action: 'ExtractIntent',
    toolUsed: 'extractIntent()',
    toolInput: { text: 'AC chal nahi raha garam hawa de raha hai', userId: 'judge_tester' },
    toolOutput: { category: 'ac_repair', urgency: 'high', latitude: 24.9180, longitude: 67.0971 },
    confidence: '94%',
    fallbackTriggered: false
  },
  {
    agent: 'MatchingAgent',
    stage: 'REASON',
    observation: 'Dispatched matching query for category "ac_repair" near Gulshan-e-Iqbal.',
    reasoning: 'Scored 4 active providers based on proximity, customer rating, active utilization, and language capability. Found "Ali AC Services" closest (1.2 km, workload: 2 jobs). Provider "Sarah AC & Heating" is 2.5 km away (rating: 4.9). Ranked "Ali AC Services" at #1 with score of 92%.',
    decision: 'Rank "Ali AC Services" as primary provider match.',
    action: 'RankProviders',
    toolUsed: 'findProvidersByRadius()',
    toolInput: { category: 'ac_repair', coords: [24.9180, 67.0971], radiusKm: 5 },
    toolOutput: { matchedCount: 2, providers: [{ id: 'prov_ali', name: 'Ali AC Services', score: 0.92, distance: 1.2 }, { id: 'prov_sarah', name: 'Sarah AC & Heating', score: 0.88, distance: 2.5 }] },
    confidence: '92%',
    fallbackTriggered: false
  },
  {
    agent: 'PricingAgent',
    stage: 'PLAN',
    observation: 'Initiate dynamic pricing calculation for matched booking parameters.',
    reasoning: 'Base rate for AC Repair is PKR 1500. Urgency surge applied (+PKR 300) due to same-day request. Distance fee is PKR 0 (1.2 km is below 5 km fee threshold). Discount of PKR 0 applied.',
    decision: 'Approve final transparent price: PKR 1800.',
    action: 'CalculatePricing',
    toolUsed: 'calculateDynamicPricing()',
    toolInput: { base: 1500, urgency: 'high', distanceKm: 1.2 },
    toolOutput: { base: 1500, dynamicSurge: 300, distanceFee: 0, finalPrice: 1800 },
    confidence: '95%',
    fallbackTriggered: false
  },
  {
    agent: 'SchedulingAgent',
    stage: 'DECIDE',
    observation: 'Analyze scheduling parameters and travel buffer windows.',
    reasoning: 'Provider "Ali AC Services" is online. Verified booking slot: 15:00 - 17:00. Next task in calendar is at 18:00. Estimated travel time is 12 minutes. Incorporating standard 25-minute buffer leaves 35 minutes free. No conflicts detected.',
    decision: 'Validate calendar availability slot.',
    action: 'ValidateSchedule',
    toolUsed: 'checkProviderCalendar()',
    toolInput: { providerId: 'prov_ali', slot: '15:00-17:00', travelTimeMins: 12 },
    toolOutput: { available: true, bufferMins: 35, conflicts: 0 },
    confidence: '91%',
    fallbackTriggered: false
  },
  {
    agent: 'BookingAgent',
    stage: 'ACT',
    observation: 'Dispatched active booking payload to primary vendor "Ali AC Services".',
    reasoning: 'Pushed notification to mobile terminal. Simulation shows provider Ali AC accepted the booking initially. 5 seconds later, vendor triggers a critical cancellation event: "vehicle_breakdown". Dispatch lifecycle interrupted.',
    decision: 'Intercept provider cancel event and escalate exception to RecoveryAgent.',
    action: 'CancelBooking',
    toolUsed: 'dispatchJob()',
    toolInput: { bookingId: 'booking_stress_1', providerId: 'prov_ali', action: 'DISPATCH' },
    toolOutput: { status: 'CANCELLED_BY_PROVIDER', reasonCode: 'vehicle_breakdown' },
    confidence: '90%',
    fallbackTriggered: false
  },
  {
    agent: 'RecoveryAgent',
    stage: 'RECOVER',
    observation: 'Received process execution exception: "vehicle_breakdown" for job booking_stress_1.',
    reasoning: 'Primary vendor is incapacitated. Activating self-healing reassignment protocol. Querying backup match list. Sarah AC & Heating is ranked #2 (Score: 88%, 2.5 km away). Re-checking scheduling travel buffers. Estimated travel time is 18 minutes; 25-minute buffer fits successfully. Dispatching to backup provider.',
    decision: 'Execute live failover reassignment to Sarah AC & Heating.',
    action: 'ReassignProvider',
    toolUsed: 'expandSearchRadius()',
    toolInput: { failedProviderId: 'prov_ali', backupProviderId: 'prov_sarah', bookingId: 'booking_stress_1' },
    toolOutput: { reassigned: true, newProviderId: 'prov_sarah', code: 'AUTO_FAILOVER_OK' },
    confidence: '96%',
    fallbackTriggered: true
  },
  {
    agent: 'BookingAgent',
    stage: 'VERIFY',
    observation: 'Confirm dispatch parameters and trigger final client push notification.',
    reasoning: 'Sarah AC & Heating accepted the failover booking request. Dynamic pricing preserved at original customer quote (PKR 1800) as safety guarantee. Customer notified via SMS: "Your repair has been seamlessly reassigned to Sarah AC & Heating due to a vendor scheduling delay."',
    decision: 'Booking status set to CONFIRMED. Real-time GPS mapping initiated.',
    action: 'ConfirmBooking',
    toolUsed: 'dispatchJob()',
    toolInput: { bookingId: 'booking_stress_1', providerId: 'prov_sarah', priceGuaranteed: true },
    toolOutput: { finalStatus: 'CONFIRMED', clientAlertSent: true, smsStatus: 'DELIVERED' },
    confidence: '98%',
    fallbackTriggered: false
  }
];

const SCENARIO_2_STEPS: Omit<WorkflowStep, 'createdAt'>[] = [
  {
    agent: 'IntentAgent',
    stage: 'OBSERVE',
    observation: 'Customer uploaded a repair diagnostic image: "button dabaane par chingari nikal rahi hai" (sparks fly when I press the button).',
    reasoning: 'Extracted request parameters. Roman Urdu detects electrical hazard. Image attachment exists. Forwarding to VisionDiagnosisAgent.',
    decision: 'Route diagnostic media payload to Gemini Vision.',
    action: 'ExtractIntent',
    toolUsed: 'extractIntent()',
    toolInput: { text: 'button dabaane par chingari nikal rahi hai', hasMedia: true },
    toolOutput: { category: 'electrical', queryWords: ['sparks', 'button'], hasImage: true },
    confidence: '92%',
    fallbackTriggered: false
  },
  {
    agent: 'VisionDiagnosisAgent',
    stage: 'REASON',
    observation: 'Analyzing uploaded image of the household electrical switchboard.',
    reasoning: 'Gemini Vision model processed the image. Identified carbonized soot build-up around the 220V toggle switch. Exposed copper wiring detected. Signs of structural melting around terminal block. User reports active sparking when toggled.',
    decision: 'Classify damage profile as 220V sparking circuitry.',
    action: 'AnalyzeImage',
    toolUsed: 'analyzeRepairImage()',
    toolInput: { imagePath: 'assets/switchboard_damage.jpg' },
    toolOutput: { carbonSootMarkings: true, exposedCopper: true, heatMeltMarks: true, dangerousVoltageEstimate: '220V' },
    confidence: '89%',
    fallbackTriggered: false
  },
  {
    agent: 'SafetyAgent',
    stage: 'DECIDE',
    observation: 'Perform a real-time hazard severity evaluation on the Vision diagnosis output.',
    reasoning: 'Category is "electrical", voltage is "220V", and there is active sparking. Risk is extreme. High probability of electric shock or domestic fire. Self-guided DIY repairs are strictly blocked for high-risk hazards under system policy rule 14B.',
    decision: 'Trigger DIY Diagnostic Lock. Intercept repair steps. Escalate to Professional Electrician booking.',
    action: 'TriggerSafetyLock',
    toolUsed: 'assessHazardLevel()',
    toolInput: { voltage: '220V', activeSparks: true, category: 'electrical' },
    toolOutput: { safetyAction: 'LOCK_DIY_GUIDE', riskLevel: 'High', escalateToPro: true, warningLabel: 'EXTREME_SHOCK_HAZARD' },
    confidence: '99%',
    fallbackTriggered: false
  },
  {
    agent: 'RecoveryAgent',
    stage: 'RECOVER',
    observation: 'Intercept active Diagnostic Lock from SafetyAgent.',
    reasoning: 'Self-repair guide is suspended. Escalating customer to emergency professional electrician matching. Fetching nearest verified electricians within 5 km. Injecting a goodwill safety discount of 15% to aid the user in emergency booking.',
    decision: 'Prepare professional dispatch match list and return the safety block payload to client.',
    action: 'EscalateBooking',
    toolUsed: 'expandSearchRadius()',
    toolInput: { category: 'electrician', emergency: true, coordinates: [24.9180, 67.0971] },
    toolOutput: { proMatchingActive: true, safetyEscalationDiscount: 0.15, matchedProCount: 3 },
    confidence: '95%',
    fallbackTriggered: true
  }
];

const SCENARIO_3_STEPS: Omit<WorkflowStep, 'createdAt'>[] = [
  {
    agent: 'IntentAgent',
    stage: 'OBSERVE',
    observation: 'Customer requested a custom carpentry task: "lakri ka darwaza toot gaya hai" (wooden door is broken) in remote suburban boundary coordinates.',
    reasoning: 'Extracted request language. Detected category: "carpenter", urgency: "medium". Location coordinates: 24.9600, 67.2200.',
    decision: 'Dispatch request to Matching Agent.',
    action: 'ExtractIntent',
    toolUsed: 'extractIntent()',
    toolInput: { text: 'lakri ka darwaza toot gaya hai' },
    toolOutput: { category: 'carpenter', latitude: 24.9600, longitude: 67.2200 },
    confidence: '93%',
    fallbackTriggered: false
  },
  {
    agent: 'MatchingAgent',
    stage: 'REASON',
    observation: 'Query online carpenters within standard 5 km matching radius.',
    reasoning: 'Searched geospatial provider index at suburban coordinates. 0 active carpenters are online within the 5 km target zone. Standard matching failed.',
    decision: 'Declare Match Failure. Trigger NoProvidersFound state event.',
    action: 'NoProvidersFound',
    toolUsed: 'findProvidersByRadius()',
    toolInput: { category: 'carpenter', coords: [24.9600, 67.2200], maxRadiusKm: 5 },
    toolOutput: { count: 0, status: 'NO_MATCHES' },
    confidence: '98%',
    fallbackTriggered: false
  },
  {
    agent: 'RecoveryAgent',
    stage: 'RECOVER',
    observation: 'Received zero-match event for carpenter service category.',
    reasoning: 'Triggering fallback radius expansion search. Enlarging matching threshold to 15 km to search peripheral municipal borders. Identified provider "Bilal Woodworks" online at 12.8 km (rating: 4.75). Allocating long-distance dispatch.',
    decision: 'Match with carpenter "Bilal Woodworks" at 12.8 km and dispatch to Pricing Agent.',
    action: 'ExpandRadiusMatch',
    toolUsed: 'expandSearchRadius()',
    toolInput: { originalRadiusKm: 5, expandedRadiusKm: 15, category: 'carpenter' },
    toolOutput: { matchFound: true, providerId: 'prov_bilal', name: 'Bilal Woodworks', distanceKm: 12.8 },
    confidence: '91%',
    fallbackTriggered: true
  },
  {
    agent: 'PricingAgent',
    stage: 'PLAN',
    observation: 'Recalculate transparent dynamic pricing for long-distance booking.',
    reasoning: 'Base rate for carpenter is PKR 1200. Distance exceeds normal 5 km limit. Travel surcharge: (12.8 km - 5 km) * PKR 40/km = PKR 312 long-distance fee. Urgency surge: PKR 0.',
    decision: 'Final dynamic price approved: PKR 1512, with detailed travel fee line-item.',
    action: 'CalculatePricing',
    toolUsed: 'calculateDynamicPricing()',
    toolInput: { base: 1200, travelDistanceKm: 12.8, ratePerKm: 40 },
    toolOutput: { base: 1200, surge: 0, distanceFee: 312, finalPrice: 1512 },
    confidence: '94%',
    fallbackTriggered: false
  },
  {
    agent: 'BookingAgent',
    stage: 'ACT',
    observation: 'Dispatched job invite to Bilal Woodworks at PKR 1512.',
    reasoning: 'Provider accepted the long-distance travel dispatch task. Customer booking initialized successfully. Notified client of travel dispatch details.',
    decision: 'Booking marked as DISPATCHED. Travel GPS monitoring enabled.',
    action: 'DispatchJob',
    toolUsed: 'dispatchJob()',
    toolInput: { bookingId: 'booking_stress_3', providerId: 'prov_bilal', dynamicPrice: 1512 },
    toolOutput: { status: 'DISPATCHED', responseAccepted: true },
    confidence: '97%',
    fallbackTriggered: false
  }
];

export default function AgentTraceScreen() {
  const [sessions, setSessions] = useState<any[]>([]);
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'live' | 'demo'>('live');
  const [runningScenario, setRunningScenario] = useState<number | null>(null);
  const [scenarioStepIdx, setScenarioStepIdx] = useState<number>(0);
  const insets = useSafeAreaInsets();

  useEffect(() => {
    // Query trace sessions in real-time
    const q = query(collection(db, 'agentTraceSessions'), orderBy('startedAt', 'desc'), limit(15));
    const unsub = onSnapshot(q, (snap) => {
      const data = snap.docs.map((d) => ({ id: d.id, ...d.data() })) as any[];
      setSessions(data);
      
      // If we don't have a selection, default to the latest session
      if (data.length > 0 && !selectedSessionId) {
        setSelectedSessionId(data[0].id);
      }
    });
    return () => unsub();
  }, [selectedSessionId]);

  const selectedSession = sessions.find(s => s.id === selectedSessionId);

  const getSafetyRisk = (steps: WorkflowStep[]): 'Low' | 'Medium' | 'High' => {
    const hasHighSafety = steps.some(s => s.agent === 'SafetyAgent' && s.toolOutput?.riskLevel === 'High');
    if (hasHighSafety) return 'High';
    const hasMedSafety = steps.some(s => s.agent === 'SafetyAgent' && s.toolOutput?.riskLevel === 'Medium');
    if (hasMedSafety) return 'Medium';
    return 'Low';
  };

  const getConfidenceMetric = (steps: WorkflowStep[], agentName: string, defaultVal: string): string => {
    const found = steps.find(s => s.agent === agentName);
    return found?.confidence || defaultVal;
  };

  const runScenarioSimulator = async (scenarioNum: number) => {
    if (runningScenario !== null) return;
    
    setRunningScenario(scenarioNum);
    setScenarioStepIdx(0);
    
    const sessionId = `stress_scenario_${scenarioNum}_${Date.now()}`;
    const sessionRef = doc(db, 'agentTraceSessions', sessionId);
    
    let stepsList: Omit<WorkflowStep, 'createdAt'>[] = [];
    if (scenarioNum === 1) stepsList = SCENARIO_1_STEPS;
    else if (scenarioNum === 2) stepsList = SCENARIO_2_STEPS;
    else if (scenarioNum === 3) stepsList = SCENARIO_3_STEPS;

    try {
      // 1. Switch to Live tab instantly so judge can watch live
      setSelectedSessionId(sessionId);
      setActiveTab('live');

      // 2. Reset / Initialize the session document in Firestore
      await setDoc(sessionRef, {
        sessionId,
        workflowType: scenarioNum === 2 ? 'ai_fix' : 'booking',
        bookingId: scenarioNum === 2 ? null : `booking_stress_${scenarioNum}`,
        repairSessionId: scenarioNum === 2 ? `repair_stress_${scenarioNum}` : null,
        userId: 'judge_tester',
        status: 'in_progress',
        startedAt: serverTimestamp(),
        completedAt: null,
        steps: []
      });

      // 3. Write steps incrementally with natural latency
      for (let i = 0; i < stepsList.length; i++) {
        setScenarioStepIdx(i + 1);
        const step = stepsList[i];
        
        await updateDoc(sessionRef, {
          steps: arrayUnion({
            ...step,
            createdAt: new Date().toISOString()
          }),
          status: i === stepsList.length - 1 ? 'completed' : 'in_progress',
          completedAt: i === stepsList.length - 1 ? serverTimestamp() : null
        });

        // Natural latency simulation so UI feels premium
        await new Promise(resolve => setTimeout(resolve, 1400));
      }
    } catch (e) {
      console.error('Failed to run scenario:', e);
    } finally {
      setRunningScenario(null);
      setScenarioStepIdx(0);
    }
  };

  return (
    <View style={[styles.bg, { paddingTop: insets.top }]}>
      {/* Top Cyberdeck Header Banner */}
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Orchestrator Logs</Text>
          <Text style={styles.subtitle}>Antigravity Multi-Agent Workflow Telemetry</Text>
        </View>
        <View style={styles.liveBadge}>
          <View style={styles.liveDot} />
          <Text style={styles.liveText}>SYSTEM ACTIVE</Text>
        </View>
      </View>

      {/* Tabs */}
      <View style={styles.tabContainer}>
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => setActiveTab('live')}
          style={[styles.tabButton, activeTab === 'live' && styles.activeTabButton]}
        >
          <Text style={[styles.tabText, activeTab === 'live' && styles.activeTabText]}>
            👁️ Live Telemetry
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => setActiveTab('demo')}
          style={[styles.tabButton, activeTab === 'demo' && styles.activeTabButton]}
        >
          <Text style={[styles.tabText, activeTab === 'demo' && styles.activeTabText]}>
            ✦ Demo / Judge Mode
          </Text>
        </TouchableOpacity>
      </View>

      {/* TAB 1: Live Telemetry */}
      {activeTab === 'live' && (
        <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          {sessions.length === 0 ? (
            <EmptyState
              icon="🔍"
              title="Listening for trace sessions..."
              subtitle="Initialize a stress-test scenario in 'Demo / Judge Mode' to populate traces."
            />
          ) : (
            <View>
              {/* Session Selector */}
              <Text style={styles.sectionTitle}>✦ ACTIVE ORCHESTRATION SESSIONS</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.sessionScrollContainer}>
                {sessions.map((s) => {
                  const isSelected = selectedSessionId === s.id;
                  return (
                    <TouchableOpacity
                      key={s.id}
                      activeOpacity={0.8}
                      onPress={() => setSelectedSessionId(s.id)}
                      style={[styles.sessionBadge, isSelected && styles.sessionBadgeActive]}
                    >
                      <Text style={[styles.sessionBadgeText, isSelected && styles.sessionBadgeTextActive]}>
                        {s.workflowType === 'ai_fix' ? '🛠️ DIY Fix' : '🚗 Booking'}: {s.id.substring(0, 18)}...
                      </Text>
                      {s.status === 'in_progress' && (
                        <ActivityIndicator size="small" color="#3B82F6" style={{ marginLeft: 4 }} />
                      )}
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>

              {selectedSession ? (
                <View style={{ marginTop: Spacing.md }}>
                  {/* Workflow Pipeline Timeline */}
                  <AgentWorkflowTimeline
                    steps={selectedSession.steps || []}
                    globalConfidence={getConfidenceMetric(selectedSession.steps || [], 'IntentAgent', '91%')}
                    matchConfidence={getConfidenceMetric(selectedSession.steps || [], 'MatchingAgent', '88%')}
                    safetyRisk={getSafetyRisk(selectedSession.steps || [])}
                    schedulingConfidence={getConfidenceMetric(selectedSession.steps || [], 'SchedulingAgent', 'High')}
                  />

                  {/* Log Details - Non-technical Chronological Layout */}
                  <Text style={styles.sectionTitle}>✦ CHRONOLOGICAL TRACE DETAILS</Text>
                  
                  {(selectedSession.steps || []).map((step: WorkflowStep, idx: number) => {
                    const meta = AGENT_META[step.agent] || { color: '#64748B', bg: '#0F172A', icon: '⚙️', phase: 'ACT' };
                    const pc = PHASE_COLORS[step.stage] || { bg: 'rgba(100, 116, 139, 0.1)', text: '#64748B', border: '#1E293B' };

                    return (
                      <View key={idx} style={[styles.logCard, { borderColor: meta.color }]}>
                        {/* Header */}
                        <View style={styles.logHeader}>
                          <View style={styles.logAgentInfo}>
                            <View style={[styles.logIconBg, { backgroundColor: meta.bg }]}>
                              <Text style={{ fontSize: 16 }}>{meta.icon}</Text>
                            </View>
                            <View>
                              <Text style={styles.logAgentName}>{step.agent}</Text>
                              <Text style={styles.logAction}>Action: {step.action || 'Execute System Operation'}</Text>
                            </View>
                          </View>
                          <View style={[styles.logStageBadge, { backgroundColor: pc.bg, borderColor: pc.border, borderWidth: 1 }]}>
                            <Text style={[styles.logStageText, { color: pc.text }]}>{step.stage}</Text>
                          </View>
                        </View>

                        {/* Telemetry Detail Fields */}
                        <View style={styles.fieldSection}>
                          <Text style={styles.fieldLabel}>👀 OBSERVATION</Text>
                          <Text style={styles.fieldText}>{step.observation || 'System state checked.'}</Text>
                        </View>

                        <View style={styles.fieldSection}>
                          <Text style={styles.fieldLabel}>🧠 REASONING LOG</Text>
                          <Text style={styles.fieldText}>{step.reasoning || 'Evaluating state parameters.'}</Text>
                        </View>

                        <View style={styles.fieldSection}>
                          <Text style={styles.fieldLabel}>🎯 DETERMINATION</Text>
                          <Text style={[styles.fieldText, { fontWeight: '700', color: '#F8FAFC' }]}>{step.decision || 'Awaiting dynamic decision.'}</Text>
                        </View>

                        <View style={styles.logDivider} />

                        {/* Tool Payload Section */}
                        <View style={styles.logMetaRow}>
                          <View style={{ flex: 1 }}>
                            <Text style={styles.logToolLabel}>🛠️ TOOL USED</Text>
                            <Text style={styles.logToolVal}>{step.toolUsed || 'none'}</Text>
                          </View>
                          <View style={{ alignItems: 'flex-end' }}>
                            <Text style={styles.logToolLabel}>CONFIDENCE</Text>
                            <Text style={styles.logConfText}>{step.confidence || '100%'}</Text>
                          </View>
                        </View>

                        {step.fallbackTriggered && (
                          <View style={styles.fallbackBox}>
                            <Text style={styles.fallbackText}>⚠️ RECOVERY FALLBACK TRIGGERED</Text>
                          </View>
                        )}
                      </View>
                    );
                  })}
                  
                  {(!selectedSession.steps || selectedSession.steps.length === 0) && (
                    <EmptyState
                      icon="⏳"
                      title="Waiting for agent execution..."
                      subtitle="Telemetry logs will display sequentially as the active pipeline processes steps."
                    />
                  )}
                </View>
              ) : null}
            </View>
          )}
          <View style={{ height: 60 }} />
        </ScrollView>
      )}

      {/* TAB 2: Demo / Judge Mode */}
      {activeTab === 'demo' && (
        <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          {/* Label Header */}
          <View style={styles.instructionsCard}>
            <Text style={styles.instructionsTitle}>✦ DEMO / JUDGE MODE CONSOLE</Text>
            <Text style={styles.instructionsDesc}>
              This is a sandbox testing interface designed for Challenge Evaluators. Run deterministic multi-agent simulations to stress-test error recovery, safety overrides, and travel buffer checks.
            </Text>
          </View>

          {/* Scenario 1 */}
          <TouchableOpacity
            activeOpacity={0.9}
            style={[styles.scenarioCard, runningScenario === 1 && styles.scenarioCardRunning]}
            onPress={() => runScenarioSimulator(1)}
            disabled={runningScenario !== null}
          >
            <View style={styles.scenarioCardHeader}>
              <Text style={styles.scenarioBadge}>SCENARIO 01</Text>
              <Text style={styles.scenarioTime}>~10s cycle</Text>
            </View>
            <Text style={styles.scenarioTitle}>Provider Cancels (Auto-Reassignment)</Text>
            <Text style={styles.scenarioDesc}>
              Dispatches an AC repair job to Ali AC Services. Ali accepts, but immediately cancels due to a truck breakdown. RecoveryAgent catches the exception, checks backing schedules and travel buffers, and reassigns dynamically to Sarah AC.
            </Text>
            <View style={styles.actionBtn}>
              {runningScenario === 1 ? (
                <Text style={styles.actionBtnTextRunning}>Simulating step {scenarioStepIdx} / 7...</Text>
              ) : (
                <Text style={styles.actionBtnText}>⚡ Fire Reassignment Failover</Text>
              )}
            </View>
          </TouchableOpacity>

          {/* Scenario 2 */}
          <TouchableOpacity
            activeOpacity={0.9}
            style={[styles.scenarioCard, runningScenario === 2 && styles.scenarioCardRunning]}
            onPress={() => runScenarioSimulator(2)}
            disabled={runningScenario !== null}
          >
            <View style={styles.scenarioCardHeader}>
              <Text style={[styles.scenarioBadge, { backgroundColor: 'rgba(239, 68, 68, 0.1)', color: '#EF4444' }]}>SCENARIO 02</Text>
              <Text style={styles.scenarioTime}>~6s cycle</Text>
            </View>
            <Text style={styles.scenarioTitle}>Unsafe DIY Sparks (Diagnostic Lock)</Text>
            <Text style={styles.scenarioDesc}>
              Customer uploads a photo of high-risk electrical sparks. VisionDiagnosisAgent identifies exposed wiring, SafetyAgent tags the hazard as high-risk, overrides the DIY system, triggers a Diagnostic Lock, and escalates to a professional electrician booking.
            </Text>
            <View style={[styles.actionBtn, { borderColor: '#EF4444' }]}>
              {runningScenario === 2 ? (
                <Text style={[styles.actionBtnTextRunning, { color: '#EF4444' }]}>Simulating step {scenarioStepIdx} / 4...</Text>
              ) : (
                <Text style={[styles.actionBtnText, { color: '#EF4444' }]}>🛡️ Trigger Safety Diagnostic Lock</Text>
              )}
            </View>
          </TouchableOpacity>

          {/* Scenario 3 */}
          <TouchableOpacity
            activeOpacity={0.9}
            style={[styles.scenarioCard, runningScenario === 3 && styles.scenarioCardRunning]}
            onPress={() => runScenarioSimulator(3)}
            disabled={runningScenario !== null}
          >
            <View style={styles.scenarioCardHeader}>
              <Text style={[styles.scenarioBadge, { backgroundColor: 'rgba(245, 158, 11, 0.1)', color: '#F59E0B' }]}>SCENARIO 03</Text>
              <Text style={styles.scenarioTime}>~8s cycle</Text>
            </View>
            <Text style={styles.scenarioTitle}>No Providers (Radius & Price Expansion)</Text>
            <Text style={styles.scenarioDesc}>
              Customer requests wood repair in a remote location. Standard radius yields 0 matches. RecoveryAgent self-heals by expanding search to 15km, matching Bilal Woodworks, while PricingAgent adds a transparent travel mileage fee.
            </Text>
            <View style={[styles.actionBtn, { borderColor: '#F59E0B' }]}>
              {runningScenario === 3 ? (
                <Text style={[styles.actionBtnTextRunning, { color: '#F59E0B' }]}>Simulating step {scenarioStepIdx} / 5...</Text>
              ) : (
                <Text style={[styles.actionBtnText, { color: '#F59E0B' }]}>⚖️ Fire Radius Search Expansion</Text>
              )}
            </View>
          </TouchableOpacity>

          <View style={{ height: 60 }} />
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  bg: { flex: 1, backgroundColor: '#05070F' },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: '#1E293B'
  },
  title: { fontSize: 22, fontWeight: '800', color: '#F8FAFC', letterSpacing: -0.5 },
  subtitle: { fontSize: 12, color: '#64748B', marginTop: 2 },
  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.2)'
  },
  liveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#10B981' },
  liveText: { fontSize: 9, fontWeight: '800', color: '#10B981', letterSpacing: 0.5 },
  
  // Tabs
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: '#0F172A',
    marginHorizontal: Spacing.xl,
    marginTop: Spacing.md,
    borderRadius: Radius.md,
    padding: 4,
    borderWidth: 1,
    borderColor: '#1E293B'
  },
  tabButton: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: Radius.sm
  },
  activeTabButton: {
    backgroundColor: '#1E293B'
  },
  tabText: {
    fontSize: 13,
    color: '#64748B',
    fontWeight: '700'
  },
  activeTabText: {
    color: '#F8FAFC'
  },

  // Scroll details
  scroll: { flex: 1, paddingHorizontal: Spacing.xl, marginTop: Spacing.md },
  scrollContent: { paddingBottom: Spacing.xl },
  sectionTitle: {
    fontSize: 10,
    fontWeight: '800',
    color: '#3B82F6',
    letterSpacing: 1.0,
    marginTop: Spacing.md,
    marginBottom: Spacing.sm,
    paddingLeft: 2
  },

  // Active sessions scroll
  sessionScrollContainer: {
    paddingVertical: Spacing.xs,
    gap: Spacing.sm
  },
  sessionBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0E1324',
    borderColor: '#1E293B',
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: Radius.full
  },
  sessionBadgeActive: {
    borderColor: '#3B82F6',
    backgroundColor: 'rgba(59, 130, 246, 0.1)'
  },
  sessionBadgeText: {
    fontSize: 11,
    color: '#64748B',
    fontWeight: '700'
  },
  sessionBadgeTextActive: {
    color: '#F8FAFC'
  },

  // Telemetry Log Cards
  logCard: {
    backgroundColor: '#0E1324',
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
    ...Shadows.sm
  },
  logHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md
  },
  logAgentInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md
  },
  logIconBg: {
    width: 32,
    height: 32,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center'
  },
  logAgentName: {
    fontSize: 13,
    fontWeight: '800',
    color: '#F8FAFC'
  },
  logAction: {
    fontSize: 10,
    color: '#64748B',
    fontWeight: '600',
    marginTop: 1
  },
  logStageBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.full
  },
  logStageText: {
    fontSize: 8,
    fontWeight: '900',
    letterSpacing: 0.5
  },
  fieldSection: {
    marginBottom: Spacing.sm
  },
  fieldLabel: {
    fontSize: 9,
    fontWeight: '800',
    color: '#475569',
    letterSpacing: 0.5,
    marginBottom: 2
  },
  fieldText: {
    fontSize: 12,
    color: '#94A3B8',
    lineHeight: 16,
    fontWeight: '500'
  },
  logDivider: {
    height: 1,
    backgroundColor: '#1E293B',
    marginVertical: Spacing.sm
  },
  logMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  logToolLabel: {
    fontSize: 9,
    color: '#475569',
    fontWeight: '700',
    marginBottom: 2
  },
  logToolVal: {
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    color: '#60A5FA',
    fontSize: 11,
    fontWeight: '700'
  },
  logConfText: {
    fontSize: 11,
    color: '#10B981',
    fontWeight: '800'
  },
  fallbackBox: {
    backgroundColor: 'rgba(245, 158, 11, 0.1)',
    borderColor: 'rgba(245, 158, 11, 0.2)',
    borderWidth: 1,
    borderRadius: Radius.sm,
    padding: 6,
    marginTop: Spacing.sm,
    alignItems: 'center'
  },
  fallbackText: {
    fontSize: 9,
    color: '#F59E0B',
    fontWeight: '900',
    letterSpacing: 0.5
  },

  // Judge Console Screen
  instructionsCard: {
    backgroundColor: '#0F172A',
    borderColor: '#1E293B',
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: Spacing.lg,
    marginBottom: Spacing.lg
  },
  instructionsTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: '#F8FAFC',
    letterSpacing: 0.5,
    marginBottom: 6
  },
  instructionsDesc: {
    fontSize: 12,
    color: '#64748B',
    lineHeight: 18
  },
  scenarioCard: {
    backgroundColor: '#0E1324',
    borderColor: '#1E293B',
    borderWidth: 1,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
    ...Shadows.md
  },
  scenarioCardRunning: {
    borderColor: '#3B82F6',
    borderWidth: 1.5
  },
  scenarioCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.sm
  },
  scenarioBadge: {
    fontSize: 9,
    fontWeight: '800',
    backgroundColor: 'rgba(59, 130, 246, 0.1)',
    color: '#3B82F6',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radius.sm
  },
  scenarioTime: {
    fontSize: 11,
    color: '#475569',
    fontWeight: '700'
  },
  scenarioTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#F8FAFC',
    marginBottom: 4
  },
  scenarioDesc: {
    fontSize: 12,
    color: '#64748B',
    lineHeight: 18,
    marginBottom: Spacing.md
  },
  actionBtn: {
    borderWidth: 1,
    borderColor: '#3B82F6',
    borderRadius: Radius.md,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#05070F'
  },
  actionBtnText: {
    fontSize: 12,
    color: '#3B82F6',
    fontWeight: '800'
  },
  actionBtnTextRunning: {
    fontSize: 12,
    color: '#94A3B8',
    fontWeight: '800'
  }
});
