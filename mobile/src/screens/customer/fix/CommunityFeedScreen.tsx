import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  ActivityIndicator, Image, RefreshControl, TextInput, Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { collection, query, where, orderBy, limit, onSnapshot } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { db, functions as fbFunctions } from '../../../lib/firebase';
import { useAuthStore } from '../../../store/authStore';
import { Colors, Spacing, Radius, Shadows } from '../../../theme/tokens';

const CATEGORY_ICONS: Record<string, string> = {
  plumbing: '🔧', electrical: '⚡', carpentry: '🪵',
  appliance_repair: '📺', painting: '🎨', general: '🏠',
};

const TIME_AGO = (timestamp: any): string => {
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

function PostCard({ post, currentUserId, onLike, onComment, onDelete, navigation }: any) {
  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(post.likesCount || 0);
  const [togglingLike, setTogglingLike] = useState(false);
  const [viewMode, setViewMode] = useState<'before' | 'after'>('after');

  const handleLike = async () => {
    if (togglingLike) return;
    setTogglingLike(true);
    const newLiked = !liked;
    setLiked(newLiked);
    setLikeCount((prev: number) => prev + (newLiked ? 1 : -1));
    try {
      await onLike(post.id, newLiked);
    } catch (err) {
      setLiked(!newLiked);
      setLikeCount((prev: number) => prev + (newLiked ? -1 : 1));
    } finally {
      setTogglingLike(false);
    }
  };

  return (
    <TouchableOpacity
      style={styles.postCard}
      onPress={() => navigation.navigate('PostDetails', { post })}
      activeOpacity={0.9}
    >
      {/* Post Header */}
      <View style={styles.postHeader}>
        <View style={styles.postAvatar}>
          <Text style={styles.postAvatarIcon}>{CATEGORY_ICONS[post.category] || '🏠'}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.postUserName}>{post.userName || 'PocketFix User'}</Text>
          <Text style={styles.postTime}>{TIME_AGO(post.createdAt)}</Text>
        </View>
        <View style={styles.difficultyBadge}>
          <Text style={styles.difficultyText}>{post.difficulty || 'medium'}</Text>
        </View>
        {post.userId === currentUserId && (
          <TouchableOpacity onPress={() => onDelete(post.id)} style={styles.deleteBtn}>
            <Text style={styles.deleteBtnText}>🗑</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Before/After Image Section */}
      <View style={styles.imageWrapper}>
        {viewMode === 'after' && post.afterImageUrl ? (
          <Image source={{ uri: post.afterImageUrl }} style={styles.postImage} resizeMode="cover" />
        ) : viewMode === 'before' && post.beforeImageUrl ? (
          <Image source={{ uri: post.beforeImageUrl }} style={styles.postImage} resizeMode="cover" />
        ) : post.afterImageUrl ? (
          <Image source={{ uri: post.afterImageUrl }} style={styles.postImage} resizeMode="cover" />
        ) : (
          <View style={styles.postImagePlaceholder}>
            <Text style={styles.postImagePlaceholderIcon}>{CATEGORY_ICONS[post.category] || '🏠'}</Text>
            <Text style={styles.postImagePlaceholderText}>{post.issueTitle || 'Home Repair'}</Text>
          </View>
        )}

        {/* Before / After Toggle Buttons Overlay */}
        {post.beforeImageUrl && post.afterImageUrl ? (
          <View style={styles.toggleOverlay}>
            <TouchableOpacity
              style={[styles.toggleTab, viewMode === 'before' && styles.toggleTabActive]}
              onPress={() => setViewMode('before')}
            >
              <Text style={[styles.toggleTabText, viewMode === 'before' && styles.toggleTabTextActive]}>Before</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.toggleTab, viewMode === 'after' && styles.toggleTabActive]}
              onPress={() => setViewMode('after')}
            >
              <Text style={[styles.toggleTabText, viewMode === 'after' && styles.toggleTabTextActive]}>After</Text>
            </TouchableOpacity>
          </View>
        ) : null}

        {/* AI Verified Badge Overlay */}
        {(post.beforeImageUrl || post.aiVerified || post.isAiVerified) ? (
          <View style={styles.aiVerifiedOverlay}>
            <Text style={styles.aiVerifiedText}>🤖 AI VERIFIED</Text>
          </View>
        ) : null}
      </View>

      {/* Caption */}
      <Text style={styles.postCaption} numberOfLines={3}>{post.caption}</Text>

      {/* Points Badge */}
      {post.pointsEarned > 0 && (
        <View style={styles.pointsBadge}>
          <Text style={styles.pointsBadgeText}>⭐ +{post.pointsEarned} pts earned</Text>
        </View>
      )}

      {/* Actions */}
      <View style={styles.postActions}>
        <TouchableOpacity style={styles.actionBtn} onPress={handleLike}>
          <Text style={[styles.actionIcon, liked && { color: Colors.error }]}>
            {liked ? '❤️' : '🤍'}
          </Text>
          <Text style={styles.actionCount}>{likeCount}</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.actionBtn}
          onPress={() => navigation.navigate('PostDetails', { post })}
        >
          <Text style={styles.actionIcon}>💬</Text>
          <Text style={styles.actionCount}>{post.commentsCount || 0}</Text>
        </TouchableOpacity>
        <View style={{ flex: 1 }} />
        <Text style={styles.categoryTag}>{post.issueTitle || post.category}</Text>
      </View>
    </TouchableOpacity>
  );
}

