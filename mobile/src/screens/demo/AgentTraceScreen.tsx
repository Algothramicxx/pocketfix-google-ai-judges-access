import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, Platform, Animated } from 'react-native';
import { collection, query, orderBy, limit, onSnapshot } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { EmptyState } from '../../components/EmptyState';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Spacing, Radius, Shadows, Typography } from '../../theme/tokens';

const AGENTS: Record<string, { color: string; bg: string; icon: string; phase: string; description: string }> = {
  IntentAgent:             { color: '#3B82F6', bg: '#EFF6FF', icon: '🧠', phase: 'OBSERVE', description: 'Extracts customer request parameters and Roman Urdu keywords.' },
  MatchingAgent:           { color: '#10B981', bg: '#ECFDF5', icon: '🎯', phase: 'REASON', description: 'Scores service providers based on distance, rating, and load.' },
  SchedulingAgent:         { color: '#8B5CF6', bg: '#F5F3FF', icon: '📅', phase: 'DECIDE', description: 'Finds optimal slots and handles real-time calendar synchronization.' },
  ConflictResolutionAgent: { color: '#F59E0B', bg: '#FFFBEB', icon: '⚖️', phase: 'ACT', description: 'Manages dynamic retries and prevents double-booking disputes.' },
  FallbackAgent:           { color: '#EF4444', bg: '#FEF2F2', icon: '🔄', phase: 'RECOVER', description: 'Ensures system recovery using robust rule-based parsing fallbacks.' },
  RecoveryAgent:           { color: '#8B5CF6', bg: '#F5F3FF', icon: '🛠', phase: 'RECOVER', description: 'Recovers orchestration flow following a process exception.' },
  NotificationAgent:       { color: '#06B6D4', bg: '#ECFEFF', icon: '🔔', phase: 'ACT', description: 'Sends real-time SMS/Push notifications across dispatch cycles.' },
  Orchestrator:            { color: '#F59E0B', bg: '#FFFBEB', icon: '🤖', phase: 'ORCHESTRATE', description: 'Supervises workflow pipelines and checks trace telemetry.' },
};

const ACTIONS: Record<string, string> = {
  ExtractIntent: 'Extracted User Intent',
  RankProviders: 'Ranked & Scored Providers',
  DispatchJob: 'Dispatched to Best Match',
  HandleProviderRejection: 'Handling Rejection Flow',
  ReassignProvider: 'Selected Dynamic Replacement',
  JobCompleted: 'Completed Booking Lifecycle',
  NoProvidersFound: 'Unavailable Provider Recovery',
  RuleBasedParsing: 'Activated Intent Parsing Fallback',
  CancelBooking: 'System Cancel Recovery',
  ReceiveBooking: 'Received Booking Request',
  InvalidTransitionBlocked: 'Blocked Invalid State Transition',
  ProviderAccepted: 'Provider Match Accepted',
};

const PHASE_COLORS: Record<string, { bg: string; text: string; border: string }> = {
  OBSERVE:     { bg: 'rgba(59, 130, 246, 0.1)', text: '#60A5FA', border: 'rgba(59, 130, 246, 0.2)' },
  REASON:      { bg: 'rgba(16, 185, 129, 0.1)', text: '#34D399', border: 'rgba(16, 185, 129, 0.2)' },
  DECIDE:      { bg: 'rgba(139, 92, 246, 0.1)', text: '#A78BFA', border: 'rgba(139, 92, 246, 0.2)' },
  ACT:         { bg: 'rgba(245, 158, 11, 0.1)', text: '#FBBF24', border: 'rgba(245, 158, 11, 0.2)' },
  RECOVER:     { bg: 'rgba(239, 68, 68, 0.1)',  text: '#F87171', border: 'rgba(239, 68, 68, 0.2)' },
  ORCHESTRATE: { bg: 'rgba(245, 158, 11, 0.1)', text: '#FBBF24', border: 'rgba(245, 158, 11, 0.2)' },
};

