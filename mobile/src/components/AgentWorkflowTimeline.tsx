import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Platform } from 'react-native';
import { Colors, Spacing, Radius, Shadows, Typography } from '../theme/tokens';

export interface WorkflowStep {
  agent: 'IntentAgent' | 'VisionDiagnosisAgent' | 'SafetyAgent' | 'MatchingAgent' | 'SchedulingAgent' | 'PricingAgent' | 'BookingAgent' | 'RecoveryAgent' | 'DisputeAgent';
  stage: 'OBSERVE' | 'REASON' | 'PLAN' | 'DECIDE' | 'ACT' | 'RECOVER' | 'VERIFY';
  observation?: string;
  reasoning?: string;
  decision?: string;
  action?: string;
  toolUsed?: string;
  toolInput?: any;
  toolOutput?: any;
  confidence?: string;
  fallbackTriggered?: boolean;
}

interface AgentWorkflowTimelineProps {
  steps: WorkflowStep[];
  activeAgent?: string;
  globalConfidence?: string;
  matchConfidence?: string;
  safetyRisk?: 'Low' | 'Medium' | 'High';
  schedulingConfidence?: string;
}

const CORE_AGENTS: Record<string, { label: string; icon: string; color: string; bg: string; desc: string; defaultTool: string }> = {
  IntentAgent: { label: 'Intent', icon: '🧠', color: '#3B82F6', bg: '#EFF6FF', desc: 'Parses user requests and normalizes multilingual/Roman Urdu inputs.', defaultTool: 'extractIntent()' },
  VisionDiagnosisAgent: { label: 'Vision', icon: '👁️', color: '#8B5CF6', bg: '#F5F3FF', desc: 'Performs Gemini Vision analysis on images of home damage.', defaultTool: 'analyzeRepairImage()' },
  SafetyAgent: { label: 'Safety', icon: '🛡️', color: '#EF4444', bg: '#FEF2F2', desc: 'Identifies home repair hazards, flags severity, and triggers safety locks.', defaultTool: 'assessHazardLevel()' },
  MatchingAgent: { label: 'Match', icon: '🎯', color: '#10B981', bg: '#ECFDF5', desc: 'Conducts multi-factor provider ranking, factoring in workloads and fairness.', defaultTool: 'findProvidersByRadius()' },
  SchedulingAgent: { label: 'Schedule', icon: '📅', color: '#F59E0B', bg: '#FFFBEB', desc: 'Prevents conflicts, enforces travel buffers, and suggests slots.', defaultTool: 'checkProviderCalendar()' },
  PricingAgent: { label: 'Pricing', icon: '💵', color: '#EC4899', bg: '#FDF2F8', desc: 'Computes dynamic, transparent rates based on distance and urgency.', defaultTool: 'calculateDynamicPricing()' },
  BookingAgent: { label: 'Booking', icon: '🚗', color: '#06B6D4', bg: '#ECFEFF', desc: 'Dispatches jobs, triggers notifications, and tracks live GPS simulator steps.', defaultTool: 'dispatchJob()' },
  RecoveryAgent: { label: 'Recovery', icon: '🔄', color: '#6366F1', bg: '#EEF2FF', desc: 'Automatically heals failures, handles reassignments, and manages fallbacks.', defaultTool: 'expandSearchRadius()' },
  DisputeAgent: { label: 'Dispute', icon: '⚖️', color: '#84CC16', bg: '#F7FEE7', desc: 'Evaluates proof of completion, manages auto-refunds, and handles complaints.', defaultTool: 'evaluateDisputeLogs()' }
};

