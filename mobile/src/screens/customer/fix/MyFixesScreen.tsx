import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  ActivityIndicator, RefreshControl,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { collection, query, where, orderBy, limit, onSnapshot } from 'firebase/firestore';
import { db } from '../../../lib/firebase';
import { useAuthStore } from '../../../store/authStore';
import { Colors, Spacing, Radius, Shadows } from '../../../theme/tokens';

const STATUS_CONFIG: Record<string, { icon: string; label: string; color: string; bg: string }> = {
  in_progress: { icon: '🔧', label: 'In Progress', color: Colors.warning, bg: Colors.warningBg },
  completed: { icon: '✅', label: 'Completed', color: Colors.success, bg: Colors.successBg },
  stopped_unsafe: { icon: '🚨', label: 'Stopped (Unsafe)', color: Colors.error, bg: Colors.errorBg },
  awaiting_after_image: { icon: '📸', label: 'Needs After Photo', color: Colors.info, bg: Colors.infoBg },
  analyzing: { icon: '🤖', label: 'Analyzing', color: Colors.primary, bg: Colors.primaryBg },
};

const CATEGORY_ICONS: Record<string, string> = {
  plumbing: '🔧', electrical: '⚡', carpentry: '🪵',
  appliance_repair: '📺', painting: '🎨', general: '🏠',
};

const FILTER_TABS = ['All', 'Completed', 'In Progress', 'Stopped'];