export default function AgentTraceScreen() {
  const [traces, setTraces] = useState<any[]>([]);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const insets = useSafeAreaInsets();
  const [activePhase, setActivePhase] = useState<string>('OBSERVE');

  useEffect(() => {
    const q = query(collection(db, 'agentTraces'), orderBy('timestamp', 'desc'), limit(25));
    const unsub = onSnapshot(q, (snap) => {
      const data = snap.docs.map((d) => ({ id: d.id, ...d.data() })) as any[];
      setTraces(data);
      if (data.length > 0) {
        const latestTrace = data[0];
        const cfg = AGENTS[latestTrace.agentName] || { phase: 'OBSERVE' };
        setActivePhase(cfg.phase);
      }
    });
    return () => unsub();
  }, []);

  const getCfg = (n: string) => AGENTS[n] || { color: '#94A3B8', bg: 'rgba(148, 163, 184, 0.1)', icon: '⚙️', phase: 'ACT', description: 'Internal orchestrator process.' };

  const formatIO = (io: any) => {
    if (!io) return 'null';
    try {
      if (typeof io === 'string') {
        const parsed = JSON.parse(io);
        return JSON.stringify(parsed, null, 2);
      }
      return JSON.stringify(io, null, 2);
    } catch (e) {
      if (typeof io === 'object') {
        return JSON.stringify(io, null, 2);
      }
      return String(io);
    }
  };

  return (
    <View style={[styles.bg, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Orchestration Trace</Text>
          <Text style={styles.subtitle}>Real-time Agentic Pipeline Telemetry</Text>
        </View>
        <View style={styles.liveBadge}>
          <View style={styles.liveDot} />
          <Text style={styles.liveText}>SYSTEM LIVE</Text>
        </View>
      </View>

      {/* Stepper Pipeline Timeline Map */}
      <View style={styles.stepperContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.stepperScroll}>
          {['OBSERVE', 'REASON', 'DECIDE', 'ACT', 'RECOVER'].map((phase, i) => {
            const isActive = activePhase === phase;
            const pc = PHASE_COLORS[phase];
            return (
              <View key={phase} style={styles.stepWrapper}>
                <View style={[
                  styles.stepBubble,
                  isActive && { borderColor: pc.text, backgroundColor: pc.bg },
                  !isActive && { borderColor: '#334155' }
                ]}>
                  <Text style={[
                    styles.stepNumber,
                    isActive ? { color: pc.text } : { color: '#475569' }
                  ]}>{i + 1}</Text>
                  <Text style={[
                    styles.stepLabel,
                    isActive ? { color: '#F8FAFC', fontWeight: '800' } : { color: '#64748B' }
                  ]}>{phase}</Text>
                </View>
                {i < 4 && <View style={[styles.stepConnector, isActive && { backgroundColor: pc.text }]} />}
              </View>
            );
          })}
        </ScrollView>
      </View>

      {traces.length === 0 ? (
        <EmptyState icon="🔍" title="Listening for Agent telemetry..." subtitle="State transitions appear as the AI agent resolves bookings." />
      ) : (
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          {traces.map((t, idx) => {
            const cfg = getCfg(t.agentName);
            const pc = PHASE_COLORS[cfg.phase];
            const isExpanded = expandedId === t.id;

            return (
              <TouchableOpacity
                key={t.id}
                activeOpacity={0.9}
                style={[
                  styles.traceCard,
                  isExpanded && { borderColor: cfg.color, borderWidth: 1 }
                ]}
                onPress={() => setExpandedId(isExpanded ? null : t.id)}
              >
                {/* Visual Pipeline Stage Indicator Accent */}
                <View style={[styles.stageAccent, { backgroundColor: cfg.color }]} />

                <View style={styles.cardContent}>
                  {/* Top Header Row */}
                  <View style={styles.cardHeader}>
                    <View style={styles.agentMeta}>
                      <View style={[styles.agentIconWrap, { backgroundColor: cfg.bg }]}>
                        <Text style={{ fontSize: 16 }}>{cfg.icon}</Text>
                      </View>
                      <View>
                        <Text style={styles.agentName}>{t.agentName.replace('Agent', '')}</Text>
                        <Text style={styles.actionTitle}>{ACTIONS[t.action] || t.action}</Text>
                      </View>
                    </View>

                    <View style={[styles.phasePill, { backgroundColor: pc.bg, borderColor: pc.border }]}>
                      <Text style={[styles.phaseText, { color: pc.text }]}>{cfg.phase}</Text>
                    </View>
                  </View>

                  {/* Short Reasoning Preview */}
                  <Text style={styles.reasoningPreview} numberOfLines={isExpanded ? undefined : 2}>
                    {t.reasoning || 'Executing system logic parameters.'}
                  </Text>

                  {/* Expansion Details Drawer */}
                  {isExpanded && (
                    <View style={styles.drawer}>
                      {/* Description */}
                      <Text style={styles.agentDescription}>{cfg.description}</Text>

                      {/* Technical Input/Output Monospace Visualizers */}
                      <View style={styles.telemetryGrid}>
                        <View style={styles.telemetryCard}>
                          <Text style={styles.telemetryTitle}>INPUT TELEMETRY</Text>
                          <ScrollView style={styles.codeContainer} nestedScrollEnabled={true}>
                            <Text style={styles.codeText}>{formatIO(t.input)}</Text>
                          </ScrollView>
                        </View>
                        
                        <View style={styles.telemetryCard}>
                          <Text style={styles.telemetryTitle}>OUTPUT DETERMINATION</Text>
                          <ScrollView style={styles.codeContainer} nestedScrollEnabled={true}>
                            <Text style={styles.codeText}>{formatIO(t.output)}</Text>
                          </ScrollView>
                        </View>
                      </View>
                    </View>
                  )}

                  {/* Footer Row */}
                  <View style={styles.cardFooter}>
                    <Text style={styles.timestamp}>
                      ⏱ {(() => {
                        if (!t.timestamp) return 'JUST NOW';
                        try {
                          const date = t.timestamp.toDate ? t.timestamp.toDate() : new Date(t.timestamp);
                          return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
                        } catch (e) {
                          return 'JUST NOW';
                        }
                      })()}
                    </Text>
                    <Text style={styles.expandText}>
                      {isExpanded ? 'Collapse Details ▲' : 'View Payload Details ▼'}
                    </Text>
                  </View>
                </View>
              </TouchableOpacity>
            );
          })}
          <View style={{ height: 120 }} />
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  bg: { flex: 1, backgroundColor: '#090D16' },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: Spacing.xl, paddingVertical: Spacing.lg,
    borderBottomWidth: 1, borderBottomColor: '#1E293B',
  },
  title: { fontSize: 24, fontWeight: '800', color: '#F8FAFC', letterSpacing: -0.5 },
  subtitle: { fontSize: 13, color: '#64748B', marginTop: 2 },
  liveBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: 'rgba(16, 185, 129, 0.1)', paddingHorizontal: 10, paddingVertical: 5, borderRadius: Radius.full,
    borderWidth: 1, borderColor: 'rgba(16, 185, 129, 0.2)'
  },
  liveDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#10B981' },
  liveText: { fontSize: 10, fontWeight: '800', color: '#10B981', letterSpacing: 0.5 },
  
  // Pipeline Stepper
  stepperContainer: {
    backgroundColor: '#0F172A', paddingVertical: Spacing.md,
    borderBottomWidth: 1, borderBottomColor: '#1E293B'
  },
  stepperScroll: {
    paddingHorizontal: Spacing.xl, alignItems: 'center'
  },
  stepWrapper: {
    flexDirection: 'row', alignItems: 'center'
  },
  stepBubble: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingVertical: 6, paddingHorizontal: 12, borderRadius: Radius.full,
    borderWidth: 1.5,
  },
  stepNumber: {
    fontSize: 11, fontWeight: '800',
  },
  stepLabel: {
    fontSize: 11, fontWeight: '700', letterSpacing: 0.5
  },
  stepConnector: {
    width: 24, height: 2, backgroundColor: '#334155', marginHorizontal: 8
  },

  // Traces list
  scroll: { padding: Spacing.xl, gap: Spacing.md },
  traceCard: {
    backgroundColor: '#111827', borderRadius: Radius.xl, overflow: 'hidden',
    flexDirection: 'row', borderColor: '#1E293B', borderWidth: 1,
    ...Shadows.sm
  },
  stageAccent: {
    width: 5, height: '100%'
  },
  cardContent: {
    flex: 1, padding: Spacing.lg
  },
  cardHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start',
    marginBottom: Spacing.md
  },
  agentMeta: {
    flexDirection: 'row', gap: Spacing.md, alignItems: 'center'
  },
  agentIconWrap: {
    width: 36, height: 36, borderRadius: Radius.md,
    alignItems: 'center', justifyContent: 'center'
  },
  agentName: {
    fontSize: 14, fontWeight: '800', color: '#F8FAFC'
  },
  actionTitle: {
    fontSize: 12, color: '#64748B', marginTop: 1, fontWeight: '600'
  },
  phasePill: {
    paddingHorizontal: 8, paddingVertical: 4, borderRadius: Radius.full,
    borderWidth: 1,
  },
  phaseText: {
    fontSize: 9, fontWeight: '800', letterSpacing: 0.5
  },
  reasoningPreview: {
    fontSize: 14, color: '#94A3B8', lineHeight: 20, marginBottom: Spacing.md,
    fontWeight: '500'
  },
  
  // Expand details
  drawer: {
    paddingTop: Spacing.md, borderTopWidth: 1, borderTopColor: '#1E293B',
    marginBottom: Spacing.md
  },
  agentDescription: {
    fontSize: 12, color: '#64748B', lineHeight: 18, marginBottom: Spacing.md
  },
  telemetryGrid: {
    gap: Spacing.md
  },
  telemetryCard: {
    flex: 1, backgroundColor: '#0B0F17', borderRadius: Radius.md,
    padding: Spacing.md, borderColor: '#1E293B', borderWidth: 1
  },
  telemetryTitle: {
    fontSize: 10, fontWeight: '800', color: '#64748B', letterSpacing: 0.8,
    marginBottom: Spacing.sm
  },
  codeContainer: {
    maxHeight: 120, minHeight: 40
  },
  codeText: {
    fontSize: 11, color: '#38BDF8', fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    lineHeight: 16
  },

  // Footer
  cardFooter: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center'
  },
  timestamp: {
    fontSize: 11, color: '#475569', fontWeight: '600'
  },
  expandText: {
    fontSize: 12, color: '#3B82F6', fontWeight: '700'
  }
});
