import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TextInput, TouchableOpacity,
  KeyboardAvoidingView, Platform, ActivityIndicator, Keyboard, Alert, Image
} from 'react-native';
import { collection, query, orderBy, onSnapshot, addDoc, serverTimestamp, doc, getDoc } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { Colors, Spacing, Radius, Shadows, Typography } from '../../theme/tokens';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuthStore } from '../../store/authStore';

interface Message {
  id: string;
  bookingId: string;
  senderId: string;
  receiverId: string;
  senderRole: 'customer' | 'provider';
  text: string;
  createdAt: any;
  readBy: string[];
  type: string;
}

export default function ChatScreen({ route, navigation }: any) {
  const { bookingId, otherUserId, otherUserRole } = route.params || {};
  const user = useAuthStore((s) => s.user);
  const role = useAuthStore((s) => s.role);
  const insets = useSafeAreaInsets();
  
  const [messageText, setMessageText] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [booking, setBooking] = useState<any>(null);
  const [otherUser, setOtherUser] = useState<any>(null);

  const scrollRef = useRef<ScrollView>(null);

  // 1. Fetch booking context
  useEffect(() => {
    if (!bookingId) {
      setLoading(false);
      return;
    }

    const unsubBooking = onSnapshot(doc(db, 'bookings', bookingId), (snap) => {
      if (snap.exists()) {
        const data = snap.data();
        setBooking(data);

        // Fetch other participant profile based on role
        const targetId = role === 'customer' ? data.providerId : data.customerId;
        const targetCollection = role === 'customer' ? 'providers' : 'customers';

        if (targetId) {
          getDoc(doc(db, targetCollection, targetId)).then((userSnap) => {
            if (userSnap.exists()) {
              setOtherUser({ id: targetId, ...userSnap.data() });
            } else {
              setOtherUser({
                id: targetId,
                name: role === 'customer' ? data.providerName || 'Specialist' : data.customerName || 'Customer'
              });
            }
          }).catch(err => {
            console.warn("Could not fetch participant profile:", err);
            setOtherUser({
              id: targetId,
              name: role === 'customer' ? data.providerName || 'Specialist' : data.customerName || 'Customer'
            });
          });
        }
      }
    });

    return () => unsubBooking();
  }, [bookingId, role]);

  // 2. Listen to Firestore messages using the specified collection layout
  useEffect(() => {
    if (!bookingId) return;

    const q = query(
      collection(db, 'bookingChats', bookingId, 'messages'),
      orderBy('createdAt', 'asc')
    );

    const unsubMessages = onSnapshot(q, (snapshot) => {
      const msgs: Message[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        msgs.push({
          id: docSnap.id,
          bookingId: data.bookingId || bookingId,
          senderId: data.senderId || '',
          receiverId: data.receiverId || '',
          senderRole: data.senderRole || 'customer',
          text: data.text || '',
          createdAt: data.createdAt,
          readBy: data.readBy || [],
          type: data.type || 'text',
        });
      });
      setMessages(msgs);
      setLoading(false);
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
    }, (err) => {
      console.error("Messages sync error", err);
      setLoading(false);
    });

    return () => unsubMessages();
  }, [bookingId]);

  const handleSend = async () => {
    const trimmed = messageText.trim();
    if (!trimmed || !bookingId || !user?.uid) return;

    setMessageText('');
    Keyboard.dismiss();

    const targetRecipientId = otherUserId || (role === 'customer' ? booking?.providerId : booking?.customerId);

    if (!targetRecipientId) {
      Alert.alert("Error", "Recipient identifier missing. Cannot establish connection.");
      return;
    }

    try {
      // Direct write ONLY to bookingChats/{bookingId}/messages - never changes booking status
      await addDoc(collection(db, 'bookingChats', bookingId, 'messages'), {
        bookingId,
        senderId: user.uid,
        receiverId: targetRecipientId,
        senderRole: role,
        text: trimmed,
        createdAt: serverTimestamp(),
        readBy: [],
        type: 'text'
      });
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
    } catch (e) {
      console.error("Failed to send message", e);
      Alert.alert("Delivery Error", "Could not send message. Please check internet connection.");
    }
  };

  const recipientName = otherUser?.name || booking?.providerName || booking?.customerName || 'Specialist Partner';
  const serviceLabel = (booking?.serviceType || booking?.parsedIntent?.service || 'PocketFix Job').replace(/_/g, ' ');

  return (
    <View style={[styles.bg, { paddingTop: Math.max(insets.top, 20), paddingBottom: Math.max(insets.bottom, 16) }]}>
      
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn} activeOpacity={0.7}>
          <Text style={styles.backText}>←</Text>
        </TouchableOpacity>
        
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle} numberOfLines={1}>{recipientName}</Text>
          <View style={styles.subLabelRow}>
            <View style={styles.onlineDot} />
            <Text style={styles.headerSub}>{serviceLabel} • Booking #{bookingId?.slice(-6).toUpperCase()}</Text>
          </View>
        </View>

        <TouchableOpacity 
          style={styles.detailsHeaderBtn}
          onPress={() => navigation.navigate('BookingDetails', { bookingId })}
          activeOpacity={0.7}
        >
          <Text style={styles.detailsIconText}>📋</Text>
        </TouchableOpacity>
      </View>

      <KeyboardAvoidingView
        style={styles.keyboardAvoid}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 70 : 0}
      >
        {loading ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="small" color={Colors.primary} />
            <Text style={styles.loadingText}>Securing booking channel...</Text>
          </View>
        ) : (
          <ScrollView
            ref={scrollRef}
            style={styles.chatArea}
            contentContainerStyle={styles.chatScrollContent}
            onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}
            showsVerticalScrollIndicator={false}
          >
            {messages.length === 0 ? (
              <View style={styles.emptyBox}>
                <View style={styles.shieldIcon}>
                  <Text style={{ fontSize: 32 }}>🛡️</Text>
                </View>
                <Text style={styles.emptyTitle}>Secure Workspace Chat</Text>
                <Text style={styles.emptyText}>
                  Messages are end-to-end synced on Firestore. Coordinate timelines, logistics, and pricing safely.
                </Text>
                <View style={styles.tipCard}>
                  <Text style={styles.tipText}>
                    💡 Sending messages here will NEVER modify the status of your active booking.
                  </Text>
                </View>
              </View>
            ) : (
              messages.map((m) => {
                const isMe = m.senderId === user?.uid;
                return (
                  <View key={m.id} style={[styles.msgRow, isMe ? styles.msgRowRight : styles.msgRowLeft]}>
                    {!isMe && (
                      <View style={styles.avatar}>
                        <Text style={styles.avatarText}>{recipientName[0].toUpperCase()}</Text>
                      </View>
                    )}
                    <View style={[styles.bubble, isMe ? styles.bubbleRight : styles.bubbleLeft]}>
                      <Text style={[styles.bubbleText, isMe ? styles.textRight : styles.textLeft]}>{m.text}</Text>
                      {m.createdAt && (
                        <Text style={[styles.timestamp, isMe ? styles.tsRight : styles.tsLeft]}>
                          {m.createdAt?.toDate?.()?.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) || ''}
                        </Text>
                      )}
                    </View>
                  </View>
                );
              })
            )}
          </ScrollView>
        )}

        {/* Input area */}
        <View style={styles.inputContainer}>
          <TextInput
            style={styles.inputField}
            placeholder={`Message ${recipientName}...`}
            placeholderTextColor={Colors.textMuted}
            value={messageText}
            onChangeText={setMessageText}
            multiline
            maxLength={500}
          />
          <TouchableOpacity
            style={[styles.sendBtn, !messageText.trim() && styles.sendBtnDisabled]}
            onPress={handleSend}
            disabled={!messageText.trim()}
            activeOpacity={0.8}
          >
            <Text style={styles.sendText}>➤</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  bg: { flex: 1, backgroundColor: Colors.bg },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: Spacing.xl, paddingBottom: Spacing.md,
    borderBottomWidth: 1, borderBottomColor: Colors.borderLight,
    backgroundColor: Colors.surface,
  },
  backBtn: {
    width: 38, height: 38, borderRadius: 19, backgroundColor: Colors.bg,
    alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: Colors.border,
  },
  backText: { fontSize: 20, fontWeight: '700', color: Colors.textSecondary },
  headerCenter: { flex: 1, paddingHorizontal: Spacing.md },
  headerTitle: { ...Typography.h3, fontWeight: '900', color: Colors.text },
  subLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 },
  onlineDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: Colors.success },
  headerSub: { fontSize: 11, color: Colors.textMuted, fontWeight: '600', textTransform: 'capitalize' },
  detailsHeaderBtn: {
    width: 38, height: 38, borderRadius: 19, backgroundColor: Colors.primaryBg,
    alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: Colors.primaryMuted,
  },
  detailsIconText: { fontSize: 16 },
  keyboardAvoid: { flex: 1 },
  loadingBox: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: Spacing.sm },
  loadingText: { fontSize: 13, color: Colors.textMuted, fontWeight: '600' },
  chatArea: { flex: 1, paddingHorizontal: Spacing.lg },
  chatScrollContent: { paddingTop: Spacing.xl, paddingBottom: Spacing.xl },
  emptyBox: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: Spacing.xl, marginTop: 40 },
  shieldIcon: {
    width: 64, height: 64, borderRadius: 32, backgroundColor: Colors.primaryBg,
    alignItems: 'center', justifyContent: 'center', marginBottom: Spacing.lg,
  },
  emptyTitle: { ...Typography.h2, color: Colors.text, marginBottom: Spacing.xs, textAlign: 'center' },
  emptyText: { ...Typography.bodySm, color: Colors.textSecondary, textAlign: 'center', lineHeight: 18 },
  tipCard: {
    backgroundColor: Colors.primaryBg, borderRadius: Radius.md, padding: Spacing.md,
    marginTop: Spacing.xl, borderWidth: 1, borderColor: Colors.primaryMuted,
  },
  tipText: { fontSize: 11, fontWeight: '700', color: Colors.primaryDark, textAlign: 'center' },
  msgRow: { flexDirection: 'row', marginBottom: Spacing.lg, alignItems: 'flex-end', gap: Spacing.xs },
  msgRowLeft: { alignSelf: 'flex-start', paddingRight: '15%' },
  msgRowRight: { alignSelf: 'flex-end', paddingLeft: '15%', flexDirection: 'row-reverse' },
  avatar: {
    width: 28, height: 28, borderRadius: 14, backgroundColor: Colors.primaryMuted,
    alignItems: 'center', justifyContent: 'center',
  },
  avatarText: { fontSize: 11, fontWeight: '900', color: Colors.primaryDark },
  bubble: { paddingHorizontal: Spacing.lg, paddingVertical: Spacing.md, borderRadius: Radius.lg },
  bubbleLeft: { backgroundColor: Colors.surface, borderBottomLeftRadius: 3, borderWidth: 1, borderColor: Colors.borderLight },
  bubbleRight: { backgroundColor: Colors.primary, borderBottomRightRadius: 3, ...Shadows.glow },
  bubbleText: { fontSize: 14, lineHeight: 20, fontWeight: '500' },
  textLeft: { color: Colors.text },
  textRight: { color: '#FFF' },
  timestamp: { fontSize: 9, marginTop: 4, alignSelf: 'flex-end', fontWeight: '500' },
  tsLeft: { color: Colors.textMuted },
  tsRight: { color: 'rgba(255, 255, 255, 0.7)' },
  inputContainer: {
    flexDirection: 'row', alignItems: 'flex-end', paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md, borderTopWidth: 1, borderTopColor: Colors.borderLight,
    backgroundColor: Colors.surface, gap: Spacing.md,
  },
  inputField: {
    flex: 1, backgroundColor: Colors.bg, borderRadius: Radius.lg, borderWidth: 1, borderColor: Colors.border,
    paddingHorizontal: Spacing.lg, paddingTop: 10, paddingBottom: 10, fontSize: 14, color: Colors.text,
    minHeight: 40, maxHeight: 100, fontWeight: '500',
  },
  sendBtn: {
    width: 40, height: 40, borderRadius: 20, backgroundColor: Colors.primary,
    alignItems: 'center', justifyContent: 'center', ...Shadows.glow,
  },
  sendBtnDisabled: { backgroundColor: Colors.border, shadowOpacity: 0 },
  sendText: { color: '#FFF', fontSize: 14, transform: [{ rotate: '-45deg' }], marginTop: -2, marginLeft: 2 },
});
