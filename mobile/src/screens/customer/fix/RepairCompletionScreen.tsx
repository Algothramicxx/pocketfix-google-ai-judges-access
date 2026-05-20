import React, { useState, useRef, useEffect } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  Animated, Alert, ActivityIndicator, Image,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { httpsCallable } from 'firebase/functions';
import { functions as fbFunctions } from '../../../lib/firebase';
import { useAuthStore } from '../../../store/authStore';
import { Colors, Spacing, Radius, Shadows } from '../../../theme/tokens';

const BADGE_INFO: Record<string, { icon: string; label: string; desc: string }> = {
  first_fix: { icon: '🥇', label: 'First Fix!', desc: 'Completed your first repair' },
  diy_starter: { icon: '🔨', label: 'DIY Starter', desc: 'Completed 3 repairs' },
  leak_solver: { icon: '💧', label: 'Leak Solver', desc: 'Fixed a plumbing issue' },
  safety_first: { icon: '🦺', label: 'Safety First', desc: 'Acknowledged all safety checks' },
  top_fixer: { icon: '🏆', label: 'Top Fixer', desc: 'Earned 500+ points' },
  community_helper: { icon: '👥', label: 'Community Helper', desc: 'Shared a repair to community' },
};

export default function RepairCompletionScreen({ navigation, route }: any) {
  const insets = useSafeAreaInsets();
  const { user } = useAuthStore();
  const { sessionId, sessionData } = route.params || {};

  const [afterImageUri, setAfterImageUri] = useState<string | null>(null);
  const [afterImageBase64, setAfterImageBase64] = useState<string | null>(null);
  const [completing, setCompleting] = useState(false);
  const [completed, setCompleted] = useState(sessionData?.status === 'completed');
  const [pointsData, setPointsData] = useState<any>(null);

  const celebrateAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.5)).current;

  useEffect(() => {
    if (completed) {
      Animated.parallel([
        Animated.timing(celebrateAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
        Animated.spring(scaleAnim, { toValue: 1, friction: 6, tension: 80, useNativeDriver: true }),
      ]).start();
    }
  }, [completed]);

  const pickAfterImage = async () => {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    Alert.alert(
      'After Photo',
      'Take a photo showing the completed repair',
      [
        {
          text: '📷 Camera',
          onPress: async () => {
            const result = await ImagePicker.launchCameraAsync({
              mediaTypes: ImagePicker.MediaTypeOptions.Images,
              quality: 0.8, base64: true, allowsEditing: true, aspect: [4, 3],
            });
            if (!result.canceled && result.assets[0]) {
              setAfterImageUri(result.assets[0].uri);
              setAfterImageBase64(result.assets[0].base64 || null);
            }
          }
        },
        {
          text: '🖼️ Gallery',
          onPress: async () => {
            const result = await ImagePicker.launchImageLibraryAsync({
              mediaTypes: ImagePicker.MediaTypeOptions.Images,
              quality: 0.8, base64: true, allowsEditing: true, aspect: [4, 3],
            });
            if (!result.canceled && result.assets[0]) {
              setAfterImageUri(result.assets[0].uri);
              setAfterImageBase64(result.assets[0].base64 || null);
            }
          }
        },
        { text: 'Cancel', style: 'cancel' }
      ]
    );
  };

  const completeRepair = async () => {
    if (!afterImageUri) {
      Alert.alert('Required', 'Please take an "after" photo showing the completed repair.');
      return;
    }

    setCompleting(true);
    try {
      const completeRepairSession = httpsCallable(fbFunctions, 'completeRepairSession');
      await completeRepairSession({
        sessionId,
        userId: user?.uid,
        afterImageUrl: afterImageUri,
        safetyAcknowledged: sessionData?.safetyAcknowledged || false,
      });

      const awardRepairPoints = httpsCallable(fbFunctions, 'awardRepairPoints');
      const pointsResult: any = await awardRepairPoints({ sessionId, userId: user?.uid });
      setPointsData(pointsResult.data);
      setCompleted(true);
    } catch (err: any) {
      console.error('[RepairCompletion] Error:', err);
      Alert.alert('Error', 'Could not complete session. Please try again.\n' + (err.message || ''));
    } finally {
      setCompleting(false);
    }
  };

  if (!completed) {
    // "Upload after photo" phase
    return (
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Text style={styles.backIcon}>←</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>🎉 Almost Done!</Text>
          <View style={{ width: 40 }} />
        </View>

        <ScrollView contentContainerStyle={{ padding: Spacing.xl }}>
          <View style={styles.afterCard}>
            <Text style={styles.afterEmoji}>📸</Text>
            <Text style={styles.afterTitle}>Take Your "After" Photo</Text>
            <Text style={styles.afterSubtitle}>
              Show the world your repair is complete! Take a clear photo of the fixed area.
            </Text>

            {afterImageUri ? (
              <TouchableOpacity onPress={pickAfterImage}>
                <Image source={{ uri: afterImageUri }} style={styles.afterPreview} resizeMode="cover" />
                <Text style={styles.changePhoto}>Tap to change</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity style={styles.pickAfterBtn} onPress={pickAfterImage}>
                <Text style={styles.pickAfterIcon}>📷</Text>
                <Text style={styles.pickAfterLabel}>Take After Photo</Text>
              </TouchableOpacity>
            )}
          </View>

          <View style={styles.pointsPreview}>
            <Text style={styles.pointsPreviewTitle}>🏆 Points You'll Earn</Text>
            <Text style={styles.pointsPreviewSub}>
              Based on {sessionData?.difficulty || 'medium'} difficulty — completing and sharing will earn you bonus points!
            </Text>
          </View>

          <TouchableOpacity
            style={[styles.completeBtn, !afterImageUri && styles.completeBtnDisabled]}
            onPress={completeRepair}
            disabled={!afterImageUri || completing}
            activeOpacity={0.85}
          >
            {completing ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <Text style={styles.completeBtnIcon}>✅</Text>
                <Text style={styles.completeBtnLabel}>Complete Repair</Text>
              </>
            )}
          </TouchableOpacity>
        </ScrollView>
      </View>
    );
  }

  // Completion celebration view
  const newBadges: string[] = pointsData?.newBadges || [];

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <ScrollView contentContainerStyle={{ padding: Spacing.xl, paddingBottom: 120 }}>
        {/* Celebration Header */}
        <Animated.View style={[styles.celebrationCard, { opacity: celebrateAnim, transform: [{ scale: scaleAnim }] }]}>
          <Text style={styles.celebEmoji}>🎉</Text>
          <Text style={styles.celebTitle}>Repair Complete!</Text>
          <Text style={styles.celebSubtitle}>You've successfully fixed the issue with AI guidance!</Text>

          {/* Points Badge */}
          <View style={styles.pointsBadge}>
            <Text style={styles.pointsBadgeIcon}>⭐</Text>
            <Text style={styles.pointsBadgeValue}>+{pointsData?.pointsEarned || sessionData?.pointsEarned || 0}</Text>
            <Text style={styles.pointsBadgeLabel}>Points Earned</Text>
          </View>

          <Text style={styles.totalPoints}>
            Total: {pointsData?.totalPoints || 0} pts | #{pointsData?.rank || '—'} Ranked
          </Text>
        </Animated.View>

        {/* New Badges */}
        {newBadges.length > 0 && (
          <View style={styles.badgesSection}>
            <Text style={styles.sectionTitle}>🏅 New Badges Unlocked!</Text>
            {newBadges.map((badge) => {
              const info = BADGE_INFO[badge] || { icon: '🏅', label: badge, desc: '' };
              return (
                <View key={badge} style={styles.badgeCard}>
                  <Text style={styles.badgeIcon}>{info.icon}</Text>
                  <View>
                    <Text style={styles.badgeLabel}>{info.label}</Text>
                    <Text style={styles.badgeDesc}>{info.desc}</Text>
                  </View>
                </View>
              );
            })}
          </View>
        )}

        {/* Before/After Images */}
        {(sessionData?.beforeImageUrl || afterImageUri) && (
          <View style={styles.beforeAfterSection}>
            <Text style={styles.sectionTitle}>Before & After</Text>
            <View style={styles.beforeAfterRow}>
              {sessionData?.beforeImageUrl ? (
                <View style={styles.baSide}>
                  <Text style={styles.baLabel}>Before</Text>
                  <Image source={{ uri: sessionData.beforeImageUrl }} style={styles.baImage} resizeMode="cover" />
                </View>
              ) : null}
              {afterImageUri ? (
                <View style={styles.baSide}>
                  <Text style={[styles.baLabel, { color: Colors.success }]}>After ✓</Text>
                  <Image source={{ uri: afterImageUri }} style={styles.baImage} resizeMode="cover" />
                </View>
              ) : null}
            </View>
          </View>
        )}
      </ScrollView>

      {/* Footer CTAs */}
      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 20) }]}>
        <TouchableOpacity
          style={styles.shareBtn}
          onPress={() => navigation.navigate('CreatePost', { sessionId, sessionData: { ...sessionData, pointsEarned: pointsData?.pointsEarned, afterImageUri } })}
          activeOpacity={0.85}
        >
          <Text style={styles.shareBtnIcon}>👥</Text>
          <Text style={styles.shareBtnLabel}>Share to Community (+25 pts)</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.homeBtn}
          onPress={() => navigation.navigate('AIFixAssistant')}
          activeOpacity={0.85}
        >
          <Text style={styles.homeBtnLabel}>Back to AI Fix Home</Text>
        </TouchableOpacity>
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
  backBtn: { width: 40, padding: Spacing.xs },
  backIcon: { fontSize: 20, fontWeight: '700', color: Colors.text },
  headerTitle: { fontSize: 16, fontWeight: '800', color: Colors.text },
  afterCard: {
    backgroundColor: Colors.surface, borderRadius: Radius.xl, padding: Spacing.xl,
    alignItems: 'center', borderWidth: 1, borderColor: Colors.border, ...Shadows.md, marginBottom: Spacing.xl,
  },
  afterEmoji: { fontSize: 48, marginBottom: Spacing.md },
  afterTitle: { fontSize: 20, fontWeight: '900', color: Colors.text, marginBottom: Spacing.xs },
  afterSubtitle: { fontSize: 13, color: Colors.textMuted, textAlign: 'center', lineHeight: 18, marginBottom: Spacing.xl },
  afterPreview: { width: 280, height: 200, borderRadius: Radius.lg, marginBottom: 4 },
  changePhoto: { fontSize: 11, color: Colors.primary, textAlign: 'center', marginBottom: Spacing.md, fontWeight: '700' },
  pickAfterBtn: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.sm,
    backgroundColor: Colors.primaryBg, borderRadius: Radius.lg, paddingVertical: Spacing.lg,
    paddingHorizontal: Spacing['2xl'], borderWidth: 2, borderStyle: 'dashed' as any, borderColor: Colors.primaryMuted,
    marginBottom: Spacing.md,
  },
  pickAfterIcon: { fontSize: 24 },
  pickAfterLabel: { fontSize: 14, fontWeight: '800', color: Colors.primary },
  pointsPreview: {
    backgroundColor: Colors.primaryBg, borderRadius: Radius.xl, padding: Spacing.lg,
    borderWidth: 1, borderColor: Colors.primaryMuted, marginBottom: Spacing.xl,
  },
  pointsPreviewTitle: { fontSize: 14, fontWeight: '800', color: Colors.primary, marginBottom: 4 },
  pointsPreviewSub: { fontSize: 12, color: Colors.textSecondary, lineHeight: 17 },
  completeBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: Spacing.sm, backgroundColor: Colors.success, borderRadius: Radius.lg,
    paddingVertical: Spacing.lg, ...Shadows.md,
  },
  completeBtnDisabled: { opacity: 0.5 },
  completeBtnIcon: { fontSize: 20 },
  completeBtnLabel: { fontSize: 16, fontWeight: '900', color: '#fff' },
  celebrationCard: {
    backgroundColor: Colors.primary, borderRadius: Radius.xl, padding: Spacing['2xl'],
    alignItems: 'center', marginBottom: Spacing.xl, ...Shadows.glow,
  },
  celebEmoji: { fontSize: 64, marginBottom: Spacing.md },
  celebTitle: { fontSize: 28, fontWeight: '900', color: '#fff', marginBottom: Spacing.xs },
  celebSubtitle: { fontSize: 13, color: 'rgba(255,255,255,0.85)', textAlign: 'center', marginBottom: Spacing.xl },
  pointsBadge: {
    backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: Radius.xl, padding: Spacing.lg,
    alignItems: 'center', width: 160, marginBottom: Spacing.md,
  },
  pointsBadgeIcon: { fontSize: 36, marginBottom: 4 },
  pointsBadgeValue: { fontSize: 36, fontWeight: '900', color: '#fff' },
  pointsBadgeLabel: { fontSize: 12, color: 'rgba(255,255,255,0.8)', fontWeight: '700' },
  totalPoints: { fontSize: 13, color: 'rgba(255,255,255,0.9)', fontWeight: '700' },
  badgesSection: { marginBottom: Spacing.xl },
  sectionTitle: { fontSize: 16, fontWeight: '900', color: Colors.text, marginBottom: Spacing.md },
  badgeCard: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.md,
    backgroundColor: Colors.surface, borderRadius: Radius.lg, padding: Spacing.md,
    marginBottom: Spacing.sm, borderWidth: 1, borderColor: Colors.border, ...Shadows.sm,
  },
  badgeIcon: { fontSize: 32 },
  badgeLabel: { fontSize: 14, fontWeight: '800', color: Colors.text },
  badgeDesc: { fontSize: 11, color: Colors.textMuted },
  beforeAfterSection: { marginBottom: Spacing.xl },
  beforeAfterRow: { flexDirection: 'row', gap: Spacing.md },
  baSide: { flex: 1 },
  baLabel: { fontSize: 12, fontWeight: '800', color: Colors.textMuted, marginBottom: 4 },
  baImage: { width: '100%', height: 160, borderRadius: Radius.lg },
  footer: {
    paddingHorizontal: Spacing.xl, paddingTop: Spacing.md,
    backgroundColor: Colors.surface, borderTopWidth: 1, borderTopColor: Colors.border,
    gap: Spacing.sm,
  },
  shareBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Spacing.sm,
    backgroundColor: Colors.primary, borderRadius: Radius.lg, paddingVertical: Spacing.lg, ...Shadows.glow,
  },
  shareBtnIcon: { fontSize: 20 },
  shareBtnLabel: { fontSize: 15, fontWeight: '900', color: '#fff' },
  homeBtn: { alignItems: 'center', paddingVertical: Spacing.md },
  homeBtnLabel: { fontSize: 14, fontWeight: '700', color: Colors.textMuted },
});
