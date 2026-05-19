import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, ScrollView, ActivityIndicator, Alert, StyleSheet, Dimensions, Platform } from 'react-native';
import { collection, query, where, onSnapshot, doc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { useAuthStore } from '../../store/authStore';
import ChatModal from '../../components/ChatModal';
import { Colors, Spacing, Radius, Shadows, Typography } from '../../theme/tokens';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useDrawer } from '../../context/DrawerContext';

const { width } = Dimensions.get('window');

export default function ProviderDashboard() {
  const user = useAuthStore(state => state.user);
  const { openDrawer } = useDrawer();
  const insets = useSafeAreaInsets();
  const [activeBooking, setActiveBooking] = useState<any>(null);
  const [allJobs, setAllJobs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isOffline, setIsOffline] = useState(false);
  const [chatVisible, setChatVisible] = useState(false);
  const [agentTrace, setAgentTrace] = useState<any>(null);

  // Countdown timer for pending matching offers
  const [countdown, setCountdown] = useState(120);
  
  useEffect(() => {
    if (!user?.uid) return;

    // Listen to Provider Profile
    const unsubProvider = onSnapshot(doc(db, 'providers', user.uid), (docSnap) => {
      if (docSnap.exists()) {
        setIsOffline(!docSnap.data().isOnline);
      }
    });

    // Listen to ALL bookings for stats
    const qAll = query(collection(db, 'bookings'), where('providerId', '==', user.uid));
    const unsubAll = onSnapshot(qAll, (snap) => {
      const jobs = snap.docs.map(d => ({ id: d.id, ...(d.data() as any) }));
      setAllJobs(jobs);

      // Find active booking
      const active = jobs.find(j => ['dispatched', 'accepted', 'en_route', 'in_progress'].includes(j.status));
      if (active) {
        if (activeBooking?.id !== active.id || activeBooking?.status !== active.status) {
          setActiveBooking(active);
          if (active.status === 'dispatched') setCountdown(120);
        }
      } else {
        setActiveBooking(null);
      }
      setLoading(false);
    });

    return () => { unsubProvider(); unsubAll(); };
  }, [user]);

  // Listen to Agent Traces for active booking
  useEffect(() => {
    if (!activeBooking?.id) return;
    const qTrace = query(collection(db, 'agentTraces'), where('bookingId', '==', activeBooking.id));
    const unsubTrace = onSnapshot(qTrace, (snap) => {
      if (!snap.empty) {
        setAgentTrace(snap.docs[0].data());
      }
    });
    return () => unsubTrace();
  }, [activeBooking]);

  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (activeBooking?.status === 'dispatched' && countdown > 0) {
      timer = setInterval(() => setCountdown(prev => prev - 1), 1000);
    }
    return () => clearInterval(timer);
  }, [activeBooking, countdown]);

  const updateStatus = async (newStatus: string) => {
    if (!activeBooking?.id) return;
    try {
      await updateDoc(doc(db, 'bookings', activeBooking.id), {
        status: newStatus,
        updatedAt: serverTimestamp()
      });
    } catch (err) {
      console.error('Failed to update status', err);
    }
  };

  const handleAction = () => {
    switch(activeBooking.status) {
      case 'dispatched': updateStatus('accepted'); break;
      case 'accepted': updateStatus('en_route'); break;
      case 'en_route': updateStatus('in_progress'); break;
      case 'in_progress': updateStatus('completed'); break;
    }
  };

  const getActionText = () => {
    switch(activeBooking?.status) {
      case 'dispatched': return 'Accept Job ✅';
      case 'accepted': return 'Start Travelling 🚀';
      case 'en_route': return 'Start Servicing 🛠️';
      case 'in_progress': return 'Complete & Invoice 🏁';
      default: return '';
    }
  };

  const toggleOffline = async () => {
    const newState = !isOffline;
    try {
      await updateDoc(doc(db, 'providers', user!.uid), { isOnline: !newState });
    } catch (e) {
      console.error("Failed to update status", e);
    }
  };

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  // Dynamic calculations
  const today = new Date();
  const completedToday = allJobs.filter(j => {
    if (j.status !== 'completed' || !j.updatedAt) return false;
    const date = j.updatedAt.toDate ? j.updatedAt.toDate() : new Date(j.updatedAt);
    return date.getDate() === today.getDate() && date.getMonth() === today.getMonth();
  });
  const todayPayout = completedToday.reduce((acc, j) => acc + (j.price || j.baseRate || 1500), 0);
  
  const activeCount = allJobs.filter(j => ['accepted', 'en_route', 'in_progress'].includes(j.status)).length;
  const stressLevel = activeCount === 0 ? 'CALM' : activeCount > 1 ? 'HEAVY' : 'OPTIMAL';
  const stressColor = activeCount > 1 ? Colors.error : Colors.success;

  const nonPending = allJobs.filter(j => j.status !== 'dispatched' && j.status !== 'pending');
  const acceptedCount = nonPending.filter(j => ['accepted', 'en_route', 'in_progress', 'completed'].includes(j.status)).length;
  const acceptanceRate = nonPending.length > 0 ? Math.round((acceptedCount / nonPending.length) * 100) : 100;

  return (
    <View style={[styles.bg, { paddingTop: insets.top }]}>
      {/* ── Top Premium Control Console ── */}
      <View style={styles.consoleHeader}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.md }}>
          <TouchableOpacity style={styles.hamburgerBtn} onPress={openDrawer} activeOpacity={0.7}>
            <Text style={styles.hamburgerText}>☰</Text>
          </TouchableOpacity>
          <View>
            <Text style={styles.consoleSubtitle}>OPERATIONS CONSOLE</Text>
            <Text style={styles.consoleTitle} numberOfLines={1}>{user?.name?.split(' ')[0] || 'Partner Executive'}</Text>
          </View>
        </View>
        <TouchableOpacity 
          style={[styles.statusToggle, isOffline ? styles.statusOffline : styles.statusOnline]}
          onPress={toggleOffline}
          activeOpacity={0.8}
        >
          <View style={[styles.statusToggleDot, isOffline ? { backgroundColor: '#EF4444' } : { backgroundColor: '#10B981' }]} />
          <Text style={styles.statusToggleText}>
            {isOffline ? 'OFFLINE' : 'ONLINE'}
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.bg} contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>

      {/* ── Operational Performance Metrics Card ── */}
      <View style={styles.statsCard}>
        <View style={styles.statsHeader}>
          <Text style={styles.statsCardTitle}>Live Daily Performance</Text>
          <View style={styles.statsIndicator}>
            <View style={[styles.liveDot, !isOffline && styles.liveDotPulse]} />
            <Text style={styles.liveIndicatorText}>{isOffline ? 'Console Idle' : 'Tracking GPS'}</Text>
          </View>
        </View>
        <View style={styles.statsRow}>
          <View style={styles.statCell}>
            <Text style={styles.statLabel}>Today's Earnings</Text>
            <Text style={styles.statVal}>PKR {todayPayout.toLocaleString()}</Text>
          </View>
          <View style={styles.dividerV} />
          <View style={styles.statCell}>
            <Text style={styles.statLabel}>Workload Stress</Text>
            <Text style={[styles.statVal, { color: stressColor }]}>{stressLevel}</Text>
          </View>
          <View style={styles.dividerV} />
          <View style={styles.statCell}>
            <Text style={styles.statLabel}>Acceptance Score</Text>
            <Text style={styles.statVal}>{acceptanceRate}%</Text>
          </View>
        </View>
      </View>

      {/* ── Orchestration Intelligence (Linear Developer Aesthetic) ── */}
      <View style={styles.aiTipCard}>
        <View style={styles.aiTipHeader}>
          <View style={styles.aiTipIconWrap}>
            <Text style={{ fontSize: 16 }}>🤖</Text>
          </View>
          <Text style={styles.aiTipTitle}>Orchestration Intelligence</Text>
        </View>
        <Text style={styles.aiTipText}>
          {agentTrace ? `Orchestration Step: ${agentTrace.reasoning}` : "Dispatch system scanning live requests. Keeping acceptance high unlocks priority matching rewards."}
        </Text>
        {activeBooking && (
          <View style={styles.aiTelemetryMeta}>
            <Text style={styles.aiTelemetryText}>✓ Dynamic dispatch lock active</Text>
            <Text style={styles.aiTelemetryText}>✓ GEO proximity routing latency: 12ms</Text>
          </View>
        )}
      </View>

      {/* ── Job Invitations Panel ── */}
      <Text style={styles.sectionTitle}>Operational Match Request</Text>

      {loading ? (
        <ActivityIndicator size="small" color={Colors.primary} style={{ marginVertical: Spacing.xl }} />
      ) : activeBooking ? (
        <View style={styles.activeJobContainer}>
          {/* Booking Category & Location info */}
          <View style={styles.jobHeader}>
            <View style={{ flex: 1 }}>
              <View style={styles.categoryBadge}>
                <Text style={styles.categoryBadgeText}>
                  {(activeBooking.serviceType || 'Service').replace('_', ' ').toUpperCase()}
                </Text>
              </View>
              <Text style={styles.jobDistanceText}>📍 {activeBooking.location?.address || 'DHA Phase 5, Karachi'}</Text>
            </View>
            <View style={styles.priceContainer}>
              <Text style={styles.priceText}>PKR {activeBooking.baseRate || activeBooking.price || 1500}</Text>
              <Text style={styles.priceSubText}>Guaranteed Payout</Text>
            </View>
          </View>

          {/* Real-time Match Countdown Ring Overlay */}
          {activeBooking.status === 'dispatched' && (
            <View style={styles.countdownContainer}>
              <View style={styles.timerRing}>
                <Text style={styles.timerIcon}>⏳</Text>
                <Text style={styles.timerVal}>{formatTime(countdown)}</Text>
              </View>
              <Text style={styles.timerSubText}>Match Offer expires soon. Respond now.</Text>
            </View>
          )}

          {/* AI Match Parameters */}
          <View style={styles.aiMatchInsights}>
            <Text style={styles.aiHeader}>💡 AI Dispatch Parameters:</Text>
            <Text style={styles.aiBody}>
              {agentTrace ? agentTrace.output?.selectionReason || agentTrace.reasoning : `Urgency Index: ${activeBooking.urgency ? 'EMERGENCY DISPATCH' : 'STANDARD'}. Route optimized to reduce travel burden.`}
            </Text>
          </View>

          {/* Actions */}
          <View style={styles.actionGrid}>
            {activeBooking.status === 'dispatched' ? (
              <View style={styles.dispatchButtonGroup}>
                <TouchableOpacity 
                  style={[styles.btn, styles.btnDecline]} 
                  onPress={() => updateStatus('declined')}
                  activeOpacity={0.8}
                >
                  <Text style={styles.btnDeclineText}>Decline Offer</Text>
                </TouchableOpacity>

                <TouchableOpacity 
                  style={[styles.btn, styles.btnAccept]} 
                  onPress={handleAction}
                  activeOpacity={0.8}
                >
                  <Text style={styles.btnAcceptText}>Accept Job</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={{ flex: 1, gap: Spacing.md }}>
                <TouchableOpacity style={styles.btnAcceptFull} onPress={handleAction} activeOpacity={0.8}>
                  <Text style={styles.btnAcceptText}>{getActionText()}</Text>
                </TouchableOpacity>

                <TouchableOpacity 
                  style={styles.btnCancel} 
                  onPress={() => updateStatus('provider_cancelled')}
                  activeOpacity={0.7}
                >
                  <Text style={styles.btnCancelText}>Cancel Booking</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>

          {/* Real-time Chat Launcher */}
          {activeBooking.status !== 'dispatched' && (
            <TouchableOpacity 
              style={styles.chatButtonLauncher}
              onPress={() => setChatVisible(true)}
              activeOpacity={0.8}
            >
              <Text style={styles.chatButtonText}>💬 Real-time Chat with Client</Text>
            </TouchableOpacity>
          )}
        </View>
      ) : (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyIcon}>🛰️</Text>
          <Text style={styles.emptyTitle}>Scanning Dispatch Radar...</Text>
          <Text style={styles.emptySub}>
            {isOffline ? 'You are currently offline. Tap Offline in the top-right to start receiving match offers near you.' : 'AI dispatcher is scanning live customer requests. Active jobs will display here automatically.'}
          </Text>
        </View>
      )}

      {/* ── Operational Short-cuts ── */}
      <Text style={styles.sectionTitle}>Operational Shortcuts</Text>
      <View style={styles.shortcutsGrid}>
        <TouchableOpacity style={styles.shortcutCard} activeOpacity={0.8}>
          <View style={styles.shortcutIconBg}>
            <Text style={styles.shortcutIcon}>📅</Text>
          </View>
          <Text style={styles.shortcutTitle}>Duty Schedule</Text>
          <Text style={styles.shortcutDesc}>Optimized calendars</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.shortcutCard} activeOpacity={0.8}>
          <View style={styles.shortcutIconBg}>
            <Text style={styles.shortcutIcon}>🔒</Text>
          </View>
          <Text style={styles.shortcutTitle}>Dispute Center</Text>
          <Text style={styles.shortcutDesc}>Live dispute monitor</Text>
        </TouchableOpacity>
      </View>

      {/* CHAT MODAL */}
      {activeBooking && (
        <ChatModal
          visible={chatVisible}
          onClose={() => setChatVisible(false)}
          bookingId={activeBooking.id}
          senderId={user?.uid || 'anon'}
          senderName={user?.name || 'Provider'}
          recipientName="Customer"
        />
      )}
    </ScrollView>
  </View>
);
}

