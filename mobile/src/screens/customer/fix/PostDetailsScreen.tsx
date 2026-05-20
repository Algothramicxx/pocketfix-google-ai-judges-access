import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  ActivityIndicator, Image, TextInput, Alert, KeyboardAvoidingView, Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { collection, onSnapshot, orderBy, query } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { db, functions as fbFunctions } from '../../../lib/firebase';
import { useAuthStore } from '../../../store/authStore';
import { Colors, Spacing, Radius, Shadows } from '../../../theme/tokens';

export default function PostDetailsScreen({ navigation, route }: any) {
  const insets = useSafeAreaInsets();
  const { user } = useAuthStore();
  const { post } = route.params || {};

  const [comments, setComments] = useState<any[]>([]);
  const [commentText, setCommentText] = useState('');
  const [posting, setPosting] = useState(false);
  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(post?.likesCount || 0);

  useEffect(() => {
    if (!post?.id) return;
    const q = query(
      collection(db, 'communityPosts', post.id, 'comments'),
      orderBy('createdAt', 'asc')
    );
    const unsub = onSnapshot(q, (snap) => {
      setComments(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    }, (err) => console.warn('[PostDetails] Comments error:', err));
    return () => unsub();
  }, [post?.id]);

  const handleLike = async () => {
    const newLiked = !liked;
    setLiked(newLiked);
    setLikeCount((p: number) => p + (newLiked ? 1 : -1));
    try {
      const togglePostLike = httpsCallable(fbFunctions, 'togglePostLike');
      await togglePostLike({ postId: post.id, userId: user?.uid });
    } catch (err) {
      setLiked(!newLiked);
      setLikeCount((p: number) => p + (newLiked ? -1 : 1));
    }
  };

  const submitComment = async () => {
    if (!commentText.trim()) return;
    setPosting(true);
    try {
      const addPostComment = httpsCallable(fbFunctions, 'addPostComment');
      await addPostComment({
        postId: post.id,
        userId: user?.uid,
        userName: user?.name || 'User',
        comment: commentText.trim(),
      });
      setCommentText('');
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Could not post comment.');
    } finally {
      setPosting(false);
    }
  };

  if (!post) {
    return (
      <View style={[styles.container, { paddingTop: insets.top, alignItems: 'center', justifyContent: 'center' }]}>
        <Text style={{ color: Colors.textMuted }}>Post not found.</Text>
      </View>
    );
  }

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

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Text style={styles.backIcon}>←</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Community Post</Text>
          <View style={{ width: 40 }} />
        </View>

        <ScrollView contentContainerStyle={{ paddingBottom: 100 }} showsVerticalScrollIndicator={false}>
          {/* Post Image */}
          {post.afterImageUrl ? (
            <Image source={{ uri: post.afterImageUrl }} style={styles.postImage} resizeMode="cover" />
          ) : null}

          <View style={{ padding: Spacing.xl }}>
            {/* Caption */}
            <Text style={styles.caption}>{post.caption}</Text>

            {/* Meta */}
            <View style={styles.metaRow}>
              <View style={styles.metaPill}>
                <Text style={styles.metaText}>{post.issueTitle || 'Home Repair'}</Text>
              </View>
              {post.pointsEarned > 0 && (
                <View style={[styles.metaPill, { backgroundColor: Colors.primaryBg }]}>
                  <Text style={[styles.metaText, { color: Colors.primary }]}>⭐ +{post.pointsEarned} pts</Text>
                </View>
              )}
            </View>

            {/* Like / Comment Actions */}
            <View style={styles.actionsRow}>
              <TouchableOpacity style={styles.likeBtn} onPress={handleLike}>
                <Text style={{ fontSize: 22 }}>{liked ? '❤️' : '🤍'}</Text>
                <Text style={styles.likeCount}>{likeCount}</Text>
              </TouchableOpacity>
              <Text style={styles.commentCount}>💬 {comments.length} comments</Text>
              <Text style={styles.timeAgo}>{TIME_AGO(post.createdAt)}</Text>
            </View>

            {/* Before/After comparison if both exist */}
            {post.beforeImageUrl && post.afterImageUrl && (
              <View style={styles.comparisonSection}>
                <Text style={styles.sectionTitle}>Before & After</Text>
                <View style={styles.comparisonRow}>
                  <View style={styles.comparisonItem}>
                    <Text style={styles.comparisonLabel}>Before</Text>
                    <Image source={{ uri: post.beforeImageUrl }} style={styles.comparisonImg} resizeMode="cover" />
                  </View>
                  <View style={styles.comparisonItem}>
                    <Text style={[styles.comparisonLabel, { color: Colors.success }]}>After ✓</Text>
                    <Image source={{ uri: post.afterImageUrl }} style={styles.comparisonImg} resizeMode="cover" />
                  </View>
                </View>
              </View>
            )}

            {/* Comments Section */}
            <Text style={styles.sectionTitle}>Comments ({comments.length})</Text>
            {comments.length === 0 && (
              <Text style={styles.noComments}>No comments yet. Be the first to comment!</Text>
            )}
            {comments.map((comment) => (
              <View key={comment.id} style={styles.commentCard}>
                <View style={styles.commentAvatar}>
                  <Text style={styles.commentAvatarIcon}>👤</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.commentUser}>{comment.userName || 'User'}</Text>
                  <Text style={styles.commentText}>{comment.comment}</Text>
                  <Text style={styles.commentTime}>{TIME_AGO(comment.createdAt)}</Text>
                </View>
              </View>
            ))}
          </View>
        </ScrollView>

        {/* Comment Input */}
        <View style={[styles.commentInput, { paddingBottom: Math.max(insets.bottom, 16) }]}>
          <TextInput
            style={styles.commentTextInput}
            value={commentText}
            onChangeText={setCommentText}
            placeholder="Add a comment..."
            placeholderTextColor={Colors.textMuted}
            maxLength={500}
            multiline
          />
          <TouchableOpacity
            style={[styles.sendBtn, (!commentText.trim() || posting) && styles.sendBtnDisabled]}
            onPress={submitComment}
            disabled={!commentText.trim() || posting}
          >
            {posting ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <Text style={styles.sendBtnText}>Send</Text>
            )}
          </TouchableOpacity>
        </View>
      </View>
    </KeyboardAvoidingView>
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
  postImage: { width: '100%', height: 280 },
  caption: { fontSize: 14, color: Colors.text, lineHeight: 21, marginBottom: Spacing.md, fontWeight: '500' },
  metaRow: { flexDirection: 'row', gap: Spacing.sm, marginBottom: Spacing.md, flexWrap: 'wrap' },
  metaPill: {
    backgroundColor: Colors.bg, borderRadius: Radius.full, paddingHorizontal: Spacing.md,
    paddingVertical: 4, borderWidth: 1, borderColor: Colors.border,
  },
  metaText: { fontSize: 11, fontWeight: '700', color: Colors.textSecondary },
  actionsRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.lg, marginBottom: Spacing.xl },
  likeBtn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  likeCount: { fontSize: 14, fontWeight: '800', color: Colors.textSecondary },
  commentCount: { fontSize: 13, fontWeight: '700', color: Colors.textMuted },
  timeAgo: { marginLeft: 'auto' as any, fontSize: 11, color: Colors.textMuted },
  comparisonSection: { marginBottom: Spacing.xl },
  sectionTitle: { fontSize: 15, fontWeight: '900', color: Colors.text, marginBottom: Spacing.md },
  comparisonRow: { flexDirection: 'row', gap: Spacing.md },
  comparisonItem: { flex: 1 },
  comparisonLabel: { fontSize: 11, fontWeight: '700', color: Colors.textMuted, marginBottom: 4 },
  comparisonImg: { width: '100%', height: 140, borderRadius: Radius.lg },
  noComments: { fontSize: 13, color: Colors.textMuted, fontStyle: 'italic', marginBottom: Spacing.lg },
  commentCard: {
    flexDirection: 'row', gap: Spacing.md, marginBottom: Spacing.md,
    backgroundColor: Colors.surface, borderRadius: Radius.lg, padding: Spacing.md,
    borderWidth: 1, borderColor: Colors.border, ...Shadows.sm,
  },
  commentAvatar: {
    width: 32, height: 32, borderRadius: 16, backgroundColor: Colors.primaryBg,
    alignItems: 'center', justifyContent: 'center',
  },
  commentAvatarIcon: { fontSize: 16 },
  commentUser: { fontSize: 12, fontWeight: '800', color: Colors.text, marginBottom: 2 },
  commentText: { fontSize: 13, color: Colors.textSecondary, lineHeight: 18 },
  commentTime: { fontSize: 10, color: Colors.textMuted, marginTop: 4 },
  commentInput: {
    flexDirection: 'row', alignItems: 'flex-end', gap: Spacing.sm,
    paddingHorizontal: Spacing.lg, paddingTop: Spacing.sm,
    backgroundColor: Colors.surface, borderTopWidth: 1, borderTopColor: Colors.border,
  },
  commentTextInput: {
    flex: 1, backgroundColor: Colors.bg, borderRadius: Radius.lg, paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm, fontSize: 13, color: Colors.text, maxHeight: 100,
    borderWidth: 1, borderColor: Colors.border,
  },
  sendBtn: {
    backgroundColor: Colors.primary, borderRadius: Radius.lg,
    paddingHorizontal: Spacing.lg, paddingVertical: Spacing.sm, minWidth: 64, alignItems: 'center',
  },
  sendBtnDisabled: { opacity: 0.5 },
  sendBtnText: { fontSize: 13, fontWeight: '900', color: '#fff' },
});
