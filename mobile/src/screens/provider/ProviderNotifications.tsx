import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, TextInput, Alert, ActivityIndicator } from 'react-native';
import { collection, query, where, onSnapshot, doc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { useAuthStore } from '../../store/authStore';
import { Colors, Spacing, Radius, Shadows, Typography } from '../../theme/tokens';
import { useTranslation } from 'react-i18next';

export default function ProviderNotifications() {
  const { t, i18n } = useTranslation();
  const isUrdu = i18n.language === 'ur';
  const textAlignment = isUrdu ? 'right' : 'left';

  const user = useAuthStore(state => state.user);
  const [activeTab, setActiveTab] = useState<'alerts' | 'disputes'>('alerts');
  const [evidenceName, setEvidenceName] = useState<string | null>(null);
  const [responseText, setResponseText] = useState('');
  const [submittingDispute, setSubmittingDispute] = useState(false);
  const [alerts, setAlerts] = useState<any[]>([]);
  const [disputes, setDisputes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeDispute, setActiveDispute] = useState<any>(null);

  useEffect(() => {
    if (!user?.uid) return;

    // Listen to notifications
    const qAlerts = query(
      collection(db, 'notifications'),
      where('userId', '==', user.uid),
    );
    const unsubAlerts = onSnapshot(qAlerts, (snap) => {
      const parsedAlerts = snap.docs.map(d => ({ id: d.id, ...(d.data() as any) }));
      // Sort in memory since we don't have composite index guaranteed
      parsedAlerts.sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));
      setAlerts(parsedAlerts);
    });

    // Listen to disputes
    const qDisputes = query(
      collection(db, 'disputes'),
      where('providerId', '==', user.uid)
    );
    const unsubDisputes = onSnapshot(qDisputes, (snap) => {
      const parsedDisputes = snap.docs.map(d => ({ id: d.id, ...(d.data() as any) }));
      setDisputes(parsedDisputes);
      
      const openDispute = parsedDisputes.find(d => d.status === 'open' || d.status === 'pending');
      setActiveDispute(openDispute || null);
      
      setLoading(false);
    });

    return () => { unsubAlerts(); unsubDisputes(); };
  }, [user]);

  const handlePickEvidence = () => {
    Alert.alert(
      t('provider.uploadDisputeEvidenceTitle'),
      t('provider.uploadDisputeEvidenceMsg'),
      [
        { text: t('provider.notifications.beforeAfterPhoto'), onPress: () => setEvidenceName('Work_Completion_Proof.jpg') },
        { text: t('provider.notifications.deviceDiagnostics'), onPress: () => setEvidenceName('AC_Pressure_Diagnostics.pdf') },
        { text: t('provider.notifications.chatScreenshot'), onPress: () => setEvidenceName('Chat_Agreement_Capture.png') },
        { text: t('common.cancel'), style: 'cancel' }
      ]
    );
  };

  const handleSendResponse = async () => {
    if (!activeDispute) return;
    if (!responseText.trim()) {
      Alert.alert(
        t('provider.responseRequiredTitle'),
        t('provider.responseRequiredMsg')
      );
      return;
    }
    
    setSubmittingDispute(true);
    try {
      await updateDoc(doc(db, 'disputes', activeDispute.id), {
        providerResponse: responseText,
        providerEvidence: evidenceName,
        status: 'under_review',
        updatedAt: serverTimestamp(),
      });
      
      Alert.alert(
        t('provider.disputeSubmittedTitle'),
        t('provider.disputeSubmittedMsg')
      );
      setResponseText('');
      setEvidenceName(null);
      setActiveDispute(null);
    } catch (e) {
      console.error(e);
      Alert.alert(
        t('common.error'),
        t('provider.submitResponseFailed')
      );
    } finally {
      setSubmittingDispute(false);
    }
  };

  const timeAgo = (date: any) => {
    if (!date) return t('provider.jobs.justNow');
    const seconds = Math.floor((new Date().getTime() - (date.toDate ? date.toDate() : new Date(date)).getTime()) / 1000);
    let interval = seconds / 3600;
    if (interval > 24) return Math.floor(interval / 24) + " " + t('provider.notifications.daysAgo');
    if (interval >= 1) return Math.floor(interval) + " " + t('provider.notifications.hoursAgo');
    interval = seconds / 60;
    if (interval >= 1) return Math.floor(interval) + " " + t('provider.notifications.minsAgo');
    return Math.floor(seconds) + " " + t('provider.notifications.secsAgo');
  };

  if (loading) {
    return (
      <View style={[styles.bg, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  return (
    <ScrollView style={styles.bg} contentContainerStyle={styles.container}>
      <Text style={[styles.headerTitle, { textAlign: textAlignment }]}>
        {t('provider.notifications.headerTitle')}
      </Text>

      {/* Tabs */}
      <View style={[styles.tabRow, isUrdu && { flexDirection: 'row-reverse' }]}>
        <TouchableOpacity 
          style={[styles.tab, activeTab === 'alerts' && styles.tabActive]}
          onPress={() => setActiveTab('alerts')}
        >
          <Text style={[styles.tabText, activeTab === 'alerts' && styles.tabTextActive]}>
            {t('provider.notifications.tabAlerts')}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity 
          style={[styles.tab, activeTab === 'disputes' && styles.tabActive]}
          onPress={() => setActiveTab('disputes')}
        >
          <Text style={[styles.tabText, activeTab === 'disputes' && styles.tabTextActive]}>
            {t('provider.notifications.tabDisputes')}
          </Text>
        </TouchableOpacity>
      </View>

      {activeTab === 'alerts' ? (
        <View style={{ gap: Spacing.md }}>
          {alerts.length === 0 ? (
            <View style={{ padding: 40, alignItems: 'center', opacity: 0.6 }}>
               <Text style={{ fontSize: 40 }}>📭</Text>
               <Text style={{ color: Colors.textSecondary, marginTop: 10 }}>
                 {t('provider.notifications.noNewAlerts')}
               </Text>
            </View>
          ) : (
            alerts.map((alert) => {
              const textStr = ((alert.title || '') + (alert.body || '') + (alert.category || '')).toLowerCase();
              let priorityText = 'LOW PRIORITY';
              let priorityColor: string = Colors.info;
              let priorityBg: string = Colors.infoBg;
              
              if (textStr.includes('match') || textStr.includes('urgent') || textStr.includes('cancel') || textStr.includes('dispute') || textStr.includes('complaint')) {
                priorityText = 'HIGH PRIORITY';
                priorityColor = Colors.error;
                priorityBg = Colors.errorBg || '#FEE2E2';
              } else if (textStr.includes('schedule') || textStr.includes('update') || textStr.includes('reminder') || textStr.includes('reassign')) {
                priorityText = 'MEDIUM PRIORITY';
                priorityColor = Colors.warning;
                priorityBg = Colors.warningBg || '#FEF3C7';
              }

              return (
                <View key={alert.id} style={[styles.alertCard, { borderLeftWidth: 4, borderLeftColor: priorityColor }]}>
                  <View style={[styles.alertHeaderRow, isUrdu && { flexDirection: 'row-reverse' }]}>
                    <View style={[{ flexDirection: 'row', alignItems: 'center', gap: Spacing.sm }, isUrdu && { flexDirection: 'row-reverse' }]}>
                      <Text style={[styles.alertTitle, { textAlign: textAlignment }]}>
                        {alert.title || t('provider.notifications.headerTitle')}
                      </Text>
                    </View>
                    <Text style={styles.alertTime}>{timeAgo(alert.createdAt)}</Text>
                  </View>
                  <View style={[{ alignSelf: isUrdu ? 'flex-end' : 'flex-start', backgroundColor: priorityBg, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4, marginTop: 4, marginBottom: 4 }]}>
                    <Text style={{ fontSize: 9, fontWeight: '800', color: priorityColor }}>{priorityText}</Text>
                  </View>
                  <Text style={[styles.alertBody, { textAlign: textAlignment }]}>{alert.body}</Text>
                </View>
              );
            })
          )}
        </View>
      ) : (
        <View>
          {/* Active dispute details */}
          {!activeDispute ? (
            <View style={{ padding: 40, alignItems: 'center', opacity: 0.6 }}>
               <Text style={{ fontSize: 40 }}>✅</Text>
               <Text style={{ color: Colors.textSecondary, marginTop: 10 }}>
                 {t('provider.notifications.noActiveDisputes')}
               </Text>
            </View>
          ) : (
            <>
              <View style={styles.complaintCard}>
                <View style={[styles.complaintHeader, isUrdu && { flexDirection: 'row-reverse' }]}>
                  <Text style={{ fontSize: 13, fontWeight: '800', color: Colors.error }}>
                    {t('provider.notifications.escalatedComplaint')}
                  </Text>
                  <Text style={{ fontSize: 10, color: Colors.textMuted }}>
                    {t('provider.notifications.caseRef', { id: activeDispute.id.substring(0,6) })}
                  </Text>
                </View>
                <Text style={[styles.complaintText, { textAlign: textAlignment }]}>
                  {t('provider.notifications.flaggedDispute', { name: activeDispute.customerName || t('booking.customer'), reason: activeDispute.reason || t('disputes.otherDesc') })}
                </Text>
                <View style={styles.aiArbitrationTag}>
                  <Text style={[{ fontSize: 11, fontWeight: '700', color: Colors.info }, { textAlign: textAlignment }]}>
                    {t('provider.notifications.aiArbitratorInsights')}
                  </Text>
                  <Text style={[{ fontSize: 11, color: Colors.textSecondary, marginTop: 4 }, { textAlign: textAlignment }]}>
                    {activeDispute.aiInsights || t('provider.notifications.aiDefaultAdvice')}
                  </Text>
                </View>
              </View>

              {/* Form */}
              <Text style={[styles.subTitle, { textAlign: textAlignment }]}>
                {t('provider.notifications.counterTitle')}
              </Text>
              <View style={styles.responseForm}>
                <TextInput
                  style={[styles.textInput, { textAlign: textAlignment }]}
                  placeholder={t('provider.notifications.textInputPlaceholder')}
                  value={responseText}
                  onChangeText={setResponseText}
                  multiline
                  numberOfLines={4}
                  placeholderTextColor={Colors.textMuted}
                />

                {/* Evidence Picker */}
                <TouchableOpacity style={styles.uploadBox} onPress={handlePickEvidence}>
                  <Text style={{ fontSize: 24, marginBottom: 4 }}>📄</Text>
                  <Text style={{ fontSize: 12, fontWeight: '700', color: Colors.primary }}>
                    {evidenceName ? t('provider.notifications.changeFileUpload') : t('provider.notifications.uploadEvidenceBtn')}
                  </Text>
                  <Text style={{ fontSize: 10, color: Colors.textMuted, marginTop: 2 }}>
                    {evidenceName ? t('provider.notifications.selectedFile', { file: evidenceName }) : t('provider.notifications.uploadEvidenceHint')}
                  </Text>
                </TouchableOpacity>

                {evidenceName && (
                  <View style={[styles.selectedFileCard, isUrdu && { flexDirection: 'row-reverse' }]}>
                    <Text style={[{ fontSize: 12, color: Colors.textSecondary, flex: 1 }, { textAlign: textAlignment }]}>
                      📎 {evidenceName}
                    </Text>
                    <TouchableOpacity onPress={() => setEvidenceName(null)}>
                      <Text style={{ fontSize: 12, color: Colors.error, fontWeight: '700' }}>
                        {t('disputes.removeBtn')}
                      </Text>
                    </TouchableOpacity>
                  </View>
                )}

                <TouchableOpacity 
                  style={[styles.submitBtn, submittingDispute && { opacity: 0.7 }]} 
                  onPress={handleSendResponse}
                  disabled={submittingDispute}
                >
                  <Text style={styles.submitBtnText}>
                    {submittingDispute ? t('provider.notifications.uploadingStatus') : t('provider.notifications.submitToAiPanel')}
                  </Text>
                </TouchableOpacity>
              </View>
            </>
          )}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  bg: { flex: 1, backgroundColor: Colors.bg },
  container: { padding: Spacing.xl, paddingBottom: 60 },
  headerTitle: { ...Typography.h2, marginBottom: Spacing.lg, color: Colors.text },
  tabRow: { flexDirection: 'row', backgroundColor: Colors.surface, borderRadius: Radius.md, padding: 4, marginBottom: Spacing.xl, borderWidth: 1, borderColor: Colors.borderLight },
  tab: { flex: 1, paddingVertical: Spacing.md, alignItems: 'center', borderRadius: Radius.sm },
  tabActive: { backgroundColor: Colors.primaryBg },
  tabText: { fontSize: 12, fontWeight: '600', color: Colors.textSecondary },
  tabTextActive: { color: Colors.primary, fontWeight: '700' },
  
  alertCard: {
    backgroundColor: Colors.surface, borderRadius: Radius.lg, borderWidth: 1,
    borderColor: Colors.border, padding: Spacing.lg, ...Shadows.sm,
  },
  alertHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Spacing.xs },
  alertTitle: { fontSize: 13, fontWeight: '700', color: Colors.text },
  alertTime: { fontSize: 10, color: Colors.textMuted },
  alertBody: { fontSize: 12, color: Colors.textSecondary, lineHeight: 18 },

  complaintCard: {
    backgroundColor: Colors.errorBg, borderRadius: Radius.lg, borderWidth: 1,
    borderColor: '#FCA5A5', padding: Spacing.lg, marginBottom: Spacing.lg, ...Shadows.sm,
  },
  complaintHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Spacing.sm },
  complaintText: { fontSize: 12, color: Colors.textSecondary, lineHeight: 18 },
  aiArbitrationTag: {
    backgroundColor: Colors.surface, borderRadius: Radius.sm, padding: Spacing.md,
    marginTop: Spacing.md, borderWidth: 1, borderColor: Colors.primaryMuted,
  },

  subTitle: { ...Typography.h3, marginBottom: Spacing.md, color: Colors.text },
  responseForm: {
    backgroundColor: Colors.surface, borderRadius: Radius.lg, borderWidth: 1,
    borderColor: Colors.border, padding: Spacing.lg, ...Shadows.sm,
  },
  textInput: {
    borderWidth: 1.5, borderColor: Colors.border, borderRadius: Radius.md,
    padding: Spacing.md, fontSize: 12, color: Colors.text, textAlignVertical: 'top',
    height: 100, marginBottom: Spacing.md, backgroundColor: Colors.bg,
  },
  uploadBox: {
    borderWidth: 2, borderColor: Colors.primaryMuted, borderStyle: 'dashed',
    borderRadius: Radius.md, paddingVertical: Spacing.lg, alignItems: 'center',
    justifyContent: 'center', backgroundColor: Colors.primaryBg, marginBottom: Spacing.md,
  },
  selectedFileCard: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.bg,
    borderRadius: Radius.sm, padding: Spacing.sm, borderWidth: 1, borderColor: Colors.border,
    marginBottom: Spacing.md,
  },
  submitBtn: {
    backgroundColor: Colors.primary, height: 46, borderRadius: Radius.md,
    alignItems: 'center', justifyContent: 'center', ...Shadows.glow,
  },
  submitBtnText: { fontSize: 13, fontWeight: '800', color: '#FFF' },
});
