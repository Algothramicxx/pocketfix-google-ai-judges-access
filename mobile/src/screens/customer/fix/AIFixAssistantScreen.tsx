import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  Animated, Alert, ActivityIndicator, Image, Dimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { collection, query, where, orderBy, limit, onSnapshot } from 'firebase/firestore';
import { db } from '../../../lib/firebase';
import { useAuthStore } from '../../../store/authStore';
import { Colors, Spacing, Radius, Shadows, Typography, CardStyle } from '../../../theme/tokens';
import { useDrawer } from '../../../context/DrawerContext';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const CATEGORY_ICONS: Record<string, string> = {
  plumbing: '🔧',
  electrical: '⚡',
  carpentry: '🪵',
  appliance_repair: '📺',
  painting: '🎨',
  general: '🏠',
};

const RISK_COLORS: Record<string, string> = {
  low: Colors.success,
  medium: Colors.warning,
  high: Colors.error,
};

const STATUS_LABELS: Record<string, string> = {
  in_progress: 'In Progress',
  completed: 'Completed ✓',
  stopped_unsafe: 'Stopped (Unsafe)',
  awaiting_after_image: 'Awaiting Photo',
  analyzing: 'Analyzing...',
};

export default function AIFixAssistantScreen({ navigation }: any) {
  const insets = useSafeAreaInsets();
  const { openDrawer } = useDrawer();
  const { user } = useAuthStore();

  const [recentSessions, setRecentSessions] = useState<any[]>([]);
  const [userPoints, setUserPoints] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const activeSession = recentSessions.find(
    s => s.status === 'in_progress' || s.status === 'awaiting_after_image'
  );

  // Animated entrance
  const headerAnim = useRef(new Animated.Value(0)).current;
  const cardAnim = useRef(new Animated.Value(30)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(headerAnim, { toValue: 1, duration: 500, useNativeDriver: true }),
      Animated.spring(cardAnim, { toValue: 0, friction: 8, tension: 60, useNativeDriver: true }),
    ]).start();
  }, []);

  useEffect(() => {
    if (!user?.uid) return;

    // Listen to recent repair sessions
    const q = query(
      collection(db, 'repairSessions'),
      where('userId', '==', user.uid),
      orderBy('createdAt', 'desc'),
      limit(5)
    );

    const unsub = onSnapshot(q, (snap) => {
      setRecentSessions(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    }, (err) => {
      console.warn('[AIFix] Sessions error:', err);
    });

    // Listen to user points
    const pointsUnsub = onSnapshot(
      collection(db, 'userPoints').withConverter(null as any),
      () => {},
    );

    // Direct doc listen
    const { doc: firestoreDoc, onSnapshot: firestoreOnSnapshot } = require('firebase/firestore');
    const pointsRef = firestoreDoc(db, 'userPoints', user.uid);
    const pointsDocUnsub = firestoreOnSnapshot(pointsRef, (snap: any) => {
      if (snap.exists()) setUserPoints(snap.data());
    }, (err: any) => console.warn('[AIFix] Points error:', err));

    return () => {
      unsub();
      pointsDocUnsub();
    };
  }, [user?.uid]);

  const pickImage = async (useCamera: boolean) => {
    try {
      let result;
      if (useCamera) {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) {
          Alert.alert('Permission Required', 'Camera access is needed to photograph the issue.');
          return;
        }
        result = await ImagePicker.launchCameraAsync({
          mediaTypes: ImagePicker.MediaTypeOptions.Images,
          quality: 0.8,
          base64: true,
          allowsEditing: true,
          aspect: [4, 3],
        });
      } else {
        const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!perm.granted) {
          Alert.alert('Permission Required', 'Photo library access is needed.');
          return;
        }
        result = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ImagePicker.MediaTypeOptions.Images,
          quality: 0.8,
          base64: true,
          allowsEditing: true,
          aspect: [4, 3],
        });
      }

      if (!result.canceled && result.assets[0]) {
        const asset = result.assets[0];
        navigation.navigate('ImagePreview', {
          imageUri: asset.uri,
          imageBase64: asset.base64,
          mimeType: asset.mimeType || 'image/jpeg',
        });
      }
    } catch (err) {
      console.warn('[AIFix] Image picker error:', err);
      Alert.alert('Error', 'Could not open camera/gallery. Please try again.');
    }
  };

  const openSession = (session: any) => {
    if (session.status === 'completed') {
      navigation.navigate('RepairCompletion', { sessionId: session.id, sessionData: session });
    } else if (session.status === 'in_progress' || session.status === 'awaiting_after_image') {
      navigation.navigate('RepairSteps', { sessionId: session.id });
    } else if (session.status === 'stopped_unsafe') {
      navigation.navigate('Diagnosis', { sessionId: session.id, sessionData: session, fromHistory: true });
    }
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Header */}
      <Animated.View style={[styles.header, { opacity: headerAnim }]}>
        <TouchableOpacity onPress={openDrawer} style={styles.menuBtn}>
          <Text style={styles.menuIcon}>☰</Text>
        </TouchableOpacity>
        <View style={styles.headerTitle}>
          <Text style={styles.headerTitleText}>🔧 AI Fix Assistant</Text>
          <Text style={styles.headerSubtitle}>Fix it yourself — guided by AI</Text>
        </View>
        <TouchableOpacity
          onPress={() => navigation.navigate('Leaderboard')}
          style={styles.pointsBtn}
        >
          <Text style={styles.pointsIcon}>🏆</Text>
          <Text style={styles.pointsCount}>{userPoints?.totalPoints || 0}</Text>
        </TouchableOpacity>
      </Animated.View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={{ paddingBottom: 120 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Hero Upload Card */}
        <Animated.View style={[{ transform: [{ translateY: cardAnim }] }]}>
          <View style={styles.heroCard}>
            <View style={styles.heroGradient}>
              <Text style={styles.heroEmoji}>📸</Text>
              <Text style={styles.heroTitle}>Snap & Fix</Text>
              <Text style={styles.heroSubtitle}>
                Take a photo of anything broken at home.{'\n'}
                Gemini AI will diagnose it and guide you step by step.
              </Text>
            </View>

            <View style={styles.pickRow}>
              <TouchableOpacity
                style={[styles.pickBtn, styles.pickBtnPrimary]}
                onPress={() => pickImage(true)}
                activeOpacity={0.85}
              >
                <Text style={styles.pickBtnIcon}>📷</Text>
                <Text style={styles.pickBtnLabel}>Take Photo</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.pickBtn, styles.pickBtnSecondary]}
                onPress={() => pickImage(false)}
                activeOpacity={0.85}
              >
                <Text style={styles.pickBtnIcon}>🖼️</Text>
                <Text style={styles.pickBtnLabel}>From Gallery</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Animated.View>

        {/* Resume Active Repair */}
        {activeSession ? (
          <View style={styles.resumeCard}>
            <View style={styles.resumeCardOutline}>
              <View style={styles.resumeHeader}>
                <Text style={styles.resumeBadge}>🔧 RESUME ACTIVE REPAIR</Text>
                <Text style={styles.resumeStepCount}>
                  Step {activeSession.currentStep || 1} of {activeSession.totalSteps || 6}
                </Text>
              </View>
              
              <Text style={styles.resumeTitle}>
                {activeSession.diagnosis?.issueTitle || activeSession.issueTitle || 'Repair Session'}
              </Text>
              
              {/* Progress Indicator */}
              <View style={styles.resumeProgressContainer}>
                <View style={styles.resumeProgressTrack}>
                  <View style={[styles.resumeProgressBar, { width: `${((activeSession.currentStep || 1) - 1) / (activeSession.totalSteps || 6) * 100}%` }]} />
                </View>
                <Text style={styles.resumeProgressText}>
                  {Math.round(((activeSession.currentStep || 1) - 1) / (activeSession.totalSteps || 6) * 100)}% Complete
                </Text>
              </View>

              <TouchableOpacity 
                style={styles.resumeBtn}
                onPress={() => navigation.navigate('RepairSteps', { sessionId: activeSession.id })}
                activeOpacity={0.85}
              >
                <Text style={styles.resumeBtnText}>Resume Fix Now ⚡</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : null}

        {/* Points Summary */}
        {userPoints && (
          <View style={styles.statsRow}>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>{userPoints.totalPoints || 0}</Text>
              <Text style={styles.statLabel}>Total Points</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>{userPoints.completedFixes || 0}</Text>
              <Text style={styles.statLabel}>Fixes Done</Text>
            </View>
            <TouchableOpacity
              style={[styles.statCard, styles.statCardCta]}
              onPress={() => navigation.navigate('Leaderboard')}
            >
              <Text style={styles.statValue}>#{userPoints.rank || '—'}</Text>
              <Text style={styles.statLabel}>My Rank</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Quick Links */}
        <View style={styles.quickLinks}>
          <TouchableOpacity
            style={styles.quickLink}
            onPress={() => navigation.navigate('CommunityFeed')}
          >
            <Text style={styles.quickLinkIcon}>👥</Text>
            <Text style={styles.quickLinkLabel}>Community</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.quickLink}
            onPress={() => navigation.navigate('MyFixes')}
          >
            <Text style={styles.quickLinkIcon}>📋</Text>
            <Text style={styles.quickLinkLabel}>My Fixes</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.quickLink}
            onPress={() => navigation.navigate('Leaderboard')}
          >
            <Text style={styles.quickLinkIcon}>🏆</Text>
            <Text style={styles.quickLinkLabel}>Leaderboard</Text>
          </TouchableOpacity>
        </View>

        {/* How It Works */}
        <View style={styles.howSection}>
          <Text style={styles.sectionTitle}>How It Works</Text>
          {[
            { icon: '📷', step: '1', title: 'Snap the Issue', desc: 'Take a clear photo of the broken item' },
            { icon: '🤖', step: '2', title: 'AI Diagnoses', desc: 'Gemini Vision identifies the problem & risk' },
            { icon: '📋', step: '3', title: 'Follow Steps', desc: '6–8 guided steps with proof verification' },
            { icon: '🏆', step: '4', title: 'Earn Points', desc: 'Get rewards and share your fix to community' },
          ].map((item) => (
            <View key={item.step} style={styles.howCard}>
              <View style={styles.howStep}>
                <Text style={styles.howStepNum}>{item.step}</Text>
              </View>
              <Text style={styles.howIcon}>{item.icon}</Text>
              <View style={styles.howText}>
                <Text style={styles.howTitle}>{item.title}</Text>
                <Text style={styles.howDesc}>{item.desc}</Text>
              </View>
            </View>
          ))}
        </View>

        {/* Recent Sessions */}
        {recentSessions.length > 0 && (
          <View style={styles.recentSection}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Recent Fixes</Text>
              <TouchableOpacity onPress={() => navigation.navigate('MyFixes')}>
                <Text style={styles.seeAll}>See All →</Text>
              </TouchableOpacity>
            </View>
            {recentSessions.map((session) => (
              <TouchableOpacity
                key={session.id}
                style={styles.sessionCard}
                onPress={() => openSession(session)}
                activeOpacity={0.8}
              >
                <Text style={styles.sessionIcon}>
                  {CATEGORY_ICONS[session.category] || '🏠'}
                </Text>
                <View style={styles.sessionInfo}>
                  <Text style={styles.sessionTitle} numberOfLines={1}>
                    {session.diagnosis?.issueTitle || session.issueTitle || 'Repair Session'}
                  </Text>
                  <View style={styles.sessionMeta}>
                    <View style={[styles.statusBadge, {
                      backgroundColor: session.status === 'completed' ? Colors.successBg :
                        session.status === 'stopped_unsafe' ? Colors.errorBg : Colors.warningBg
                    }]}>
                      <Text style={[styles.statusText, {
                        color: session.status === 'completed' ? Colors.success :
                          session.status === 'stopped_unsafe' ? Colors.error : Colors.warning
                      }]}>
                        {STATUS_LABELS[session.status] || session.status}
                      </Text>
                    </View>
                    {session.pointsEarned > 0 && (
                      <Text style={styles.sessionPoints}>+{session.pointsEarned} pts</Text>
                    )}
                  </View>
                </View>
                <Text style={styles.sessionArrow}>›</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* Safety Notice */}
        <View style={styles.safetyNote}>
          <Text style={styles.safetyIcon}>⚠️</Text>
          <Text style={styles.safetyText}>
            <Text style={{ fontWeight: '800' }}>Safety First: </Text>
            High-risk issues (electrical panels, gas leaks, structural damage) will automatically stop the guide and recommend a professional.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  header: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: Spacing.xl, paddingVertical: Spacing.lg,
    backgroundColor: Colors.surface, borderBottomWidth: 1, borderBottomColor: Colors.border,
    ...Shadows.sm,
  },
  menuBtn: { padding: Spacing.xs },
  menuIcon: { fontSize: 22, color: Colors.text },
  headerTitle: { flex: 1, paddingHorizontal: Spacing.md },
  headerTitleText: { fontSize: 17, fontWeight: '800', color: Colors.text },
  headerSubtitle: { fontSize: 11, color: Colors.textMuted, fontWeight: '500', marginTop: 1 },
  pointsBtn: {
    alignItems: 'center', backgroundColor: Colors.primaryBg,
    borderRadius: Radius.md, paddingHorizontal: Spacing.md, paddingVertical: Spacing.xs,
    borderWidth: 1, borderColor: Colors.primaryMuted,
  },
  pointsIcon: { fontSize: 16 },
  pointsCount: { fontSize: 12, fontWeight: '900', color: Colors.primary },
  scroll: { flex: 1 },
  heroCard: {
    margin: Spacing.xl, borderRadius: Radius.xl, overflow: 'hidden',
    backgroundColor: Colors.surface, ...Shadows.glow,
    borderWidth: 1, borderColor: Colors.primaryMuted,
  },
  heroGradient: {
    backgroundColor: Colors.primary, padding: Spacing['2xl'],
    alignItems: 'center',
  },
  heroEmoji: { fontSize: 48, marginBottom: Spacing.sm },
  heroTitle: { fontSize: 26, fontWeight: '900', color: '#fff', marginBottom: Spacing.xs },
  heroSubtitle: { fontSize: 13, color: 'rgba(255,255,255,0.85)', textAlign: 'center', lineHeight: 18 },
  pickRow: { flexDirection: 'row', padding: Spacing.lg, gap: Spacing.md },
  pickBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: Spacing.xs, paddingVertical: Spacing.md, borderRadius: Radius.lg,
  },
  pickBtnPrimary: { backgroundColor: Colors.primary },
  pickBtnSecondary: { backgroundColor: Colors.bg, borderWidth: 1.5, borderColor: Colors.border },
  pickBtnIcon: { fontSize: 18 },
  pickBtnLabel: { fontSize: 14, fontWeight: '800', color: Colors.text },
  statsRow: { flexDirection: 'row', marginHorizontal: Spacing.xl, gap: Spacing.md, marginBottom: Spacing.lg },
  statCard: {
    flex: 1, backgroundColor: Colors.surface, borderRadius: Radius.lg,
    padding: Spacing.md, alignItems: 'center', borderWidth: 1, borderColor: Colors.border, ...Shadows.sm,
  },
  statCardCta: { backgroundColor: Colors.primaryBg, borderColor: Colors.primaryMuted },
  statValue: { fontSize: 22, fontWeight: '900', color: Colors.text },
  statLabel: { fontSize: 10, fontWeight: '700', color: Colors.textMuted, marginTop: 2 },
  quickLinks: {
    flexDirection: 'row', marginHorizontal: Spacing.xl,
    gap: Spacing.md, marginBottom: Spacing.xl,
  },
  quickLink: {
    flex: 1, backgroundColor: Colors.surface, borderRadius: Radius.lg,
    padding: Spacing.md, alignItems: 'center', borderWidth: 1, borderColor: Colors.border, ...Shadows.sm,
  },
  quickLinkIcon: { fontSize: 22, marginBottom: 4 },
  quickLinkLabel: { fontSize: 10, fontWeight: '800', color: Colors.textSecondary },
  howSection: { marginHorizontal: Spacing.xl, marginBottom: Spacing.xl },
  sectionTitle: { fontSize: 16, fontWeight: '900', color: Colors.text, marginBottom: Spacing.md },
  howCard: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.md,
    backgroundColor: Colors.surface, borderRadius: Radius.lg, padding: Spacing.md,
    marginBottom: Spacing.sm, borderWidth: 1, borderColor: Colors.border, ...Shadows.sm,
  },
  howStep: {
    width: 28, height: 28, borderRadius: 14, backgroundColor: Colors.primary,
    alignItems: 'center', justifyContent: 'center',
  },
  howStepNum: { fontSize: 12, fontWeight: '900', color: '#fff' },
  howIcon: { fontSize: 22 },
  howText: { flex: 1 },
  howTitle: { fontSize: 13, fontWeight: '800', color: Colors.text },
  howDesc: { fontSize: 11, color: Colors.textMuted, marginTop: 1 },
  recentSection: { marginHorizontal: Spacing.xl, marginBottom: Spacing.xl },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Spacing.md },
  seeAll: { fontSize: 12, fontWeight: '700', color: Colors.primary },
  sessionCard: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.md,
    backgroundColor: Colors.surface, borderRadius: Radius.lg, padding: Spacing.md,
    marginBottom: Spacing.sm, borderWidth: 1, borderColor: Colors.border, ...Shadows.sm,
  },
  sessionIcon: { fontSize: 28 },
  sessionInfo: { flex: 1 },
  sessionTitle: { fontSize: 13, fontWeight: '800', color: Colors.text },
  sessionMeta: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, marginTop: 4 },
  statusBadge: { paddingHorizontal: Spacing.xs, paddingVertical: 2, borderRadius: Radius.sm },
  statusText: { fontSize: 10, fontWeight: '800' },
  sessionPoints: { fontSize: 11, fontWeight: '700', color: Colors.primary },
  sessionArrow: { fontSize: 20, color: Colors.textMuted },
  safetyNote: {
    flexDirection: 'row', gap: Spacing.md, marginHorizontal: Spacing.xl,
    marginBottom: Spacing.xl, backgroundColor: Colors.warningBg, borderRadius: Radius.lg,
    padding: Spacing.md, borderWidth: 1, borderColor: Colors.warning + '40',
  },
  safetyIcon: { fontSize: 20 },
  safetyText: { flex: 1, fontSize: 12, color: Colors.textSecondary, lineHeight: 17 },
  resumeCard: {
    marginHorizontal: Spacing.xl,
    marginBottom: Spacing.lg,
  },
  resumeCardOutline: {
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderWidth: 1.5,
    borderColor: 'rgba(124, 58, 237, 0.3)',
    borderRadius: Radius.xl,
    padding: Spacing.lg,
    ...Shadows.glow,
  },
  resumeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.xs,
  },
  resumeBadge: {
    fontSize: 10,
    fontWeight: '900',
    color: Colors.primary,
    letterSpacing: 0.5,
  },
  resumeStepCount: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textMuted,
  },
  resumeTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.text,
    marginBottom: Spacing.md,
  },
  resumeProgressContainer: {
    marginBottom: Spacing.md,
  },
  resumeProgressTrack: {
    height: 6,
    backgroundColor: Colors.borderLight,
    borderRadius: Radius.full,
    overflow: 'hidden',
    marginBottom: Spacing.xs,
  },
  resumeProgressBar: {
    height: '100%',
    backgroundColor: Colors.primary,
    borderRadius: Radius.full,
  },
  resumeProgressText: {
    fontSize: 10,
    color: Colors.textMuted,
    fontWeight: '700',
  },
  resumeBtn: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.lg,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadows.glow,
  },
  resumeBtnText: {
    color: '#FFF',
    fontSize: 13,
    fontWeight: '800',
  },
});