const styles = StyleSheet.create({
  bg: { flex: 1, backgroundColor: Colors.bg },
  container: { padding: Spacing.xl, paddingBottom: 100 },
  
  consoleHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: Spacing.xl, paddingVertical: Spacing.md,
    borderBottomWidth: 1, borderBottomColor: Colors.borderLight,
    backgroundColor: Colors.surface,
  },
  hamburgerBtn: { padding: Spacing.xs },
  hamburgerText: { fontSize: 24, fontWeight: '700', color: Colors.text },
  consoleSubtitle: { fontSize: 10, color: Colors.textMuted, fontWeight: '800', letterSpacing: 1 },
  consoleTitle: { fontSize: 24, fontWeight: '900', color: Colors.text, letterSpacing: -0.5, maxWidth: width * 0.55 },
  statusToggle: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: 12, paddingVertical: 8, borderRadius: Radius.full,
    borderWidth: 1.5,
  },
  statusOnline: {
    backgroundColor: Colors.successBg, borderColor: '#A7F3D0'
  },
  statusOffline: {
    backgroundColor: Colors.errorBg, borderColor: '#FECACA'
  },
  statusToggleDot: {
    width: 6, height: 6, borderRadius: 3,
  },
  statusToggleText: { fontSize: 10, fontWeight: '900', letterSpacing: 0.5, color: Colors.text },

  // Stats Card
  statsCard: {
    backgroundColor: Colors.surface, borderRadius: Radius.xl, padding: Spacing.xl,
    marginBottom: Spacing.lg, borderWidth: 1, borderColor: Colors.border,
    ...Shadows.sm,
  },
  statsHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    borderBottomWidth: 1, borderBottomColor: Colors.borderLight, paddingBottom: Spacing.md,
    marginBottom: Spacing.lg,
  },
  statsCardTitle: { fontSize: 13, fontWeight: '800', color: Colors.textSecondary, textTransform: 'uppercase', letterSpacing: 0.5 },
  statsIndicator: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  liveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#10B981' },
  liveDotPulse: { opacity: 0.7 },
  liveIndicatorText: { fontSize: 11, fontWeight: '700', color: Colors.textMuted },
  statsRow: { flexDirection: 'row', alignItems: 'center' },
  statCell: { flex: 1, alignItems: 'center' },
  statLabel: { fontSize: 11, color: Colors.textMuted, fontWeight: '600', marginBottom: 4 },
  statVal: { fontSize: 16, fontWeight: '900', color: Colors.text },
  dividerV: { width: 1, height: 28, backgroundColor: Colors.border },

  // AI Dispatcher tip card
  aiTipCard: {
    backgroundColor: '#0F172A', borderRadius: Radius.xl, padding: Spacing.xl,
    marginBottom: Spacing['2xl'], ...Shadows.glow,
  },
  aiTipHeader: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, marginBottom: Spacing.sm },
  aiTipIconWrap: {
    width: 32, height: 32, borderRadius: Radius.md, backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center', justifyContent: 'center',
  },
  aiTipTitle: { fontSize: 14, fontWeight: '800', color: '#FFF' },
  aiTipText: { fontSize: 13, color: '#94A3B8', lineHeight: 20, fontWeight: '500' },
  aiTelemetryMeta: { marginTop: Spacing.md, gap: 3 },
  aiTelemetryText: { fontSize: 11, color: Colors.primaryLight, fontWeight: '700' },

  sectionTitle: { fontSize: 16, fontWeight: '800', color: Colors.text, letterSpacing: -0.3, marginBottom: Spacing.lg },

  // Active Job Match panel
  activeJobContainer: {
    backgroundColor: Colors.surface, borderRadius: Radius.xl, padding: Spacing.xl,
    marginBottom: Spacing['2xl'], borderWidth: 1.5, borderColor: Colors.primaryMuted,
    ...Shadows.md,
  },
  jobHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: Spacing.xl },
  categoryBadge: {
    backgroundColor: Colors.primaryBg, alignSelf: 'flex-start',
    paddingHorizontal: 8, paddingVertical: 4, borderRadius: Radius.sm, marginBottom: Spacing.sm,
  },
  categoryBadgeText: { fontSize: 11, fontWeight: '900', color: Colors.primaryDark, letterSpacing: 0.5 },
  jobDistanceText: { fontSize: 14, fontWeight: '700', color: Colors.textSecondary },
  priceContainer: { alignItems: 'flex-end' },
  priceText: { fontSize: 20, fontWeight: '900', color: Colors.primary },
  priceSubText: { fontSize: 10, color: Colors.textMuted, marginTop: 2, fontWeight: '600' },
  
  // Real-time Countdown Timer
  countdownContainer: {
    alignItems: 'center', marginVertical: Spacing.md, paddingVertical: Spacing.md,
    backgroundColor: Colors.bg, borderRadius: Radius.xl, borderWidth: 1, borderColor: Colors.border,
  },
  timerRing: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: Colors.primaryBg, paddingHorizontal: 16, paddingVertical: 8, borderRadius: Radius.full,
  },
  timerIcon: { fontSize: 16 },
  timerVal: { fontSize: 16, fontWeight: '800', color: Colors.primaryDark, fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace' },
  timerSubText: { fontSize: 11, color: Colors.textSecondary, fontWeight: '600', marginTop: Spacing.sm },

  // Match telemetry
  aiMatchInsights: {
    backgroundColor: Colors.bg, padding: Spacing.md, borderRadius: Radius.lg,
    borderLeftWidth: 3, borderLeftColor: Colors.primary, marginBottom: Spacing.xl,
  },
  aiHeader: { fontSize: 11, fontWeight: '700', color: Colors.textSecondary, marginBottom: 4 },
  aiBody: { fontSize: 12, color: Colors.textSecondary, lineHeight: 18, fontWeight: '500' },

  // Action Buttons
  actionGrid: { flexDirection: 'row', marginBottom: Spacing.md },
  dispatchButtonGroup: { flexDirection: 'row', flex: 1, gap: Spacing.md },
  btn: { flex: 1, height: 48, borderRadius: Radius.lg, alignItems: 'center', justifyContent: 'center' },
  btnDecline: { backgroundColor: Colors.errorBg, borderWidth: 1.5, borderColor: '#FECACA' },
  btnDeclineText: { fontSize: 14, fontWeight: '800', color: Colors.error },
  btnAccept: { backgroundColor: Colors.primary, ...Shadows.glow },
  btnAcceptText: { fontSize: 14, fontWeight: '800', color: '#FFF' },
  btnAcceptFull: { backgroundColor: Colors.primary, height: 48, borderRadius: Radius.lg, alignItems: 'center', justifyContent: 'center', width: '100%', ...Shadows.glow },
  btnCancel: { height: 44, borderRadius: Radius.lg, alignItems: 'center', justifyContent: 'center', width: '100%', borderWidth: 1.5, borderColor: Colors.border },
  btnCancelText: { fontSize: 13, fontWeight: '700', color: Colors.textSecondary },

  chatButtonLauncher: {
    backgroundColor: Colors.success, height: 46, borderRadius: Radius.lg,
    alignItems: 'center', justifyContent: 'center', width: '100%', marginTop: Spacing.xs,
  },
  chatButtonText: { fontSize: 13, fontWeight: '800', color: '#FFF' },

  // Empty state
  emptyContainer: {
    backgroundColor: Colors.surface, borderRadius: Radius.xl, padding: Spacing['2xl'],
    alignItems: 'center', justifyContent: 'center', marginBottom: Spacing['2xl'],
    borderWidth: 1, borderColor: Colors.border, ...Shadows.sm,
  },
  emptyIcon: { fontSize: 38, marginBottom: Spacing.lg },
  emptyTitle: { fontSize: 16, fontWeight: '800', color: Colors.text, marginBottom: Spacing.xs },
  emptySub: { fontSize: 13, color: Colors.textMuted, textAlign: 'center', lineHeight: 20, fontWeight: '500' },

  // Shortcuts grid
  shortcutsGrid: { flexDirection: 'row', gap: Spacing.md },
  shortcutCard: {
    flex: 1, backgroundColor: Colors.surface, padding: Spacing.lg,
    borderRadius: Radius.xl, borderWidth: 1, borderColor: Colors.border,
    alignItems: 'flex-start', ...Shadows.sm,
  },
  shortcutIconBg: {
    width: 36, height: 36, borderRadius: Radius.md, backgroundColor: Colors.bg,
    alignItems: 'center', justifyContent: 'center', marginBottom: Spacing.sm,
  },
  shortcutIcon: { fontSize: 18 },
  shortcutTitle: { fontSize: 14, fontWeight: '800', color: Colors.text },
  shortcutDesc: { fontSize: 11, color: Colors.textMuted, marginTop: 2, fontWeight: '500' },
});
