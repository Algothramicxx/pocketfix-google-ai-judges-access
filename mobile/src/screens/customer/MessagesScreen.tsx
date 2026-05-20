import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { collection, query, where, onSnapshot, orderBy, limit } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { useAuthStore } from '../../store/authStore';
import { useDrawer } from '../../context/DrawerContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Spacing, Radius, Shadows, Typography } from '../../theme/tokens';
import StatusChip from '../../components/StatusChip';
import { EmptyState } from '../../components/EmptyState';

// Sub-component to dynamically listen to the last message of a thread
function ConversationItem({ booking, onPress }: { booking: any; onPress: () => void }) {
  const [lastMessage, setLastMessage] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(
      collection(db, 'bookingChats', booking.id, 'messages'),
      orderBy('createdAt', 'desc'),
      limit(1)
    );

    const unsub = onSnapshot(q, (snap) => {
      if (!snap.empty) {
        setLastMessage(snap.docs[0].data());
      } else {
        setLastMessage(null);
      }
      setLoading(false);
    }, (err) => {
      console.warn("Error listening to last message", err);
      setLoading(false);
    });

    return () => unsub();
  }, [booking.id]);

  const providerName = booking.providerName || 'Specialist Partner';
  const serviceType = (booking.serviceType || booking.parsedIntent?.service || 'Specialist Service').replace(/_/g, ' ');

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.85}>
      <View style={styles.cardRow}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{providerName[0].toUpperCase()}</Text>
        </View>
        
        <View style={{ flex: 1 }}>
          <View style={styles.rowBetween}>
            <Text style={styles.providerName} numberOfLines={1}>{providerName}</Text>
            {lastMessage?.createdAt && (
              <Text style={styles.timestamp}>
                {lastMessage.createdAt?.toDate?.()?.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) || ''}
              </Text>
            )}
          </View>

          <Text style={styles.serviceText} numberOfLines={1}>{serviceType}</Text>

          {loading ? (
            <ActivityIndicator size="small" color={Colors.primary} style={{ alignSelf: 'flex-start', marginTop: 4 }} />
          ) : (
            <Text style={[styles.lastMsgText, !lastMessage && styles.emptyMsgText]} numberOfLines={1}>
              {lastMessage ? lastMessage.text : "No messages yet. Send a message to start coordinating."}
            </Text>
          )}
        </View>
      </View>

      <View style={styles.cardFooter}>
        <View style={styles.metaRow}>
          <Text style={styles.metaText}>ID: #{booking.id.slice(-6).toUpperCase()}</Text>
          <View style={styles.dotSeparator} />
          <StatusChip status={booking.status} size="sm" />
        </View>
        <Text style={styles.chatActionLabel}>Open Workspace Chat →</Text>
      </View>
    </TouchableOpacity>
  );
}

export default function MessagesScreen({ navigation }: any) {
  const { openDrawer } = useDrawer();
  const insets = useSafeAreaInsets();
  const user = useAuthStore((s) => s.user);

  const [bookings, setBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Listen to customer bookings which represent the conversations
  useEffect(() => {
    if (!user?.uid) return;

    const q = query(
      collection(db, 'bookings'),
      where('customerId', '==', user.uid),
      orderBy('createdAt', 'desc'),
      limit(25)
    );

    const unsub = onSnapshot(q, (snap) => {
      const activeBookings = snap.docs.map((docSnap) => ({
        id: docSnap.id,
        ...docSnap.data()
      }));
      setBookings(activeBookings);
      setLoading(false);
    }, (err) => {
      console.error("Failed to load message list:", err);
      setLoading(false);
    });

    return () => unsub();
  }, [user]);

  return (
    <View style={[styles.bg, { paddingTop: insets.top }]}>
      
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.hamburgerBtn} onPress={openDrawer} activeOpacity={0.7}>
          <Text style={styles.hamburgerText}>☰</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Messages</Text>
        <View style={{ width: 36 }} />
      </View>

      {loading ? (
        <View style={styles.centerLoading}>
          <ActivityIndicator size="small" color={Colors.primary} />
          <Text style={styles.loadingText}>Syncing message boards...</Text>
        </View>
      ) : bookings.length === 0 ? (
        <EmptyState
          icon="💬"
          title="No conversations yet"
          subtitle="Your chats will appear here after a booking is created."
          action={{
            label: "Request AI Service",
            onPress: () => navigation.navigate('ExploreTab')
          }}
        />
      ) : (
        <ScrollView style={styles.scroll} contentContainerStyle={{ paddingBottom: 110 }} showsVerticalScrollIndicator={false}>
          <Text style={styles.sectionHeader}>Active Bookings & Connections</Text>
          {bookings.map((booking) => (
            <ConversationItem
              key={booking.id}
              booking={booking}
              onPress={() => navigation.navigate('ChatScreen', {
                bookingId: booking.id,
                otherUserId: booking.providerId,
                otherUserRole: 'provider'
              })}
            />
          ))}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  bg: { flex: 1, backgroundColor: Colors.bg },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: Spacing.xl, paddingVertical: Spacing.md,
    borderBottomWidth: 1, borderBottomColor: Colors.borderLight,
    backgroundColor: Colors.surface,
  },
  hamburgerBtn: {
    width: 36, height: 36, borderRadius: Radius.md, alignItems: 'center', justifyContent: 'center',
    backgroundColor: Colors.borderLight,
  },
  hamburgerText: { fontSize: 20, color: Colors.textSecondary, fontWeight: '700' },
  headerTitle: { ...Typography.h3, fontWeight: '900', color: Colors.text },
  centerLoading: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: Spacing.sm },
  loadingText: { fontSize: 13, color: Colors.textMuted, fontWeight: '600' },
  scroll: { flex: 1, paddingHorizontal: Spacing.xl, paddingTop: Spacing.md },
  sectionHeader: { fontSize: 11, fontWeight: '900', color: Colors.textMuted, marginBottom: Spacing.md, textTransform: 'uppercase', letterSpacing: 0.5 },
  // Card styles
  card: {
    backgroundColor: Colors.surface, borderRadius: Radius.lg, borderWidth: 1,
    borderColor: Colors.border, padding: Spacing.lg, marginBottom: Spacing.md, ...Shadows.sm,
  },
  cardRow: { flexDirection: 'row', gap: Spacing.md, alignItems: 'center' },
  avatar: {
    width: 46, height: 46, borderRadius: 23, backgroundColor: Colors.primaryMuted,
    alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: Colors.primary,
  },
  avatarText: { fontSize: 16, fontWeight: '900', color: Colors.primaryDark },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  providerName: { fontSize: 15, fontWeight: '800', color: Colors.text },
  timestamp: { fontSize: 10, color: Colors.textMuted, fontWeight: '500' },
  serviceText: { fontSize: 12, color: Colors.textMuted, fontWeight: '600', textTransform: 'capitalize', marginTop: 1 },
  lastMsgText: { fontSize: 13, color: Colors.textSecondary, marginTop: Spacing.xs, fontWeight: '500' },
  emptyMsgText: { color: Colors.textMuted, fontStyle: 'italic' },
  cardFooter: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    borderTopWidth: 1, borderTopColor: Colors.borderLight, marginTop: Spacing.md, paddingTop: Spacing.md,
  },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  metaText: { fontSize: 10, fontWeight: '700', color: Colors.textMuted },
  dotSeparator: { width: 4, height: 4, borderRadius: 2, backgroundColor: Colors.border },
  chatActionLabel: { fontSize: 11, fontWeight: '800', color: Colors.primary },
});
