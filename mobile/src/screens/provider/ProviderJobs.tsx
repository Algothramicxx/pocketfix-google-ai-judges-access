import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, ActivityIndicator, Alert, Linking, Platform } from 'react-native';
import { collection, query, where, onSnapshot, doc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { useAuthStore } from '../../store/authStore';
import { Colors, Spacing, Radius, Shadows, Typography } from '../../theme/tokens';
import ChatModal from '../../components/ChatModal';

export default function ProviderJobs() {
  const user = useAuthStore(state => state.user);
  const [loading, setLoading] = useState(true);
  const [activeJobs, setActiveJobs] = useState<any[]>([]);
  const [completedJobs, setCompletedJobs] = useState<any[]>([]);
  const [chatVisible, setChatVisible] = useState(false);
  const [selectedJobForChat, setSelectedJobForChat] = useState<any>(null);
  
  // Checklist states
  const [checklist, setChecklist] = useState<Record<string, boolean>>({
    diag: false,
    safety: false,
    work: false,
    cleanup: false,
  });

  useEffect(() => {
    if (!user?.uid) return;

    // Listen for current active jobs
    const qActive = query(
      collection(db, 'bookings'),
      where('providerId', '==', user.uid),
      where('status', 'in', ['accepted', 'en_route', 'in_progress'])
    );

    const unsubActive = onSnapshot(qActive, (snap) => {
      const jobs = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      setActiveJobs(jobs);
      setLoading(false);
    });

    // Listen for completed jobs
    const qCompleted = query(
      collection(db, 'bookings'),
      where('providerId', '==', user.uid),
      where('status', '==', 'completed')
    );

    const unsubCompleted = onSnapshot(qCompleted, (snap) => {
      const jobs = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      setCompletedJobs(jobs);
    });

    return () => {
      unsubActive();
      unsubCompleted();
    };
  }, [user]);

  const updateStatus = async (jobId: string, status: string) => {
    try {
      await updateDoc(doc(db, 'bookings', jobId), {
        status,
        updatedAt: serverTimestamp()
      });
      Alert.alert('Status Updated', `Job status is now: ${status.replace('_', ' ').toUpperCase()}`);
    } catch (e) {
      console.error(e);
      Alert.alert('Error', 'Failed to update job status.');
    }
  };

  const handleCallClient = (phone: string) => {
    if (!phone) {
      Alert.alert('Unavailable', 'No contact phone listed for this client.');
      return;
    }
    Linking.openURL(`tel:${phone}`);
  };

  const toggleCheck = (key: string) => {
    setChecklist(prev => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <ScrollView style={styles.bg} contentContainerStyle={styles.container}>
      <Text style={styles.sectionTitle}>Active Operation Console</Text>
      
      {loading ? (
        <ActivityIndicator size="small" color={Colors.primary} style={{ marginVertical: Spacing.xl }} />
      ) : activeJobs.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyIcon}>📭</Text>
          <Text style={styles.emptyTitle}>No Active Jobs</Text>
          <Text style={styles.emptySub}>Jobs you accept from the console will display here with live status routers.</Text>
        </View>
      ) : (
        activeJobs.map((job) => (
          <View key={job.id} style={styles.jobCard}>
            {/* Header */}
            <View style={styles.cardHeader}>
              <View>
                <Text style={styles.jobType}>{job.serviceType?.replace('_', ' ').toUpperCase()}</Text>
                <Text style={styles.jobId}>Booking ID: #{job.id?.substring(0, 8)}</Text>
              </View>
              <View style={[styles.statusBadge, (styles as any)[`statusBadge_${job.status}`]]}>
                <Text style={styles.statusText}>{job.status?.replace('_', ' ')}</Text>
              </View>
            </View>

            {/* Visual Operational Timeline */}
            <View style={styles.timelineContainer}>
              <View style={styles.timelineTrack}>
                <View style={[styles.timelineProgress, { width: job.status === 'accepted' ? '25%' : job.status === 'en_route' ? '50%' : job.status === 'in_progress' ? '100%' : '0%' }]} />
              </View>
              <View style={styles.timelineSteps}>
                <View style={styles.timelineNode}>
                  <Text style={[styles.timelineNodeDot, (job.status === 'accepted' || job.status === 'en_route' || job.status === 'in_progress') && styles.timelineNodeDotActive]}>✓</Text>
                  <Text style={styles.timelineNodeLabel}>Accepted</Text>
                </View>
                <View style={styles.timelineNode}>
                  <Text style={[styles.timelineNodeDot, (job.status === 'en_route' || job.status === 'in_progress') && styles.timelineNodeDotActive]}>🚀</Text>
                  <Text style={styles.timelineNodeLabel}>En Route</Text>
                </View>
                <View style={styles.timelineNode}>
                  <Text style={[styles.timelineNodeDot, job.status === 'in_progress' && styles.timelineNodeDotActive]}>🛠</Text>
                  <Text style={styles.timelineNodeLabel}>Servicing</Text>
                </View>
              </View>
            </View>

            {/* Travel Insight Overlay */}
            {job.status === 'en_route' && (
              <View style={styles.routeOverlay}>
                <Text style={styles.landmarkIcon}>🏢 {job.location?.address || 'Service Destination'}</Text>
                <Text style={styles.landmarkDetails}>AI ETA prediction: ~12-15 mins based on live traffic.</Text>
              </View>
            )}

            {/* Checklist Block */}
            <Text style={styles.subLabel}>Operational Quality Checklist</Text>
            <View style={styles.checklistGrid}>
              <TouchableOpacity style={styles.checkItem} onPress={() => toggleCheck('diag')}>
                <Text style={styles.checkIcon}>{checklist.diag ? '✅' : '⬜'}</Text>
                <Text style={styles.checkText}>Conduct preliminary system diagnostics</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.checkItem} onPress={() => toggleCheck('safety')}>
                <Text style={styles.checkIcon}>{checklist.safety ? '✅' : '⬜'}</Text>
                <Text style={styles.checkText}>Isolate power mains & check safety grounds</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.checkItem} onPress={() => toggleCheck('work')}>
                <Text style={styles.checkIcon}>{checklist.work ? '✅' : '⬜'}</Text>
                <Text style={styles.checkText}>Execute core servicing/repair tasks</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.checkItem} onPress={() => toggleCheck('cleanup')}>
                <Text style={styles.checkIcon}>{checklist.cleanup ? '✅' : '⬜'}</Text>
                <Text style={styles.checkText}>Clean workspace & run final load test</Text>
              </TouchableOpacity>
            </View>

            {/* Client detail card */}
            <View style={styles.clientBox}>
              <Text style={{ fontSize: 13, fontWeight: '700', color: Colors.text }}>Customer: {job.customerName || 'Premium Client'}</Text>
              <Text style={{ fontSize: 11, color: Colors.textSecondary, marginTop: 2 }}>📍 {job.location?.address || 'Service Location'}</Text>
            </View>

            {/* Actions Grid */}
            <View style={styles.actionRow}>
              <TouchableOpacity 
                style={[styles.btn, styles.btnOutline]} 
                onPress={() => handleCallClient(job.customerPhone)}
              >
                <Text style={styles.btnOutlineText}>📞 Call Client</Text>
              </TouchableOpacity>

              <TouchableOpacity 
                style={[styles.btn, styles.btnOutline, { borderColor: Colors.info, backgroundColor: Colors.infoBg }]} 
                onPress={() => {
                  setSelectedJobForChat(job);
                  setChatVisible(true);
                }}
              >
                <Text style={[styles.btnOutlineText, { color: Colors.info }]}>💬 Chat Live</Text>
              </TouchableOpacity>
            </View>

            {/* Lifecycle progression triggers */}
            <View style={{ marginTop: Spacing.md }}>
              {job.status === 'accepted' && (
                <TouchableOpacity style={styles.btnPrimary} onPress={() => updateStatus(job.id, 'en_route')}>
                  <Text style={styles.btnPrimaryText}>Start Travelling Now 🚀</Text>
                </TouchableOpacity>
              )}
              {job.status === 'en_route' && (
                <TouchableOpacity style={styles.btnPrimary} onPress={() => updateStatus(job.id, 'in_progress')}>
                  <Text style={styles.btnPrimaryText}>I Have Arrived At Site 📍</Text>
                </TouchableOpacity>
              )}
              {job.status === 'in_progress' && (
                <TouchableOpacity 
                  style={[styles.btnPrimary, { backgroundColor: Colors.success }]} 
                  onPress={() => {
                    if (!checklist.diag || !checklist.safety || !checklist.work || !checklist.cleanup) {
                      Alert.alert('Checklist Incomplete', 'Please verify and complete all operational checklist steps before marking as finalized.');
                      return;
                    }
                    updateStatus(job.id, 'completed');
                  }}
                >
                  <Text style={styles.btnPrimaryText}>Complete Servicing & Request Payment 🏁</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        ))
      )}

      {/* Completed History List */}
      <Text style={[styles.sectionTitle, { marginTop: Spacing.xl }]}>Completed Jobs History</Text>
      {completedJobs.length === 0 ? (
        <View style={styles.historyEmpty}>
          <Text style={{ fontSize: 13, color: Colors.textMuted }}>No finalized bookings yet.</Text>
        </View>
      ) : (
        completedJobs.map(job => (
          <View key={job.id} style={styles.historyCard}>
            <View style={{ flex: 1 }}>
              <Text style={styles.historyType}>{job.serviceType?.replace('_', ' ').toUpperCase()}</Text>
              <Text style={styles.historyTime}>Completed: {job.updatedAt?.toDate() ? new Date(job.updatedAt.toDate()).toLocaleDateString() : 'Just now'}</Text>
            </View>
            <Text style={styles.historyPrice}>PKR {job.baseRate || job.price || 1500}</Text>
          </View>
        ))
      )}

      {selectedJobForChat && (
        <ChatModal
          visible={chatVisible}
          onClose={() => {
            setChatVisible(false);
            setSelectedJobForChat(null);
          }}
          bookingId={selectedJobForChat.id}
          senderId={user?.uid || 'anon'}
          senderName={user?.name || 'Provider'}
          recipientName="Customer"
        />
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  bg: { flex: 1, backgroundColor: Colors.bg },
  container: { padding: Spacing.xl, paddingBottom: 60 },
  sectionTitle: { ...Typography.h3, marginBottom: Spacing.md, color: Colors.text },
  emptyCard: {
    backgroundColor: Colors.surface, borderRadius: Radius.lg, borderWidth: 1,
    borderColor: Colors.border, padding: Spacing['2xl'], alignItems: 'center',
    justifyContent: 'center', ...Shadows.sm,
  },
  emptyIcon: { fontSize: 44, marginBottom: 12 },
  emptyTitle: { fontSize: 15, fontWeight: '700', color: Colors.text, marginBottom: 4 },
  emptySub: { fontSize: 12, color: Colors.textSecondary, textAlign: 'center', lineHeight: 18 },
  jobCard: {
    backgroundColor: Colors.surface, borderRadius: Radius.lg, borderWidth: 1,
    borderColor: Colors.border, padding: Spacing.lg, marginBottom: Spacing.lg,
    ...Shadows.md,
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Spacing.md },
  jobType: { fontSize: 15, fontWeight: '800', color: Colors.primaryDark },
  jobId: { fontSize: 11, color: Colors.textMuted },
  statusBadge: { paddingHorizontal: Spacing.sm, paddingVertical: 4, borderRadius: Radius.sm },
  statusBadge_accepted: { backgroundColor: Colors.primaryBg },
  statusBadge_en_route: { backgroundColor: Colors.warningBg },
  statusBadge_in_progress: { backgroundColor: Colors.successBg },
  statusText: { fontSize: 10, fontWeight: '800', textTransform: 'uppercase', color: Colors.textSecondary },
  timelineContainer: {
    paddingVertical: Spacing.md,
    marginBottom: Spacing.lg,
    position: 'relative',
  },
  timelineTrack: {
    position: 'absolute',
    top: 25, left: 30, right: 30,
    height: 4,
    backgroundColor: Colors.border,
    borderRadius: 2,
    zIndex: 1,
  },
  timelineProgress: {
    height: '100%',
    backgroundColor: Colors.primary,
    borderRadius: 2,
  },
  timelineSteps: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    zIndex: 2,
  },
  timelineNode: { alignItems: 'center', width: 60 },
  timelineNodeDot: {
    width: 28, height: 28, borderRadius: 14,
    backgroundColor: Colors.surface,
    borderWidth: 2, borderColor: Colors.border,
    textAlign: 'center', lineHeight: 24, fontSize: 12,
    marginBottom: 4, color: Colors.textMuted,
  },
  timelineNodeDotActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryBg,
    color: Colors.primary,
  },
  timelineNodeLabel: { fontSize: 9, fontWeight: '700', color: Colors.textSecondary },

  routeOverlay: { 
    backgroundColor: Colors.primaryBg, borderRadius: Radius.md, padding: Spacing.md, 
    borderWidth: 1, borderColor: Colors.primaryMuted, marginBottom: Spacing.md 
  },
  landmarkIcon: { fontSize: 12, fontWeight: '800', color: Colors.primaryDark },
  landmarkDetails: { fontSize: 10, color: Colors.textSecondary, marginTop: 2 },
  subLabel: { fontSize: 12, fontWeight: '700', color: Colors.textSecondary, marginBottom: Spacing.sm },
  checklistGrid: { backgroundColor: Colors.bg, borderRadius: Radius.md, padding: Spacing.sm, marginBottom: Spacing.md },
  checkItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 4, gap: Spacing.sm },
  checkIcon: { fontSize: 14 },
  checkText: { fontSize: 11, color: Colors.textSecondary },
  clientBox: {
    backgroundColor: Colors.primaryBg, borderRadius: Radius.md, padding: Spacing.md,
    borderWidth: 1, borderColor: Colors.primaryMuted, marginBottom: Spacing.md,
  },
  actionRow: { flexDirection: 'row', gap: Spacing.md, marginBottom: Spacing.sm },
  btn: { flex: 1, height: 40, borderRadius: Radius.sm, alignItems: 'center', justifyContent: 'center' },
  btnOutline: { borderWidth: 1.5, borderColor: Colors.border, backgroundColor: Colors.surface },
  btnOutlineText: { fontSize: 12, fontWeight: '700', color: Colors.textSecondary },
  btnPrimary: {
    backgroundColor: Colors.primary, height: 46, borderRadius: Radius.md,
    alignItems: 'center', justifyContent: 'center', ...Shadows.glow,
  },
  btnPrimaryText: { fontSize: 13, fontWeight: '800', color: '#FFF' },
  historyEmpty: { padding: Spacing.lg, alignItems: 'center', backgroundColor: Colors.surface, borderRadius: Radius.lg, borderStyle: 'dashed', borderWidth: 1.5, borderColor: Colors.border },
  historyCard: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    backgroundColor: Colors.surface, borderRadius: Radius.md, padding: Spacing.md,
    marginBottom: Spacing.sm, borderWidth: 1, borderColor: Colors.borderLight,
  },
  historyType: { fontSize: 12, fontWeight: '700', color: Colors.text },
  historyTime: { fontSize: 10, color: Colors.textMuted, marginTop: 2 },
  historyPrice: { fontSize: 13, fontWeight: '800', color: Colors.success },
});
