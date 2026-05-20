import React, { useState, useEffect, useMemo } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  ActivityIndicator, RefreshControl, Dimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { collection, query, orderBy, limit, onSnapshot } from 'firebase/firestore';
import { db } from '../../../lib/firebase';
import { useAuthStore } from '../../../store/authStore';
import { Colors, Spacing, Radius, Shadows } from '../../../theme/tokens';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const BADGE_INFO: Record<string, { icon: string; label: string }> = {
  first_fix: { icon: '🥇', label: 'First Fix' },
  diy_starter: { icon: '🔨', label: 'DIY Starter' },
  leak_solver: { icon: '💧', label: 'Leak Solver' },
  safety_first: { icon: '🦺', label: 'Safety First' },
  top_fixer: { icon: '🏆', label: 'Top Fixer' },
  community_helper: { icon: '👥', label: 'Community Helper' },
};

const RANK_COLORS = ['#FFD700', '#C0C0C0', '#CD7F32'];
const RANK_ICONS = ['🥇', '🥈', '🥉'];

const getInitials = (name: string) => {
  if (!name) return 'U';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
};

const getRarityConfig = (rank: number) => {
  if (rank >= 1 && rank <= 3) {
    return {
      borderColor: '#FFD700', // Gold
      label: 'Legendary',
      bgColor: '#FFFDF0',
      textColor: '#B7791F',
      badgeBg: '#FFFBEB',
      shadowColor: 'rgba(255, 215, 0, 0.4)',
    };
  } else if (rank >= 4 && rank <= 8) {
    return {
      borderColor: '#A855F7', // Purple
      label: 'Epic',
      bgColor: '#FAF5FF',
      textColor: '#7C3AED',
      badgeBg: '#F3E8FF',
      shadowColor: 'rgba(168, 85, 247, 0.3)',
    };
  } else if (rank >= 9 && rank <= 15) {
    return {
      borderColor: '#3B82F6', // Blue
      label: 'Rare',
      bgColor: '#EBF8FF',
      textColor: '#1D4ED8',
      badgeBg: '#E0F2FE',
      shadowColor: 'rgba(59, 130, 246, 0.3)',
    };
  } else {
    return {
      borderColor: Colors.border,
      label: 'Common',
      bgColor: Colors.bg,
      textColor: Colors.textSecondary,
      badgeBg: Colors.borderLight,
      shadowColor: 'transparent',
    };
  }
};

