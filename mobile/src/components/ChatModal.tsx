import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, Modal, ScrollView, TextInput, TouchableOpacity,
  KeyboardAvoidingView, Platform, ActivityIndicator, Keyboard
} from 'react-native';
import { collection, query, orderBy, onSnapshot, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Colors, Spacing, Radius, Shadows, Typography } from '../theme/tokens';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

interface Message {
  id: string;
  text: string;
  senderId: string;
  senderName: string;
  timestamp: any;
}

interface ChatModalProps {
  visible: boolean;
  onClose: () => void;
  bookingId: string;
  senderId: string;
  senderName: string;
  recipientName: string;
}

export default function ChatModal({ visible, onClose, bookingId, senderId, senderName, recipientName }: ChatModalProps) {
  const { t } = useTranslation();
  const [messageText, setMessageText] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const scrollRef = useRef<ScrollView>(null);
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (!visible || !bookingId) return;

    setLoading(true);
    const q = query(
      collection(db, 'bookings', bookingId, 'messages'),
      orderBy('timestamp', 'asc')
    );

    const unsub = onSnapshot(q, (snapshot) => {
      const msgs: Message[] = [];
      snapshot.forEach((doc) => {
        const data = doc.data();
        msgs.push({
          id: doc.id,
          text: data.text || '',
          senderId: data.senderId || '',
          senderName: data.senderName || '',
          timestamp: data.timestamp,
        });
      });
      setMessages(msgs);
      setLoading(false);
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
    }, (err) => {
      console.error("Chat error", err);
      setLoading(false);
    });

    return () => unsub();
  }, [visible, bookingId]);

  const handleSend = async () => {
    const trimmed = messageText.trim();
    if (!trimmed) return;

    setMessageText('');
    Keyboard.dismiss();
    try {
      await addDoc(collection(db, 'bookings', bookingId, 'messages'), {
        text: trimmed,
        senderId,
        senderName,
        timestamp: serverTimestamp()
      });
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
    } catch (e) {
      console.error("Failed to send message", e);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent={false} onRequestClose={onClose}>
      <View style={[styles.container, { paddingTop: Math.max(insets.top, 20), paddingBottom: Math.max(insets.bottom, 16) }]}>
        
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
            <Text style={styles.closeText}>✕</Text>
          </TouchableOpacity>
          <View style={styles.headerTitleBox}>
            <Text style={styles.headerTitle}>{recipientName}</Text>
            <View style={styles.badge}>
              <View style={styles.badgeDot} />
              <Text style={styles.badgeText}>{t('chat.activeConnection', 'Active Connection')}</Text>
            </View>
          </View>
          <View style={{ width: 36 }} />
        </View>
 
        <KeyboardAvoidingView
          style={styles.keyboardAvoid}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          keyboardVerticalOffset={Platform.OS === 'ios' ? 64 : 0}
        >
          {loading ? (
            <View style={styles.loadingBox}>
              <ActivityIndicator size="small" color={Colors.primary} />
              <Text style={styles.loadingText}>{t('chat.securingChannel', 'Securing chat channel...')}</Text>
            </View>
          ) : (
            <ScrollView
              ref={scrollRef}
              style={styles.chatArea}
              contentContainerStyle={styles.chatScrollContent}
              onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}
            >
              {messages.length === 0 ? (
                <View style={styles.emptyBox}>
                  <Text style={{ fontSize: 32, marginBottom: Spacing.md }}>💬</Text>
                  <Text style={styles.emptyTitle}>{t('chat.safeChat', 'Safe & Private Chat')}</Text>
                  <Text style={styles.emptyText}>
                    {t('chat.safeChatDesc', 'Coordinate arrival, pricing, or service details safely. Messages are fully encrypted.')}
                  </Text>
                </View>
              ) : (
                messages.map((m) => {
                  const isMe = m.senderId === senderId;
                  return (
                    <View key={m.id} style={[styles.msgRow, isMe ? styles.msgRowRight : styles.msgRowLeft]}>
                      {!isMe && (
                        <View style={styles.avatar}>
                          <Text style={styles.avatarText}>{recipientName[0].toUpperCase()}</Text>
                        </View>
                      )}
                      <View style={[styles.bubble, isMe ? styles.bubbleRight : styles.bubbleLeft]}>
                        <Text style={[styles.bubbleText, isMe ? styles.textRight : styles.textLeft]}>{m.text}</Text>
                      </View>
                    </View>
                  );
                })
              )}
            </ScrollView>
          )}
 
          {/* Input */}
          <View style={styles.inputContainer}>
            <TextInput
              style={styles.inputField}
              placeholder={`${t('provider.chatWithClient', 'Message')} ${recipientName}...`}
              placeholderTextColor={Colors.textMuted}
              value={messageText}
              onChangeText={setMessageText}
              multiline
              maxLength={300}
            />
            <TouchableOpacity
              style={[styles.sendBtn, !messageText.trim() && styles.sendBtnDisabled]}
              onPress={handleSend}
              disabled={!messageText.trim()}
            >
              <Text style={styles.sendText}>➤</Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: Spacing.xl, paddingBottom: Spacing.md,
    borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  closeBtn: {
    width: 36, height: 36, borderRadius: 18, backgroundColor: Colors.bg,
    alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: Colors.border,
  },
  closeText: { fontSize: 16, fontWeight: '700', color: Colors.textSecondary },
  headerTitleBox: { alignItems: 'center' },
  headerTitle: { ...Typography.h3, fontWeight: '800' },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  badgeDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: Colors.success },
  badgeText: { fontSize: 10, color: Colors.textMuted, fontWeight: '600' },
  keyboardAvoid: { flex: 1 },
  loadingBox: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: Spacing.sm },
  loadingText: { fontSize: 13, color: Colors.textMuted, fontWeight: '600' },
  chatArea: { flex: 1, paddingHorizontal: Spacing.md },
  chatScrollContent: { paddingTop: Spacing.xl, paddingBottom: Spacing.xl },
  emptyBox: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: Spacing['2xl'], marginTop: 60 },
  emptyTitle: { ...Typography.h2, marginBottom: Spacing.xs },
  emptyText: { ...Typography.bodySm, color: Colors.textSecondary, textAlign: 'center', lineHeight: 18 },
  msgRow: { flexDirection: 'row', marginBottom: Spacing.md, alignItems: 'flex-end' },
  msgRowLeft: { alignSelf: 'flex-start', paddingRight: '15%' },
  msgRowRight: { alignSelf: 'flex-end', paddingLeft: '15%' },
  avatar: {
    width: 28, height: 28, borderRadius: 14, backgroundColor: Colors.primaryMuted,
    alignItems: 'center', justifyContent: 'center', marginRight: Spacing.sm, marginBottom: 2,
  },
  avatarText: { fontSize: 12, fontWeight: '700', color: Colors.primaryDark },
  bubble: { paddingHorizontal: Spacing.lg, paddingVertical: Spacing.md, borderRadius: Radius.xl },
  bubbleLeft: { backgroundColor: Colors.surface, borderBottomLeftRadius: 4, borderWidth: 1, borderColor: Colors.borderLight },
  bubbleRight: { backgroundColor: Colors.primary, borderBottomRightRadius: 4, ...Shadows.glow },
  bubbleText: { fontSize: 15, lineHeight: 21 },
  textLeft: { color: Colors.text },
  textRight: { color: '#FFF' },
  inputContainer: {
    flexDirection: 'row', alignItems: 'flex-end', paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md, borderTopWidth: 1, borderTopColor: Colors.border,
    backgroundColor: Colors.surface, gap: Spacing.md,
  },
  inputField: {
    flex: 1, backgroundColor: Colors.bg, borderRadius: Radius.xl, borderWidth: 1, borderColor: Colors.border,
    paddingHorizontal: Spacing.lg, paddingTop: 10, paddingBottom: 10, fontSize: 15, color: Colors.text,
    minHeight: 40, maxHeight: 100,
  },
  sendBtn: {
    width: 40, height: 40, borderRadius: 20, backgroundColor: Colors.primary,
    alignItems: 'center', justifyContent: 'center', ...Shadows.glow,
  },
  sendBtnDisabled: { backgroundColor: Colors.border, shadowOpacity: 0 },
  sendText: { color: '#FFF', fontSize: 14, transform: [{ rotate: '-45deg' }], marginTop: -2, marginLeft: 2 },
});