export default function CommunityFeedScreen({ navigation }: any) {
  const insets = useSafeAreaInsets();
  const { user } = useAuthStore();
  const [posts, setPosts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    const q = query(
      collection(db, 'communityPosts'),
      orderBy('createdAt', 'desc'),
      limit(30)
    );

    const unsub = onSnapshot(q, (snap) => {
      const allPosts = snap.docs
        .map(d => ({ id: d.id, ...d.data() }))
        .filter((p: any) => !p.deletedAt);
      setPosts(allPosts);
      setLoading(false);
      setRefreshing(false);
    }, (err) => {
      console.warn('[CommunityFeed] Error:', err);
      setLoading(false);
    });

    return () => unsub();
  }, []);

  const handleLike = async (postId: string) => {
    const togglePostLike = httpsCallable(fbFunctions, 'togglePostLike');
    await togglePostLike({ postId, userId: user?.uid });
  };

  const handleDelete = (postId: string) => {
    Alert.alert('Delete Post', 'Are you sure you want to delete this post?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive',
        onPress: async () => {
          try {
            const deleteCommunityPost = httpsCallable(fbFunctions, 'deleteCommunityPost');
            await deleteCommunityPost({ postId, userId: user?.uid });
          } catch (err: any) {
            Alert.alert('Error', err.message || 'Could not delete post.');
          }
        }
      }
    ]);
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
        <View>
          <Text style={styles.headerTitle}>Community Fixes</Text>
          <Text style={styles.headerSub}>Repairs shared by the community</Text>
        </View>
        <TouchableOpacity onPress={() => navigation.navigate('Leaderboard')} style={styles.leaderboardBtn}>
          <Text style={styles.leaderboardBtnText}>🏆</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => setRefreshing(true)} tintColor={Colors.primary} />}
        contentContainerStyle={{ paddingBottom: 100 }}
        showsVerticalScrollIndicator={false}
      >
        {posts.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>👥</Text>
            <Text style={styles.emptyTitle}>No community posts yet</Text>
            <Text style={styles.emptySub}>Complete a repair and share it to be the first!</Text>
            <TouchableOpacity
              style={styles.emptyBtn}
              onPress={() => navigation.navigate('AIFixAssistant')}
            >
              <Text style={styles.emptyBtnText}>Start a Repair</Text>
            </TouchableOpacity>
          </View>
        ) : (
          posts.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              currentUserId={user?.uid}
              onLike={handleLike}
              onDelete={handleDelete}
              navigation={navigation}
            />
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  header: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: Spacing.xl, paddingVertical: Spacing.md,
    backgroundColor: Colors.surface, borderBottomWidth: 1, borderBottomColor: Colors.border,
    gap: Spacing.md,
  },
  backBtn: { padding: Spacing.xs },
  backIcon: { fontSize: 20, fontWeight: '700', color: Colors.text },
  headerTitle: { fontSize: 16, fontWeight: '900', color: Colors.text },
  headerSub: { fontSize: 11, color: Colors.textMuted, fontWeight: '500' },
  leaderboardBtn: { marginLeft: 'auto' as any, padding: Spacing.xs },
  leaderboardBtnText: { fontSize: 24 },
  postCard: {
    backgroundColor: Colors.surface, marginHorizontal: Spacing.xl, marginTop: Spacing.lg,
    borderRadius: Radius.xl, borderWidth: 1, borderColor: Colors.border, ...Shadows.md,
    overflow: 'hidden',
  },
  postHeader: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.sm,
    padding: Spacing.md,
  },
  postAvatar: {
    width: 40, height: 40, borderRadius: 20, backgroundColor: Colors.primaryBg,
    alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: Colors.primaryMuted,
  },
  postAvatarIcon: { fontSize: 20 },
  postUserName: { fontSize: 13, fontWeight: '800', color: Colors.text },
  postTime: { fontSize: 10, color: Colors.textMuted, fontWeight: '500' },
  difficultyBadge: {
    backgroundColor: Colors.bg, borderRadius: Radius.full,
    paddingHorizontal: Spacing.sm, paddingVertical: 3,
    borderWidth: 1, borderColor: Colors.border,
  },
  difficultyText: { fontSize: 10, fontWeight: '700', color: Colors.textMuted },
  deleteBtn: { padding: Spacing.xs },
  deleteBtnText: { fontSize: 16 },
  postImage: { width: '100%', height: 220 },
  postImagePlaceholder: {
    height: 180, backgroundColor: Colors.primaryBg, alignItems: 'center', justifyContent: 'center',
  },
  postImagePlaceholderIcon: { fontSize: 48, marginBottom: Spacing.xs },
  postImagePlaceholderText: { fontSize: 14, fontWeight: '700', color: Colors.textSecondary },
  postCaption: {
    fontSize: 13, color: Colors.text, lineHeight: 19,
    padding: Spacing.md, paddingBottom: Spacing.xs,
  },
  pointsBadge: {
    marginHorizontal: Spacing.md, marginBottom: Spacing.xs,
    backgroundColor: Colors.primaryBg, borderRadius: Radius.full,
    paddingHorizontal: Spacing.md, paddingVertical: 3,
    alignSelf: 'flex-start',
  },
  pointsBadgeText: { fontSize: 11, fontWeight: '800', color: Colors.primary },
  postActions: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.md,
    paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm,
    borderTopWidth: 1, borderTopColor: Colors.borderLight,
  },
  actionBtn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  actionIcon: { fontSize: 18 },
  actionCount: { fontSize: 12, fontWeight: '700', color: Colors.textMuted },
  categoryTag: { fontSize: 11, fontWeight: '700', color: Colors.textMuted },
  emptyState: { alignItems: 'center', paddingTop: 80, paddingHorizontal: Spacing['2xl'] },
  emptyIcon: { fontSize: 64, marginBottom: Spacing.md },
  emptyTitle: { fontSize: 18, fontWeight: '900', color: Colors.text, marginBottom: Spacing.xs },
  emptySub: { fontSize: 13, color: Colors.textMuted, textAlign: 'center', marginBottom: Spacing.xl },
  emptyBtn: { backgroundColor: Colors.primary, borderRadius: Radius.lg, paddingVertical: Spacing.md, paddingHorizontal: Spacing['2xl'] },
  emptyBtnText: { fontSize: 14, fontWeight: '800', color: '#fff' },
  imageWrapper: {
    position: 'relative',
    width: '100%',
    overflow: 'hidden',
  },
  toggleOverlay: {
    position: 'absolute',
    bottom: Spacing.sm,
    right: Spacing.sm,
    flexDirection: 'row',
    backgroundColor: 'rgba(0,0,0,0.65)',
    borderRadius: Radius.full,
    padding: 2,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
  },
  toggleTab: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: Radius.full,
  },
  toggleTabActive: {
    backgroundColor: Colors.primary,
  },
  toggleTabText: {
    fontSize: 10,
    color: 'rgba(255,255,255,0.7)',
    fontWeight: '800',
  },
  toggleTabTextActive: {
    color: '#FFF',
  },
  aiVerifiedOverlay: {
    position: 'absolute',
    top: Spacing.sm,
    left: Spacing.sm,
    backgroundColor: 'rgba(124, 58, 237, 0.85)',
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  aiVerifiedText: {
    color: '#FFF',
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
});