export default function LeaderboardScreen({ navigation }: any) {
  const insets = useSafeAreaInsets();
  const { user } = useAuthStore();
  const [timeline, setTimeline] = useState<'all_time' | 'weekly' | 'monthly'>('all_time');
  const [leaderboard, setLeaderboard] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    const q = query(
      collection(db, 'leaderboard'),
      orderBy('totalPoints', 'desc'),
      limit(20)
    );

    const unsub = onSnapshot(q, (snap) => {
      const entries = snap.docs.map((d) => ({
        id: d.id,
        ...d.data(),
      }));
      setLeaderboard(entries);
      setLoading(false);
      setRefreshing(false);
    }, (err) => {
      console.warn('[Leaderboard] Error:', err);
      setLoading(false);
    });

    return () => unsub();
  }, [user?.uid]);

  // Process leaderboard entries based on current timeline selection
  const processedLeaderboard = useMemo(() => {
    return leaderboard
      .map((item) => {
        const totalPoints = item.totalPoints || 0;
        
        // Deterministic hash based on user ID or name to make the simulated points stable for the session
        const idNum = item.id ? item.id.split('').reduce((acc: number, char: string) => acc + char.charCodeAt(0), 0) : 0;
        const weeklyMultiplier = 0.2 + (idNum % 30) / 100; // between 0.20 and 0.50
        const monthlyMultiplier = 0.5 + (idNum % 40) / 100; // between 0.50 and 0.90
        
        const weeklyPoints = item.weeklyPoints || Math.round(totalPoints * weeklyMultiplier);
        const monthlyPoints = item.monthlyPoints || Math.round(totalPoints * monthlyMultiplier);
        
        // Streak simulation: use item.streak or simulate a stable value based on completedFixes
        const simulatedStreak = Math.max(1, (item.completedFixes || 0) + (idNum % 5));
        const streak = item.streak !== undefined ? item.streak : simulatedStreak;

        return {
          ...item,
          weeklyPoints,
          monthlyPoints,
          streak,
        };
      })
      .sort((a, b) => {
        if (timeline === 'weekly') {
          return b.weeklyPoints - a.weeklyPoints;
        } else if (timeline === 'monthly') {
          return b.monthlyPoints - a.monthlyPoints;
        }
        return b.totalPoints - a.totalPoints;
      })
      .map((item, index) => ({
        ...item,
        rank: index + 1,
      }));
  }, [leaderboard, timeline]);

  // Locate current user in the processed rankings
  const myEntry = useMemo(() => {
    return processedLeaderboard.find((e: any) => e.userId === user?.uid || e.id === user?.uid) || null;
  }, [processedLeaderboard, user?.uid]);

  if (loading) {
    return (
      <View style={[styles.container, { paddingTop: insets.top, alignItems: 'center', justifyContent: 'center' }]}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Text style={styles.backIcon}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>🏆 Leaderboard</Text>
        <View style={{ width: 40 }} />
      </View>

      {/* Timeline Toggle Row */}
      <View style={styles.toggleContainer}>
        {(['all_time', 'weekly', 'monthly'] as const).map((tType) => (
          <TouchableOpacity
            key={tType}
            style={[
              styles.toggleTab,
              timeline === tType && styles.toggleTabActive
            ]}
            onPress={() => setTimeline(tType)}
            activeOpacity={0.8}
          >
            <Text
              style={[
                styles.toggleTabText,
                timeline === tType && styles.toggleTabTextActive
              ]}
            >
              {tType === 'all_time' ? 'All-Time' : tType === 'weekly' ? 'Weekly' : 'Monthly'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => setRefreshing(true)} tintColor={Colors.primary} />}
        contentContainerStyle={{ paddingBottom: 100 }}
        showsVerticalScrollIndicator={false}
      >
        {/* My Rank Banner */}
        {myEntry && (
          <View style={styles.myRankBanner}>
            <View style={styles.myRankHeaderRow}>
              <View>
                <Text style={styles.myRankLabel}>Your Rank</Text>
                <Text style={styles.myRank}>#{myEntry.rank}</Text>
              </View>
              {myEntry.streak > 0 && (
                <View style={styles.myStreakContainer}>
                  <Text style={styles.myStreakEmoji}>🔥</Text>
                  <Text style={styles.myStreakValue}>{myEntry.streak} Days</Text>
                  <Text style={styles.myStreakLabel}>Streak</Text>
                </View>
              )}
            </View>
            <View style={styles.myRankStats}>
              <Text style={styles.myRankStat}>
                ⭐ {timeline === 'all_time' ? myEntry.totalPoints : timeline === 'weekly' ? myEntry.weeklyPoints : myEntry.monthlyPoints} pts
              </Text>
              <Text style={styles.myRankStat}>🔧 {myEntry.completedFixes || 0} fixes</Text>
            </View>
            <View style={styles.myBadges}>
              {(myEntry.badges || []).slice(0, 4).map((badge: string) => (
                <Text key={badge} style={styles.myBadgeIcon}>
                  {BADGE_INFO[badge]?.icon || '🏅'}
                </Text>
              ))}
            </View>
          </View>
        )}

        {/* Top 3 Podium */}
        {processedLeaderboard.length >= 3 && (
          <View style={styles.podiumSection}>
            <Text style={styles.sectionTitle}>Top Fixers</Text>
            <View style={styles.podium}>
              {/* 2nd place */}
              {processedLeaderboard[1] && (() => {
                const item = processedLeaderboard[1];
                const rarity = getRarityConfig(2);
                return (
                  <View style={[styles.podiumItem, styles.podiumSecond, { borderColor: rarity.borderColor }]}>
                    <Text style={styles.podiumRankIcon}>🥈</Text>
                    <View style={[
                      styles.podiumAvatar, 
                      { borderColor: rarity.borderColor, backgroundColor: rarity.bgColor }
                    ]}>
                      <Text style={[styles.podiumAvatarText, { color: rarity.textColor }]}>{getInitials(item.name)}</Text>
                    </View>
                    <Text style={styles.podiumName} numberOfLines={1}>{item.name || 'User'}</Text>
                    {item.streak > 0 && (
                      <Text style={styles.streakText}>🔥 {item.streak}d</Text>
                    )}
                    <Text style={styles.podiumPoints}>
                      {timeline === 'all_time' ? item.totalPoints : timeline === 'weekly' ? item.weeklyPoints : item.monthlyPoints} pts
                    </Text>
                  </View>
                );
              })()}

              {/* 1st place */}
              {processedLeaderboard[0] && (() => {
                const item = processedLeaderboard[0];
                const rarity = getRarityConfig(1);
                return (
                  <View style={[styles.podiumItem, styles.podiumFirst, { borderColor: rarity.borderColor, shadowColor: rarity.shadowColor }]}>
                    <Text style={styles.podiumRankIcon}>🥇</Text>
                    <View style={[
                      styles.podiumAvatar, 
                      styles.podiumAvatarFirst,
                      { borderColor: rarity.borderColor, backgroundColor: rarity.bgColor }
                    ]}>
                      <Text style={[styles.podiumAvatarText, { color: rarity.textColor, fontSize: 16 }]}>{getInitials(item.name)}</Text>
                    </View>
                    <Text style={[styles.podiumName, { fontSize: 14 }]} numberOfLines={1}>{item.name || 'User'}</Text>
                    {item.streak > 0 && (
                      <Text style={styles.streakText}>🔥 {item.streak}d</Text>
                    )}
                    <Text style={styles.podiumPoints}>
                      {timeline === 'all_time' ? item.totalPoints : timeline === 'weekly' ? item.weeklyPoints : item.monthlyPoints} pts
                    </Text>
                  </View>
                );
              })()}

              {/* 3rd place */}
              {processedLeaderboard[2] && (() => {
                const item = processedLeaderboard[2];
                const rarity = getRarityConfig(3);
                return (
                  <View style={[styles.podiumItem, styles.podiumThird, { borderColor: rarity.borderColor }]}>
                    <Text style={styles.podiumRankIcon}>🥉</Text>
                    <View style={[
                      styles.podiumAvatar, 
                      { borderColor: rarity.borderColor, backgroundColor: rarity.bgColor }
                    ]}>
                      <Text style={[styles.podiumAvatarText, { color: rarity.textColor }]}>{getInitials(item.name)}</Text>
                    </View>
                    <Text style={styles.podiumName} numberOfLines={1}>{item.name || 'User'}</Text>
                    {item.streak > 0 && (
                      <Text style={styles.streakText}>🔥 {item.streak}d</Text>
                    )}
                    <Text style={styles.podiumPoints}>
                      {timeline === 'all_time' ? item.totalPoints : timeline === 'weekly' ? item.weeklyPoints : item.monthlyPoints} pts
                    </Text>
                  </View>
                );
              })()}
            </View>
          </View>
        )}

        {/* Full List */}
        <View style={styles.listSection}>
          {processedLeaderboard.map((entry, index) => {
            const isMe = entry.userId === user?.uid || entry.id === user?.uid;
            const isTop3 = index < 3;
            const rarity = getRarityConfig(index + 1);
            const pointsToDisplay = timeline === 'all_time' ? entry.totalPoints : timeline === 'weekly' ? entry.weeklyPoints : entry.monthlyPoints;

            return (
              <View key={entry.id} style={[
                styles.listItem, 
                isMe && styles.listItemMe, 
                { borderColor: isMe ? Colors.primary : rarity.borderColor }
              ]}>
                <Text style={[styles.rankNum, isTop3 && { fontSize: 20 }]}>
                  {isTop3 ? RANK_ICONS[index] : `#${index + 1}`}
                </Text>
                
                {/* Initials Avatar Container with Rarity Border */}
                <View style={[
                  styles.listAvatar, 
                  { borderColor: rarity.borderColor, backgroundColor: rarity.bgColor, shadowColor: rarity.shadowColor }
                ]}>
                  <Text style={[styles.listAvatarText, { color: rarity.textColor }]}>{getInitials(entry.name)}</Text>
                  {index < 15 && (
                    <View style={[styles.rarityDot, { backgroundColor: rarity.borderColor }]} />
                  )}
                </View>

                <View style={styles.listUserInfo}>
                  <View style={styles.listNameRow}>
                    <Text style={styles.listName} numberOfLines={1}>{entry.name || 'User'}</Text>
                    {isMe && <View style={styles.youBadge}><Text style={styles.youBadgeText}>You</Text></View>}
                    {entry.streak > 0 && (
                      <View style={styles.streakBadge}>
                        <Text style={styles.streakBadgeText}>🔥 {entry.streak}</Text>
                      </View>
                    )}
                  </View>
                  <Text style={styles.listFixes}>{entry.completedFixes || 0} repairs completed</Text>
                </View>

                <View style={styles.listPoints}>
                  <Text style={styles.listPointsValue}>{pointsToDisplay || 0}</Text>
                  <Text style={styles.listPointsLabel}>pts</Text>
                </View>
                {(entry.badges || []).length > 0 && (
                  <Text style={styles.listBadgeIcon}>{BADGE_INFO[entry.badges[0]]?.icon || '🏅'}</Text>
                )}
              </View>
            );
          })}
        </View>

        {processedLeaderboard.length === 0 && (
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>🏆</Text>
            <Text style={styles.emptyTitle}>Leaderboard is empty</Text>
            <Text style={styles.emptySub}>Complete repairs to earn points and appear here!</Text>
          </View>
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
  headerTitle: { fontSize: 18, fontWeight: '900', color: Colors.text },
  
  // Segmented Timeline Switcher
  toggleContainer: {
    flexDirection: 'row',
    backgroundColor: Colors.surface,
    borderRadius: Radius.full,
    marginHorizontal: Spacing.xl,
    marginTop: Spacing.md,
    marginBottom: Spacing.sm,
    padding: 3,
    borderWidth: 1,
    borderColor: Colors.border,
    ...Shadows.sm,
  },
  toggleTab: {
    flex: 1,
    paddingVertical: Spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.full,
  },
  toggleTabActive: {
    backgroundColor: Colors.primary,
    ...Shadows.glow,
  },
  toggleTabText: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontWeight: '700',
  },
  toggleTabTextActive: {
    color: '#FFF',
    fontWeight: '900',
  },

  myRankBanner: {
    margin: Spacing.xl, backgroundColor: Colors.primary, borderRadius: Radius.xl,
    padding: Spacing.xl, ...Shadows.glow,
  },
  myRankHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  myRankLabel: { fontSize: 11, fontWeight: '700', color: 'rgba(255,255,255,0.7)', marginBottom: 4 },
  myRank: { fontSize: 44, fontWeight: '900', color: '#fff', margin: 0, padding: 0, lineHeight: 48 },
  myStreakContainer: {
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.25)',
  },
  myStreakEmoji: { fontSize: 20 },
  myStreakValue: { fontSize: 14, fontWeight: '900', color: '#FFF', marginTop: 2 },
  myStreakLabel: { fontSize: 9, fontWeight: '700', color: 'rgba(255, 255, 255, 0.7)' },
  myRankStats: { flexDirection: 'row', gap: Spacing.lg, marginBottom: Spacing.sm },
  myRankStat: { fontSize: 13, fontWeight: '700', color: 'rgba(255,255,255,0.9)' },
  myBadges: { flexDirection: 'row', gap: Spacing.xs },
  myBadgeIcon: { fontSize: 24 },
  podiumSection: { marginHorizontal: Spacing.xl, marginBottom: Spacing.lg },
  sectionTitle: { fontSize: 15, fontWeight: '900', color: Colors.text, marginBottom: Spacing.md },
  
  // Podium styles
  podium: { flexDirection: 'row', alignItems: 'flex-end', gap: Spacing.md, paddingVertical: Spacing.sm },
  podiumItem: {
    flex: 1, alignItems: 'center', backgroundColor: Colors.surface,
    borderRadius: Radius.xl, padding: Spacing.md, borderWidth: 1.5, borderColor: Colors.border, ...Shadows.md,
  },
  podiumFirst: { paddingVertical: Spacing.xl, backgroundColor: '#FFFDF0', ...Shadows.glow },
  podiumSecond: { paddingVertical: Spacing.lg, backgroundColor: '#FAF5FF' },
  podiumThird: { paddingVertical: Spacing.md, backgroundColor: '#EBF8FF' },
  podiumRankIcon: { fontSize: 28, marginBottom: 4 },
  
  podiumAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.sm,
    ...Shadows.sm,
  },
  podiumAvatarFirst: {
    width: 52,
    height: 52,
    borderRadius: 26,
  },
  podiumAvatarText: {
    fontSize: 14,
    fontWeight: '900',
  },
  streakText: {
    fontSize: 10,
    color: '#FF5A1F',
    fontWeight: '800',
    marginBottom: 4,
  },
  podiumName: { fontSize: 12, fontWeight: '800', color: Colors.text, textAlign: 'center' },
  podiumPoints: { fontSize: 11, fontWeight: '700', color: Colors.textMuted, marginTop: 2 },
  
  // List styles
  listSection: { marginHorizontal: Spacing.xl },
  listItem: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.md,
    backgroundColor: Colors.surface, borderRadius: Radius.lg, padding: Spacing.md,
    marginBottom: Spacing.sm, borderWidth: 1, ...Shadows.sm,
  },
  listItemMe: { borderWidth: 1.5 },
  rankNum: { fontSize: 14, fontWeight: '900', color: Colors.text, width: 28, textAlign: 'center' },
  
  listAvatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  listAvatarText: {
    fontSize: 12,
    fontWeight: '900',
  },
  rarityDot: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 10,
    height: 10,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: '#FFF',
  },

  listUserInfo: { flex: 1 },
  listNameRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs },
  listName: { fontSize: 13, fontWeight: '800', color: Colors.text, flexShrink: 1 },
  youBadge: {
    backgroundColor: Colors.primary, borderRadius: Radius.full,
    paddingHorizontal: 6, paddingVertical: 1,
  },
  youBadgeText: { fontSize: 9, fontWeight: '900', color: '#fff' },
  streakBadge: {
    backgroundColor: 'rgba(255, 90, 31, 0.1)',
    borderRadius: Radius.sm,
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderWidth: 0.5,
    borderColor: 'rgba(255, 90, 31, 0.2)',
  },
  streakBadgeText: {
    fontSize: 9,
    color: '#FF5A1F',
    fontWeight: '800',
  },
  listFixes: { fontSize: 10, color: Colors.textMuted, fontWeight: '600', marginTop: 1 },
  listPoints: { alignItems: 'flex-end' },
  listPointsValue: { fontSize: 16, fontWeight: '900', color: Colors.primary },
  listPointsLabel: { fontSize: 9, fontWeight: '700', color: Colors.textMuted },
  listBadgeIcon: { fontSize: 20 },
  emptyState: { alignItems: 'center', paddingTop: 60, paddingHorizontal: Spacing['2xl'] },
  emptyIcon: { fontSize: 64, marginBottom: Spacing.md },
  emptyTitle: { fontSize: 18, fontWeight: '900', color: Colors.text, marginBottom: Spacing.xs },
  emptySub: { fontSize: 13, color: Colors.textMuted, textAlign: 'center' },
});