export default function AgentWorkflowTimeline({
  steps,
  activeAgent,
  globalConfidence = '91%',
  matchConfidence = '88%',
  safetyRisk = 'Low',
  schedulingConfidence = 'High'
}: AgentWorkflowTimelineProps) {
  const [selectedAgent, setSelectedAgent] = useState<string | null>(null);

  // Map step data for easy lookup
  const stepMap = React.useMemo(() => {
    const map: Record<string, WorkflowStep> = {};
    steps.forEach((s) => {
      map[s.agent] = s;
    });
    return map;
  }, [steps]);

  const handleAgentPress = (agentKey: string) => {
    setSelectedAgent(selectedAgent === agentKey ? null : agentKey);
  };

  const getSafetyRiskColor = (risk: string) => {
    if (risk === 'High') return '#EF4444';
    if (risk === 'Medium') return '#F59E0B';
    return '#10B981';
  };

  return (
    <View style={styles.container}>
      {/* Global AI Confidence Panel */}
      <View style={styles.hudGrid}>
        <View style={styles.hudCard}>
          <Text style={styles.hudLabel}>INTENT CONF.</Text>
          <Text style={[styles.hudValue, { color: '#3B82F6' }]}>{globalConfidence}</Text>
        </View>
        <View style={styles.hudCard}>
          <Text style={styles.hudLabel}>MATCH CONF.</Text>
          <Text style={[styles.hudValue, { color: '#10B981' }]}>{matchConfidence}</Text>
        </View>
        <View style={styles.hudCard}>
          <Text style={styles.hudLabel}>SAFETY RISK</Text>
          <Text style={[styles.hudValue, { color: getSafetyRiskColor(safetyRisk) }]}>{safetyRisk}</Text>
        </View>
        <View style={styles.hudCard}>
          <Text style={styles.hudLabel}>SCHEDULING</Text>
          <Text style={[styles.hudValue, { color: '#F59E0B' }]}>{schedulingConfidence}</Text>
        </View>
      </View>

      {/* Horizontal Agent Nodes Track */}
      <Text style={styles.sectionTitle}>✦ ANTIGRAVITY MULTI-AGENT PIPELINE</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.scrollContainer}>
        {Object.keys(CORE_AGENTS).map((agentKey, idx) => {
          const cfg = CORE_AGENTS[agentKey];
          const hasBeenActive = !!stepMap[agentKey];
          const isCurrentlyActive = activeAgent === agentKey || (steps.length > 0 && steps[steps.length - 1].agent === agentKey && !activeAgent);
          const isSelected = selectedAgent === agentKey;

          return (
            <View key={agentKey} style={styles.nodeWrapper}>
              <TouchableOpacity
                activeOpacity={0.8}
                style={[
                  styles.nodeCard,
                  hasBeenActive && { borderColor: cfg.color, backgroundColor: 'rgba(30, 41, 59, 0.6)' },
                  isCurrentlyActive && { borderColor: cfg.color, borderWidth: 2, ...Shadows.glow, shadowColor: cfg.color },
                  isSelected && { backgroundColor: '#1E293B' }
                ]}
                onPress={() => handleAgentPress(agentKey)}
              >
                <View style={[styles.iconContainer, { backgroundColor: cfg.bg }]}>
                  <Text style={{ fontSize: 18 }}>{cfg.icon}</Text>
                </View>
                <Text style={[styles.nodeLabel, hasBeenActive ? { color: '#F8FAFC' } : { color: '#64748B' }]}>{cfg.label}</Text>
                
                {/* Active Indicator Pin */}
                {isCurrentlyActive && (
                  <View style={[styles.pulseDot, { backgroundColor: cfg.color }]} />
                )}
                
                {/* Step Stage Badge */}
                {hasBeenActive && (
                  <View style={[styles.stageBadge, { backgroundColor: cfg.color }]}>
                    <Text style={styles.stageBadgeText}>{stepMap[agentKey].stage}</Text>
                  </View>
                )}
              </TouchableOpacity>

              {idx < Object.keys(CORE_AGENTS).length - 1 && (
                <View style={[
                  styles.connectorLine,
                  hasBeenActive && { backgroundColor: cfg.color }
                ]} />
              )}
            </View>
          );
        })}
      </ScrollView>

      {/* Detailed Inspection Drawer */}
      {selectedAgent && (() => {
        const cfg = CORE_AGENTS[selectedAgent];
        const step = stepMap[selectedAgent];

        return (
          <View style={[styles.drawerContainer, { borderColor: cfg.color }]}>
            <View style={styles.drawerHeader}>
              <Text style={styles.drawerTitle}>{cfg.icon} {selectedAgent} Telemetry</Text>
              <TouchableOpacity onPress={() => setSelectedAgent(null)}>
                <Text style={styles.closeText}>✕ Close</Text>
              </TouchableOpacity>
            </View>
            <Text style={styles.drawerDesc}>{cfg.desc}</Text>

            {step ? (
              <View style={styles.telemetrySection}>
                <View style={styles.telemetryRow}>
                  <Text style={styles.telemetryLabel}>ACTIVE TOOL:</Text>
                  <Text style={styles.telemetryVal}>{step.toolUsed || cfg.defaultTool}</Text>
                </View>

                {step.toolInput && (
                  <View style={styles.payloadBox}>
                    <Text style={styles.payloadTitle}>TOOL INPUT:</Text>
                    <ScrollView style={styles.codeScroll} nestedScrollEnabled={true}>
                      <Text style={styles.codeText}>{JSON.stringify(step.toolInput, null, 2)}</Text>
                    </ScrollView>
                  </View>
                )}

                {step.toolOutput && (
                  <View style={styles.payloadBox}>
                    <Text style={styles.payloadTitle}>TOOL OUTPUT:</Text>
                    <ScrollView style={styles.codeScroll} nestedScrollEnabled={true}>
                      <Text style={styles.codeText}>{JSON.stringify(step.toolOutput, null, 2)}</Text>
                    </ScrollView>
                  </View>
                )}

                <View style={styles.reasoningBox}>
                  <Text style={styles.reasoningTitle}>REASONING LOG:</Text>
                  <Text style={styles.reasoningText}>{step.reasoning || 'No reasoning log provided.'}</Text>
                </View>

                <View style={styles.telemetryRow}>
                  <Text style={styles.telemetryLabel}>DETERMINATION:</Text>
                  <Text style={[styles.telemetryVal, { color: '#E2E8F0', fontWeight: '800' }]}>{step.decision || 'Awaiting decision'}</Text>
                </View>
              </View>
            ) : (
              <View style={styles.inactiveSection}>
                <Text style={styles.inactiveText}>⌛ Agent has not been triggered in the current session cycle.</Text>
                <Text style={styles.inactiveSub}>Default Tool Signature: <Text style={{ fontFamily: 'monospace', color: '#6366F1' }}>{cfg.defaultTool}</Text></Text>
              </View>
            )}
          </View>
        );
      })()}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#0A0E1A',
    borderRadius: Radius.lg,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: '#1E293B',
    marginBottom: Spacing.md,
    ...Shadows.md
  },
  hudGrid: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginBottom: Spacing.md
  },
  hudCard: {
    flex: 1,
    backgroundColor: '#0F172A',
    borderColor: '#1E293B',
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: Spacing.sm,
    alignItems: 'center',
    justifyContent: 'center'
  },
  hudLabel: {
    fontSize: 8,
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: 0.5,
    marginBottom: 2
  },
  hudValue: {
    fontSize: 13,
    fontWeight: '900'
  },
  sectionTitle: {
    fontSize: 10,
    fontWeight: '800',
    color: '#3B82F6',
    letterSpacing: 1.0,
    marginBottom: Spacing.sm,
    paddingLeft: 2
  },
  scrollContainer: {
    paddingVertical: Spacing.sm,
    alignItems: 'center'
  },
  nodeWrapper: {
    flexDirection: 'row',
    alignItems: 'center'
  },
  nodeCard: {
    width: 64,
    height: 76,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: '#334155',
    backgroundColor: '#0F172A',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 6,
    position: 'relative'
  },
  iconContainer: {
    width: 32,
    height: 32,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4
  },
  nodeLabel: {
    fontSize: 9,
    fontWeight: '800',
    textAlign: 'center'
  },
  pulseDot: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 6,
    height: 6,
    borderRadius: 3
  },
  stageBadge: {
    position: 'absolute',
    bottom: -6,
    paddingHorizontal: 4,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center'
  },
  stageBadgeText: {
    fontSize: 7,
    fontWeight: '900',
    color: '#FFF'
  },
  connectorLine: {
    width: 16,
    height: 2,
    backgroundColor: '#334155'
  },
  drawerContainer: {
    marginTop: Spacing.md,
    backgroundColor: '#0F172A',
    borderRadius: Radius.md,
    borderWidth: 1,
    padding: Spacing.md
  },
  drawerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.sm
  },
  drawerTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#F8FAFC'
  },
  closeText: {
    fontSize: 11,
    color: '#94A3B8',
    fontWeight: '700'
  },
  drawerDesc: {
    fontSize: 12,
    color: '#64748B',
    lineHeight: 18,
    marginBottom: Spacing.md
  },
  telemetrySection: {
    gap: Spacing.sm
  },
  telemetryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm
  },
  telemetryLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: 0.5
  },
  telemetryVal: {
    fontSize: 11,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    color: '#60A5FA',
    fontWeight: '700'
  },
  payloadBox: {
    backgroundColor: '#0A0E1A',
    borderColor: '#1E293B',
    borderWidth: 1,
    borderRadius: Radius.sm,
    padding: Spacing.sm
  },
  payloadTitle: {
    fontSize: 9,
    fontWeight: '800',
    color: '#64748B',
    marginBottom: 4
  },
  codeScroll: {
    maxHeight: 100
  },
  codeText: {
    fontSize: 10,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    color: '#34D399',
    lineHeight: 14
  },
  reasoningBox: {
    backgroundColor: '#1E293B',
    borderRadius: Radius.sm,
    padding: Spacing.sm
  },
  reasoningTitle: {
    fontSize: 9,
    fontWeight: '800',
    color: '#94A3B8',
    marginBottom: 4
  },
  reasoningText: {
    fontSize: 11,
    color: '#E2E8F0',
    lineHeight: 16
  },
  inactiveSection: {
    alignItems: 'center',
    paddingVertical: Spacing.md,
    gap: Spacing.sm
  },
  inactiveText: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '600',
    textAlign: 'center'
  },
  inactiveSub: {
    fontSize: 11,
    color: '#475569'
  }
});