export default function MyFixesScreen({ navigation }: any) {
  const insets = useSafeAreaInsets();
  const { user } = useAuthStore();
  const [sessions, setSessions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeFilter, setActiveFilter] = useState('All');

  useEffect(() => {
    if (!user?.uid) return;

    const q = query(
      collection(db, 'repairSessions'),
      where('userId', '==', user.uid),
      orderBy('createdAt', 'desc'),
      limit(50)
    );

    const unsub = onSnapshot(q, (snap) => {
      setSessions(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      setLoading(false);
      setRefreshing(false);
    }, (err) => {
      console.warn('[MyFixes] Error:', err);
      setLoading(false);
    });

    return () => unsub();
  }, [user?.uid]);

  const filteredSessions = sessions.filter((s) => {
    if (activeFilter === 'All') return true;
    if (activeFilter === 'Completed') return s.status === 'completed';
    if (activeFilter === 'In Progress') return s.status === 'in_progress' || s.status === 'awaiting_after_image';
    if (activeFilter === 'Stopped') return s.status === 'stopped_unsafe';
    return true;
  });

  const openSession = (session: any) => {
    if (session.status === 'completed') {
      navigation.navigate('RepairCompletion', { sessionId: session.id, sessionData: session });
    } else if (session.status === 'in_progress' || session.status === 'awaiting_after_image') {
      navigation.navigate('RepairSteps', { sessionId: session.id });
    } else {
      navigation.navigate('Diagnosis', { sessionId: session.id, sessionData: session, fromHistory: true });
    }
  };

  const totalPoints = sessions
    .filter(s => s.status === 'completed')
    .reduce((sum, s) => sum + (s.pointsEarned || 0), 0);

  const TIME_AGO = (timestamp: any) => {
    if (!timestamp) return '';
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    const diff = Date.now() - date.getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    return `${Math.floor(hrs / 24)}d ago`;
  };

  if (loading) {
    return (
      <View style={[styles.container, { paddingTop: insets.top, alignItems: 'center', justifyContent: 'center' }]}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Text style={styles.backIcon}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>My Repair History</Text>
        <View style={{ width: 40 }} />
      </View>

      {/* Summary Banner */}
      <View style={styles.summaryBanner}>
        <View style={styles.summaryItem}>
          <Text style={styles.summaryValue}>{sessions.filter(s => s.status === 'completed').length}</Text>
          <Text style={styles.summaryLabel}>Completed</Text>
        </View>
        <View style={styles.summaryDivider} />
        <View style={styles.summaryItem}>
          <Text style={styles.summaryValue}>{totalPoints}</Text>
          <Text style={styles.summaryLabel}>Total Points</Text>
        </View>
        <View style={styles.summaryDivider} />
        <View style={styles.summaryItem}>
          <Text style={styles.summaryValue}>{sessions.filter(s => s.status === 'in_progress').length}</Text>
          <Text style={styles.summaryLabel}>In Progress</Text>
        </View>
      </View>

      {/* Filter Tabs */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterTabs} contentContainerStyle={{ paddingHorizontal: Spacing.xl, gap: Spacing.sm }}>
        {FILTER_TABS.map((tab) => (
          <TouchableOpacity
            key={tab}
            style={[styles.filterTab, activeFilter === tab && styles.filterTabActive]}
            onPress={() => setActiveFilter(tab)}
          >
            <Text style={[styles.filterTabText, activeFilter === tab && styles.filterTabTextActive]}>{tab}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <ScrollView
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => setRefreshing(true)} tintColor={Colors.primary} />}
        contentContainerStyle={{ padding: Spacing.xl, paddingBottom: 100 }}
        showsVerticalScrollIndicator={false}
      >
        {filteredSessions.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>{activeFilter === 'All' ? '🔧' : '🔍'}</Text>
            <Text style={styles.emptyTitle}>
              {activeFilter === 'All' ? 'No repairs yet!' : `No ${activeFilter} repairs`}
            </Text>
            <Text style={styles.emptySub}>
              {activeFilter === 'All' ? 'Start your first AI-guided repair now!' : 'Try a different filter'}
            </Text>
            {activeFilter === 'All' && (
              <TouchableOpacity
                style={styles.startBtn}
                onPress={() => navigation.navigate('AIFixAssistant')}
              >
                <Text style={styles.startBtnText}>Start a Repair</Text>
              </TouchableOpacity>
            )}
          </View>
        ) : (
          filteredSessions.map((session) => {
            const statusCfg = STATUS_CONFIG[session.status] || STATUS_CONFIG.in_progress;
            return (
              <TouchableOpacity
                key={session.id}
                style={styles.sessionCard}
                onPress={() => openSession(session)}
                activeOpacity={0.85}
              >
                <View style={styles.sessionLeft}>
                  <Text style={styles.sessionCategoryIcon}>
                    {CATEGORY_ICONS[session.category] || '🏠'}
                  </Text>
                </View>
                <View style={styles.sessionInfo}>
                  <Text style={styles.sessionTitle} numberOfLines={1}>
                    {session.diagnosis?.issueTitle || session.issueTitle || 'Repair Session'}
                  </Text>
                  <Text style={styles.sessionTime}>{TIME_AGO(session.createdAt)}</Text>
                  <View style={styles.sessionMeta}>
                    <View style={[styles.statusPill, { backgroundColor: statusCfg.bg }]}>
                      <Text style={[styles.statusText, { color: statusCfg.color }]}>
                        {statusCfg.icon} {statusCfg.label}
                      </Text>
                    </View>
                    {session.status === 'in_progress' && session.totalSteps > 0 && (
                      <Text style={styles.progressText}>
                        {session.currentStep - 1}/{session.totalSteps} steps
                      </Text>
                    )}
                  </View>
                </View>
                <View style={styles.sessionRight}>
                  {session.pointsEarned > 0 && (
                    <Text style={styles.sessionPoints}>+{session.pointsEarned} pts</Text>
                  )}
                  <Text style={styles.sessionArrow}>›</Text>
                </View>
              </TouchableOpacity>
            );
          })
        )}
      </ScrollView>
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
  backBtn: { width: 40, padding: Spacing.xs },
  backIcon: { fontSize: 20, fontWeight: '700', color: Colors.text },
  headerTitle: { fontSize: 16, fontWeight: '900', color: Colors.text },
  summaryBanner: {
    flexDirection: 'row', backgroundColor: Colors.primary, paddingVertical: Spacing.lg,
  },
  summaryItem: { flex: 1, alignItems: 'center' },
  summaryValue: { fontSize: 24, fontWeight: '900', color: '#fff' },
  summaryLabel: { fontSize: 10, fontWeight: '700', color: 'rgba(255,255,255,0.75)' },
  summaryDivider: { width: 1, backgroundColor: 'rgba(255,255,255,0.2)' },
  filterTabs: { maxHeight: 56, backgroundColor: Colors.surface, borderBottomWidth: 1, borderBottomColor: Colors.border },
  filterTab: {
    paddingHorizontal: Spacing.lg, paddingVertical: Spacing.sm,
    borderRadius: Radius.full, backgroundColor: Colors.bg,
    borderWidth: 1, borderColor: Colors.border, marginVertical: Spacing.sm,
  },
  filterTabActive: { backgroundColor: Colors.primaryBg, borderColor: Colors.primaryMuted },
  filterTabText: { fontSize: 12, fontWeight: '700', color: Colors.textSecondary },
  filterTabTextActive: { color: Colors.primary },
  sessionCard: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: Colors.surface, borderRadius: Radius.xl, padding: Spacing.lg,
    marginBottom: Spacing.md, borderWidth: 1, borderColor: Colors.border, ...Shadows.sm,
  },
  sessionLeft: { marginRight: Spacing.md },
  sessionCategoryIcon: { fontSize: 32 },
  sessionInfo: { flex: 1 },
  sessionTitle: { fontSize: 14, fontWeight: '800', color: Colors.text, marginBottom: 2 },
  sessionTime: { fontSize: 10, color: Colors.textMuted, fontWeight: '500', marginBottom: Spacing.xs },
  sessionMeta: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, flexWrap: 'wrap' },
  statusPill: { paddingHorizontal: Spacing.xs, paddingVertical: 2, borderRadius: Radius.full },
  statusText: { fontSize: 10, fontWeight: '800' },
  progressText: { fontSize: 10, color: Colors.textMuted, fontWeight: '700' },
  sessionRight: { alignItems: 'flex-end', gap: 2 },
  sessionPoints: { fontSize: 12, fontWeight: '900', color: Colors.primary },
  sessionArrow: { fontSize: 22, color: Colors.textMuted },
  emptyState: { alignItems: 'center', paddingTop: 60, paddingHorizontal: Spacing['2xl'] },
  emptyIcon: { fontSize: 64, marginBottom: Spacing.md },
  emptyTitle: { fontSize: 18, fontWeight: '900', color: Colors.text, marginBottom: Spacing.xs },
  emptySub: { fontSize: 13, color: Colors.textMuted, textAlign: 'center', marginBottom: Spacing.xl },
  startBtn: {
    backgroundColor: Colors.primary, borderRadius: Radius.lg,
    paddingVertical: Spacing.md, paddingHorizontal: Spacing['2xl'],
  },
  startBtnText: { fontSize: 14, fontWeight: '800', color: '#fff' },
});
