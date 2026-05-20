import React, { useState, useRef, useEffect } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, Image,
  ActivityIndicator, Alert, Animated, Dimensions, ScrollView,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { httpsCallable } from 'firebase/functions';
import { ref, uploadString, getDownloadURL } from 'firebase/storage';
import { functions as fbFunctions } from '../../../lib/firebase';
import { useAuthStore } from '../../../store/authStore';
import { Colors, Spacing, Radius, Shadows, Typography } from '../../../theme/tokens';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

// Try to get storage — may not exist yet in the firebase.ts config
let storage: any = null;
try {
  const { getStorage } = require('firebase/storage');
  const { getApp } = require('firebase/app');
  storage = getStorage(getApp(), 'gs://aiseekho-fbeb1.appspot.com');
} catch (e) {
  console.warn('[ImagePreview] Storage not initialized, using base64 directly');
}

export default function ImagePreviewScreen({ navigation, route }: any) {
  const insets = useSafeAreaInsets();
  const { user } = useAuthStore();
  const { imageUri, imageBase64, mimeType = 'image/jpeg' } = route.params || {};

  const [analyzing, setAnalyzing] = useState(false);
  const [progress, setProgress] = useState(0);

  const pulseAnim = useRef(new Animated.Value(1)).current;
  const progressAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (analyzing) {
      // Pulse animation
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, { toValue: 1.05, duration: 800, useNativeDriver: true }),
          Animated.timing(pulseAnim, { toValue: 1, duration: 800, useNativeDriver: true }),
        ])
      ).start();

      // Progress animation
      let val = 0;
      const interval = setInterval(() => {
        val += Math.random() * 8;
        if (val > 90) val = 90;
        setProgress(val);
        Animated.timing(progressAnim, { toValue: val / 100, duration: 300, useNativeDriver: false }).start();
      }, 600);

      return () => {
        clearInterval(interval);
        pulseAnim.stopAnimation();
      };
    }
  }, [analyzing]);

  const analyzeImage = async () => {
    if (!imageBase64) {
      Alert.alert('Error', 'No image data available. Please go back and try again.');
      return;
    }
    if (!user?.uid) {
      Alert.alert('Error', 'Please log in to use AI Fix Assistant.');
      return;
    }

    setAnalyzing(true);

    try {
      // Upload image to Storage if available
      let beforeImageUrl = '';
      if (storage) {
        try {
          const storageRef = ref(storage, `repairImages/${user.uid}/temp_${Date.now()}.jpg`);
          await uploadString(storageRef, imageBase64, 'base64', { contentType: mimeType });
          beforeImageUrl = await getDownloadURL(storageRef);
        } catch (storageErr) {
          console.warn('[ImagePreview] Storage upload failed, continuing with base64:', storageErr);
        }
      }

      // Call Gemini Vision
      const analyzeRepairImage = httpsCallable(fbFunctions, 'analyzeRepairImage');
      const result: any = await analyzeRepairImage({
        imageBase64,
        mimeType,
        userId: user.uid,
        language: 'en',
        beforeImageUrl,
      });

      setProgress(100);
      Animated.timing(progressAnim, { toValue: 1, duration: 300, useNativeDriver: false }).start();

      await new Promise(r => setTimeout(r, 400));

      navigation.replace('Diagnosis', {
        sessionId: result.data.sessionId,
        diagnosis: result.data.diagnosis,
        steps: result.data.steps,
        shouldDIY: result.data.shouldDIY,
        riskLevel: result.data.riskLevel,
        difficulty: result.data.difficulty,
        professionalRecommended: result.data.professionalRecommended,
        imageUri,
      });
    } catch (err: any) {
      setAnalyzing(false);
      console.error('[ImagePreview] Analysis error:', err);
      Alert.alert(
        'Analysis Failed',
        'Gemini Vision could not analyze the image. Please ensure the image is clear and try again.\n\n' + (err.message || ''),
        [{ text: 'OK' }]
      );
    }
  };

  if (!imageUri) {
    return (
      <View style={[styles.container, { paddingTop: insets.top, alignItems: 'center', justifyContent: 'center' }]}>
        <Text style={{ color: Colors.textMuted }}>No image selected.</Text>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Text style={{ color: Colors.primary, fontWeight: '700' }}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const progressWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => !analyzing && navigation.goBack()} style={styles.backBtn}>
          <Text style={styles.backIcon}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Image Preview</Text>
        <View style={{ width: 60 }} />
      </View>

      <ScrollView contentContainerStyle={{ flexGrow: 1, paddingBottom: 32 }}>
        {/* Image Preview */}
        <Animated.View style={[styles.imageContainer, { transform: [{ scale: pulseAnim }] }]}>
          <Image
            source={{ uri: imageUri }}
            style={styles.previewImage}
            resizeMode="cover"
          />
          {analyzing && (
            <View style={styles.analyzingOverlay}>
              <View style={styles.scanLine} />
              <View style={styles.analyzingContent}>
                <Text style={styles.analyzingEmoji}>🤖</Text>
                <Text style={styles.analyzingTitle}>Gemini Vision Analyzing...</Text>
                <Text style={styles.analyzingSubtitle}>Identifying issue, risk level & repair steps</Text>
              </View>
            </View>
          )}
        </Animated.View>

        {/* Progress Bar */}
        {analyzing && (
          <View style={styles.progressContainer}>
            <View style={styles.progressTrack}>
              <Animated.View style={[styles.progressFill, { width: progressWidth }]} />
            </View>
            <Text style={styles.progressText}>{Math.round(progress)}% analyzed</Text>
          </View>
        )}

        {/* Info Cards */}
        {!analyzing && (
          <>
            <View style={styles.infoSection}>
              <Text style={styles.infoTitle}>What Gemini Will Analyze:</Text>
              {[
                { icon: '🔍', text: 'Identify the exact issue' },
                { icon: '⚠️', text: 'Assess safety risk level' },
                { icon: '🔧', text: 'List required tools & materials' },
                { icon: '📋', text: 'Generate 6–8 step repair guide' },
              ].map((item, i) => (
                <View key={i} style={styles.infoRow}>
                  <Text style={styles.infoIcon}>{item.icon}</Text>
                  <Text style={styles.infoText}>{item.text}</Text>
                </View>
              ))}
            </View>

            <View style={styles.tipCard}>
              <Text style={styles.tipIcon}>💡</Text>
              <Text style={styles.tipText}>
                <Text style={{ fontWeight: '800' }}>Tip: </Text>
                For best results, ensure the image is well-lit and the damaged area is clearly visible.
              </Text>
            </View>
          </>
        )}

        {/* Loading info steps */}
        {analyzing && (
          <View style={styles.loadingSteps}>
            {[
              { done: progress > 15, label: '🔍 Scanning image for damage patterns' },
              { done: progress > 35, label: '⚠️ Evaluating safety risk level' },
              { done: progress > 55, label: '🔧 Identifying required tools' },
              { done: progress > 75, label: '📋 Generating step-by-step guide' },
              { done: progress > 90, label: '✅ Finalizing repair plan' },
            ].map((step, i) => (
              <View key={i} style={styles.loadingStep}>
                <View style={[styles.loadingDot, step.done && styles.loadingDotDone]}>
                  {step.done ? (
                    <Text style={styles.loadingCheck}>✓</Text>
                  ) : (
                    <ActivityIndicator size="small" color={Colors.textMuted} />
                  )}
                </View>
                <Text style={[styles.loadingLabel, step.done && styles.loadingLabelDone]}>
                  {step.label}
                </Text>
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      {/* Analyze Button */}
      {!analyzing && (
        <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 20) }]}>
          <TouchableOpacity
            style={styles.analyzeBtn}
            onPress={analyzeImage}
            activeOpacity={0.85}
          >
            <Text style={styles.analyzeIcon}>🤖</Text>
            <Text style={styles.analyzeLabel}>Analyze with Gemini Vision</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.retakeBtn}>
            <Text style={styles.retakeLabel}>Retake Photo</Text>
          </TouchableOpacity>
        </View>
      )}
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
  backBtn: { padding: Spacing.xs },
  backIcon: { fontSize: 14, fontWeight: '700', color: Colors.primary },
  headerTitle: { fontSize: 16, fontWeight: '800', color: Colors.text },
  imageContainer: {
    margin: Spacing.xl, borderRadius: Radius.xl, overflow: 'hidden',
    ...Shadows.glow, backgroundColor: Colors.dark,
  },
  previewImage: { width: '100%', height: SCREEN_HEIGHT * 0.38 },
  analyzingOverlay: {
    ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(15,23,42,0.6)',
    justifyContent: 'center', alignItems: 'center',
  },
  scanLine: {
    position: 'absolute', left: 0, right: 0, height: 2,
    backgroundColor: Colors.primary + 'AA', top: '50%',
  },
  analyzingContent: { alignItems: 'center' },
  analyzingEmoji: { fontSize: 40, marginBottom: Spacing.sm },
  analyzingTitle: { fontSize: 16, fontWeight: '900', color: '#fff', marginBottom: 4 },
  analyzingSubtitle: { fontSize: 12, color: 'rgba(255,255,255,0.7)', textAlign: 'center' },
  progressContainer: { marginHorizontal: Spacing.xl, marginBottom: Spacing.lg },
  progressTrack: {
    height: 6, backgroundColor: Colors.border, borderRadius: Radius.full, overflow: 'hidden',
  },
  progressFill: { height: 6, backgroundColor: Colors.primary, borderRadius: Radius.full },
  progressText: { fontSize: 11, color: Colors.textMuted, marginTop: 4, textAlign: 'center', fontWeight: '700' },
  infoSection: {
    marginHorizontal: Spacing.xl, backgroundColor: Colors.surface,
    borderRadius: Radius.xl, padding: Spacing.lg, borderWidth: 1, borderColor: Colors.border, ...Shadows.sm,
    marginBottom: Spacing.md,
  },
  infoTitle: { fontSize: 14, fontWeight: '800', color: Colors.text, marginBottom: Spacing.md },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, marginBottom: Spacing.sm },
  infoIcon: { fontSize: 18, width: 24 },
  infoText: { fontSize: 13, color: Colors.textSecondary, fontWeight: '600' },
  tipCard: {
    flexDirection: 'row', gap: Spacing.md, marginHorizontal: Spacing.xl,
    backgroundColor: Colors.primaryBg, borderRadius: Radius.lg, padding: Spacing.md,
    borderWidth: 1, borderColor: Colors.primaryMuted,
  },
  tipIcon: { fontSize: 18 },
  tipText: { flex: 1, fontSize: 12, color: Colors.textSecondary, lineHeight: 17 },
  loadingSteps: { marginHorizontal: Spacing.xl, gap: Spacing.sm },
  loadingStep: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  loadingDot: {
    width: 28, height: 28, borderRadius: 14, backgroundColor: Colors.border,
    alignItems: 'center', justifyContent: 'center',
  },
  loadingDotDone: { backgroundColor: Colors.successBg },
  loadingCheck: { fontSize: 14, color: Colors.success, fontWeight: '900' },
  loadingLabel: { fontSize: 13, color: Colors.textMuted, fontWeight: '600', flex: 1 },
  loadingLabelDone: { color: Colors.text, fontWeight: '700' },
  footer: {
    paddingHorizontal: Spacing.xl, paddingTop: Spacing.md,
    backgroundColor: Colors.surface, borderTopWidth: 1, borderTopColor: Colors.border,
  },
  analyzeBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: Spacing.sm, backgroundColor: Colors.primary, borderRadius: Radius.lg,
    paddingVertical: Spacing.lg, ...Shadows.glow,
  },
  analyzeIcon: { fontSize: 20 },
  analyzeLabel: { fontSize: 16, fontWeight: '900', color: '#fff' },
  retakeBtn: { alignItems: 'center', paddingVertical: Spacing.md },
  retakeLabel: { fontSize: 14, fontWeight: '700', color: Colors.textMuted },
});
