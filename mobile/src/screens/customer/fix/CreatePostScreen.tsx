import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, TextInput,
  ScrollView, Alert, ActivityIndicator, Image,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { httpsCallable } from 'firebase/functions';
import { functions as fbFunctions } from '../../../lib/firebase';
import { useAuthStore } from '../../../store/authStore';
import { Colors, Spacing, Radius, Shadows } from '../../../theme/tokens';

export default function CreatePostScreen({ navigation, route }: any) {
  const insets = useSafeAreaInsets();
  const { user } = useAuthStore();
  const { sessionId, sessionData } = route.params || {};

  const [caption, setCaption] = useState('');
  const [generatingCaption, setGeneratingCaption] = useState(false);
  const [posting, setPosting] = useState(false);

  useEffect(() => {
    if (sessionId) generateCaption();
  }, []);

  const generateCaption = async () => {
    setGeneratingCaption(true);
    try {
      const generateCommunityCaption = httpsCallable(fbFunctions, 'generateCommunityCaption');
      const result: any = await generateCommunityCaption({
        sessionId,
        userId: user?.uid,
        language: 'en',
      });
      setCaption(result.data.caption || '');
    } catch (err) {
      setCaption(`Just fixed my ${sessionData?.diagnosis?.issueTitle || 'home issue'} with PocketFix AI! 🔧✨ DIY feels amazing!`);
    } finally {
      setGeneratingCaption(false);
    }
  };

  const createPost = async () => {
    if (!caption.trim()) {
      Alert.alert('Required', 'Please add a caption for your post.');
      return;
    }

    setPosting(true);
    try {
      const createCommunityPost = httpsCallable(fbFunctions, 'createCommunityPost');
      const result: any = await createCommunityPost({
        sessionId,
        userId: user?.uid,
        caption: caption.trim(),
        afterImageUrl: sessionData?.afterImageUri || sessionData?.afterImageUrl || '',
      });

      Alert.alert(
        '✅ Posted!',
        result.data.alreadyExists
          ? 'Your fix was already shared to the community!'
          : 'Your repair has been shared to the community! You earned +25 bonus points! 🎉',
        [{ text: 'View Community', onPress: () => navigation.navigate('CommunityFeed') }]
      );
    } catch (err: any) {
      Alert.alert('Post Failed', err.message || 'Could not create post. Please ensure your repair is completed first.');
    } finally {
      setPosting(false);
    }
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Text style={styles.backIcon}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Share to Community</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={{ padding: Spacing.xl, paddingBottom: 120 }}>
        {/* After Image Preview */}
        {(sessionData?.afterImageUri || sessionData?.afterImageUrl) && (
          <Image
            source={{ uri: sessionData.afterImageUri || sessionData.afterImageUrl }}
            style={styles.afterPreview}
            resizeMode="cover"
          />
        )}

        {/* Fix Info Card */}
        <View style={styles.fixInfoCard}>
          <Text style={styles.fixTitle}>{sessionData?.diagnosis?.issueTitle || 'Home Repair'}</Text>
          <View style={styles.fixMeta}>
            {sessionData?.pointsEarned > 0 && (
              <View style={styles.pointsBadge}>
                <Text style={styles.pointsBadgeText}>⭐ +{sessionData.pointsEarned} pts</Text>
              </View>
            )}
            {sessionData?.difficulty && (
              <View style={styles.diffBadge}>
                <Text style={styles.diffBadgeText}>{sessionData.difficulty} fix</Text>
              </View>
            )}
          </View>
        </View>

        {/* Caption Input */}
        <View style={styles.captionSection}>
          <View style={styles.captionHeader}>
            <Text style={styles.captionLabel}>Your Caption</Text>
            <TouchableOpacity onPress={generateCaption} disabled={generatingCaption} style={styles.regenerateBtn}>
              {generatingCaption ? (
                <ActivityIndicator size="small" color={Colors.primary} />
              ) : (
                <Text style={styles.regenerateBtnText}>🤖 Regenerate</Text>
              )}
            </TouchableOpacity>
          </View>

          {generatingCaption && !caption ? (
            <View style={styles.captionLoading}>
              <ActivityIndicator color={Colors.primary} />
              <Text style={styles.captionLoadingText}>AI is writing your caption...</Text>
            </View>
          ) : (
            <TextInput
              style={styles.captionInput}
              value={caption}
              onChangeText={setCaption}
              placeholder="Write something about your repair..."
              placeholderTextColor={Colors.textMuted}
              multiline
              maxLength={500}
              textAlignVertical="top"
            />
          )}

          <Text style={styles.charCount}>{caption.length}/500</Text>
        </View>

        {/* Community Rules */}
        <View style={styles.rulesCard}>
          <Text style={styles.rulesTitle}>📋 Community Rules</Text>
          <Text style={styles.rulesText}>
            • Only completed, AI-verified repairs can be shared{'\n'}
            • Be honest and helpful in your posts{'\n'}
            • No spam or promotional content{'\n'}
            • Earn +25 bonus points for sharing!
          </Text>
        </View>

        {/* Bonus Points Notice */}
        <View style={styles.bonusCard}>
          <Text style={styles.bonusIcon}>🏆</Text>
          <Text style={styles.bonusText}>
            Sharing this repair earns you <Text style={{ fontWeight: '900', color: Colors.primary }}>+25 bonus points</Text> and the <Text style={{ fontWeight: '800' }}>Community Helper</Text> badge!
          </Text>
        </View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 20) }]}>
        <TouchableOpacity
          style={[styles.postBtn, (!caption.trim() || posting) && styles.postBtnDisabled]}
          onPress={createPost}
          disabled={!caption.trim() || posting}
          activeOpacity={0.85}
        >
          {posting ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <>
              <Text style={styles.postBtnIcon}>👥</Text>
              <Text style={styles.postBtnLabel}>Post to Community</Text>
            </>
          )}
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
  afterPreview: { width: '100%', height: 220, borderRadius: Radius.xl, marginBottom: Spacing.lg },
  fixInfoCard: {
    backgroundColor: Colors.surface, borderRadius: Radius.lg, padding: Spacing.lg,
    borderWidth: 1, borderColor: Colors.border, marginBottom: Spacing.lg, ...Shadows.sm,
  },
  fixTitle: { fontSize: 16, fontWeight: '800', color: Colors.text, marginBottom: Spacing.sm },
  fixMeta: { flexDirection: 'row', gap: Spacing.sm },
  pointsBadge: {
    backgroundColor: Colors.primaryBg, borderRadius: Radius.full,
    paddingHorizontal: Spacing.md, paddingVertical: 4,
    borderWidth: 1, borderColor: Colors.primaryMuted,
  },
  pointsBadgeText: { fontSize: 12, fontWeight: '800', color: Colors.primary },
  diffBadge: {
    backgroundColor: Colors.bg, borderRadius: Radius.full,
    paddingHorizontal: Spacing.md, paddingVertical: 4,
    borderWidth: 1, borderColor: Colors.border,
  },
  diffBadgeText: { fontSize: 12, fontWeight: '700', color: Colors.textSecondary },
  captionSection: {
    backgroundColor: Colors.surface, borderRadius: Radius.xl, padding: Spacing.lg,
    borderWidth: 1, borderColor: Colors.border, marginBottom: Spacing.lg, ...Shadows.sm,
  },
  captionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Spacing.md },
  captionLabel: { fontSize: 14, fontWeight: '800', color: Colors.text },
  regenerateBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: Colors.primaryBg, borderRadius: Radius.md, paddingHorizontal: Spacing.sm, paddingVertical: 4,
  },
  regenerateBtnText: { fontSize: 12, fontWeight: '700', color: Colors.primary },
  captionLoading: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, padding: Spacing.md },
  captionLoadingText: { fontSize: 13, color: Colors.textMuted },
  captionInput: {
    fontSize: 14, color: Colors.text, lineHeight: 21, minHeight: 120,
    borderWidth: 1, borderColor: Colors.border, borderRadius: Radius.lg, padding: Spacing.md,
  },
  charCount: { fontSize: 11, color: Colors.textMuted, textAlign: 'right', marginTop: 4 },
  rulesCard: {
    backgroundColor: Colors.bg, borderRadius: Radius.lg, padding: Spacing.lg,
    borderWidth: 1, borderColor: Colors.border, marginBottom: Spacing.md,
  },
  rulesTitle: { fontSize: 13, fontWeight: '800', color: Colors.text, marginBottom: Spacing.sm },
  rulesText: { fontSize: 12, color: Colors.textSecondary, lineHeight: 19 },
  bonusCard: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.md,
    backgroundColor: Colors.primaryBg, borderRadius: Radius.lg, padding: Spacing.md,
    borderWidth: 1, borderColor: Colors.primaryMuted,
  },
  bonusIcon: { fontSize: 24 },
  bonusText: { flex: 1, fontSize: 12, color: Colors.textSecondary, lineHeight: 17 },
  footer: {
    paddingHorizontal: Spacing.xl, paddingTop: Spacing.md,
    backgroundColor: Colors.surface, borderTopWidth: 1, borderTopColor: Colors.border,
  },
  postBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: Spacing.sm, backgroundColor: Colors.primary, borderRadius: Radius.lg,
    paddingVertical: Spacing.lg, ...Shadows.glow,
  },
  postBtnDisabled: { opacity: 0.5 },
  postBtnIcon: { fontSize: 20 },
  postBtnLabel: { fontSize: 16, fontWeight: '900', color: '#fff' },
});
