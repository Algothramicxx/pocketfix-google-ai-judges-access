import React, { useState, useRef, useEffect } from 'react';
import {
  View, Text, ScrollView, TextInput, TouchableOpacity, StyleSheet,
  ActivityIndicator, KeyboardAvoidingView, Platform, Animated, Keyboard
} from 'react-native';
import { httpsCallable } from 'firebase/functions';
import { functions } from '../../lib/firebase';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Spacing, Radius, Shadows, Typography } from '../../theme/tokens';

interface Msg {
  id: string;
  text: string;
  isBot: boolean;
  type?: 'text' | 'intent_card' | 'suggestions';
  data?: any;
}

const QUICK_PROMPTS = [
  { icon: '❄️', text: 'AC not cooling' },
  { icon: '🚰', text: 'Tap is leaking' },
  { icon: '⚡', text: 'Short circuit' },
];

export default function AIChatScreen({ navigation, route }: any) {
  const prefill = route?.params?.prefill || '';
  const [message, setMessage] = useState('');
  const [messages, setMessages] = useState<Msg[]>([
    {
      id: 'welcome',
      text: "Hello! I'm FIXIT, your AI orchestrator. Tell me what needs fixing in English or Roman Urdu, and I'll find the perfect provider for you.",
      isBot: true,
    },
  ]);
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<ScrollView>(null);
  const insets = useSafeAreaInsets();
  
  const typingPulse = useRef(new Animated.Value(0.4)).current;

  // Trigger prefill if present
  useEffect(() => {
    if (prefill) {
      setTimeout(() => send(prefill), 500);
    }
  }, [prefill]);

  // Typing animation loop
  useEffect(() => {
    if (loading) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(typingPulse, { toValue: 1, duration: 600, useNativeDriver: true }),
          Animated.timing(typingPulse, { toValue: 0.4, duration: 600, useNativeDriver: true }),
        ])
      ).start();
    } else {
      typingPulse.stopAnimation();
      typingPulse.setValue(0.4);
    }
  }, [loading]);

  const addBot = (text: string, extras?: Partial<Msg>) =>
    setMessages((p) => [...p, { id: `b_${Date.now()}_${Math.random()}`, text, isBot: true, ...extras }]);

  const send = async (textToSend?: string) => {
    const msg = textToSend || message.trim();
    if (!msg) return;
    
    setMessage('');
    Keyboard.dismiss();
    setMessages((p) => [...p, { id: `u_${Date.now()}`, text: msg, isBot: false }]);
    setLoading(true);
    
    // Auto-scroll on send
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);

    try {
      const fn = httpsCallable(functions, 'extractIntent');
      const historyStr = messages.map(m => `${m.isBot ? 'Bot' : 'User'}: ${m.text}`).join('\n');
      const res = (await fn({ message: msg, history: historyStr })) as any;
      const { parsedIntent } = res.data;
      
      setLoading(false);

      if (parsedIntent.isComplete === false) {
        addBot(parsedIntent.replyMessage || "Please provide a bit more info (like location or time) so I can help you better.");
      } else {
        const intentData = parsedIntent.intent || parsedIntent;
        if (intentData.confidenceScore < 0.6 && intentData.service === 'unknown') {
          addBot("I couldn't quite understand exactly what service you need. Could you clarify?", {
            type: 'suggestions',
            data: ['AC Repair', 'Plumbing', 'Electrical Wiring', 'Home Cleaning'],
          });
        } else {
          const svcName = (intentData.service || 'Service').replace(/_/g, ' ');
          const urgencyTxt = intentData.urgency ? ' (High Priority)' : '';
          addBot(`Got it! You need ${svcName}${urgencyTxt}.\n\nI've extracted the details below. If everything looks correct, tap continue and I will match you with the best available providers.`);
          setMessages((p) => [
            ...p,
            { id: `ic_${Date.now()}`, text: '', isBot: true, type: 'intent_card', data: intentData }
          ]);
        }
      }
    } catch (err: any) {
      console.error(err);
      setLoading(false);
      addBot(`Connection Error: ${err.message || 'Unknown error'}`);
    }
    
    // Auto-scroll on receive
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 200);
  };

  const resetChat = () => {
    setMessages([
      {
        id: 'welcome',
        text: "Hello! I'm FIXIT, your AI orchestrator. Tell me what needs fixing in English or Roman Urdu, and I'll find the perfect provider for you.",
        isBot: true,
      },
    ]);
    setLoading(false);
  };

  const confirmIntent = (intent: any) => {
    navigation.navigate('IntentConfirmation', { intent });
    // Reset chat so they can start a new request when they return to Chat
    setTimeout(() => resetChat(), 500);
  };

  const renderMsg = (msg: Msg) => {
    // 1. Intent Card Rendering
    if (msg.type === 'intent_card' && msg.data) {
      const d = msg.data;
      return (
        <View key={msg.id} style={styles.intentCard}>
          <View style={styles.intentCardHeader}>
            <View style={styles.intentIconWrap}>
              <Text style={{ fontSize: 16 }}>🎯</Text>
            </View>
            <View>
              <Text style={styles.intentCardTitle}>Orchestration Intent</Text>
              <Text style={styles.intentCardSubtitle}>Extracted parameters by FIXIT AI</Text>
            </View>
          </View>
          
          <View style={styles.intentCardBody}>
            <View style={styles.intentGrid}>
              <View style={styles.intentCell}>
                <Text style={styles.intentLabel}>SERVICE TYPE</Text>
                <Text style={styles.intentValue}>
                  {String(d.service || 'Unknown').replace(/_/g, ' ').toUpperCase()}
                </Text>
              </View>
              
              <View style={styles.intentCell}>
                <Text style={styles.intentLabel}>PRIORITY</Text>
                <View style={[styles.priorityBadge, d.urgency ? styles.priorityUrgent : styles.priorityNormal]}>
                  <Text style={[styles.priorityText, d.urgency ? { color: Colors.error } : { color: Colors.success }]}>
                    {d.urgency ? 'URGENT ⚡' : 'STANDARD'}
                  </Text>
                </View>
              </View>
            </View>

            <View style={styles.intentDivider} />

            <View style={styles.intentRow}>
              <Text style={styles.intentLabel}>📍 LOCATION DESTINATION</Text>
              <Text style={styles.intentBodyText}>{d.location || 'Detecting target address...'}</Text>
            </View>

            <View style={styles.intentRow}>
              <Text style={styles.intentLabel}>⏱ SCHEDULE REQUEST</Text>
              <Text style={styles.intentBodyText}>{d.time || 'Immediate dispatch'}</Text>
            </View>

            {d.description ? (
              <View style={styles.intentRow}>
                <Text style={styles.intentLabel}>📝 USER DECLARED SYMPTOMS</Text>
                <Text style={styles.intentBodyText}>{d.description}</Text>
              </View>
            ) : null}
          </View>

          <TouchableOpacity style={styles.intentActionBtn} onPress={() => confirmIntent(d)} activeOpacity={0.8}>
            <Text style={styles.intentActionText}>Proceed to Matching Engine →</Text>
          </TouchableOpacity>
        </View>
      );
    }

    // 2. Suggestions Rendering
    if (msg.type === 'suggestions' && msg.data) {
      return (
        <View key={msg.id} style={styles.suggestionBox}>
          {msg.data.map((s: string) => (
            <TouchableOpacity key={s} style={styles.suggestionChip} onPress={() => send(s)} activeOpacity={0.7}>
              <Text style={styles.suggestionText}>{s}</Text>
            </TouchableOpacity>
          ))}
        </View>
      );
    }

    // 3. Standard Text Bubbles
    const isBot = msg.isBot;
    return (
      <View key={msg.id} style={[styles.bubbleWrapper, isBot ? styles.bubbleWrapperBot : styles.bubbleWrapperUser]}>
        {isBot && (
          <View style={styles.avatarBot}>
            <Text style={{ fontSize: 13 }}>🤖</Text>
          </View>
        )}
        <View style={[styles.bubble, isBot ? styles.bubbleBot : styles.bubbleUser]}>
          <Text style={[styles.bubbleText, isBot ? styles.textBot : styles.textUser]}>{msg.text}</Text>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {/* ── HEADER ── */}
      <View style={[styles.header, { paddingTop: Math.max(insets.top, 20) }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn} activeOpacity={0.7}>
          <Text style={styles.backArrow}>←</Text>
        </TouchableOpacity>
        <View style={styles.headerTitleBox}>
          <Text style={styles.headerTitle}>FIXIT AI</Text>
          <View style={styles.onlineBadge}>
            <View style={styles.onlineDot} />
            <Text style={styles.onlineText}>Orchestrator Online</Text>
          </View>
        </View>
        <TouchableOpacity style={styles.menuBtn} onPress={resetChat} activeOpacity={0.7}>
          <Text style={styles.newChatBtnText}>➕ New</Text>
        </TouchableOpacity>
      </View>

      <KeyboardAvoidingView 
        style={styles.keyboardAvoid} 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 88 : 0}
      >
        <ScrollView
          ref={scrollRef}
          style={styles.chatArea}
          contentContainerStyle={styles.chatScrollContent}
          onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Encryption Notice */}
          <View style={styles.secureNotice}>
            <Text style={styles.secureIcon}>🔒</Text>
            <Text style={styles.secureText}>Orchestration Pipeline Encrypted</Text>
          </View>

          {messages.map(renderMsg)}

          {/* Loading Typing Indicator */}
          {loading && (
            <View style={[styles.bubbleWrapper, styles.bubbleWrapperBot]}>
              <View style={styles.avatarBot}><Text style={{ fontSize: 13 }}>🤖</Text></View>
              <View style={[styles.bubble, styles.bubbleBot, { paddingVertical: 14, paddingHorizontal: 16 }]}>
                <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
                  <ActivityIndicator size="small" color={Colors.primary} />
                  <Text style={[styles.bubbleText, styles.textBot, { fontWeight: '600', color: Colors.textSecondary }]}>
                    Orchestrator processing...
                  </Text>
                </View>
              </View>
            </View>
          )}
        </ScrollView>

        {/* Input Section */}
        <View style={styles.inputContainer}>
          {/* Quick Prompts */}
          {messages.length <= 2 && !loading && (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.quickScroll} contentContainerStyle={styles.quickScrollContent}>
              {QUICK_PROMPTS.map((q, idx) => (
                <TouchableOpacity key={idx} style={styles.quickPromptBtn} onPress={() => send(q.text)} activeOpacity={0.8}>
                  <Text style={{ fontSize: 14 }}>{q.icon}</Text>
                  <Text style={styles.quickPromptText}>{q.text}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          )}

          <View style={styles.inputRow}>
            <TextInput
              style={styles.inputField}
              placeholder="Describe what you need in English or Roman Urdu..."
              placeholderTextColor={Colors.textMuted}
              value={message}
              onChangeText={setMessage}
              multiline
              maxLength={250}
            />
            <TouchableOpacity
              style={[styles.sendBtn, !message.trim() && styles.sendBtnDisabled]}
              onPress={() => send()}
              disabled={!message.trim() || loading}
              activeOpacity={0.8}
            >
              <Text style={styles.sendArrow}>➤</Text>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  
  // Header Style
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: Colors.surface, paddingHorizontal: Spacing.xl, paddingBottom: Spacing.md,
    borderBottomWidth: 1, borderBottomColor: Colors.borderLight, zIndex: 10,
    ...Shadows.sm,
  },
  backBtn: { padding: Spacing.xs },
  backArrow: { fontSize: 22, color: Colors.text, fontWeight: '700' },
  headerTitleBox: { alignItems: 'center' },
  headerTitle: { fontSize: 16, fontWeight: '900', color: Colors.text, letterSpacing: -0.3 },
  onlineBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  onlineDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#10B981' },
  onlineText: { fontSize: 11, color: Colors.textMuted, fontWeight: '700' },
  menuBtn: { padding: Spacing.xs },
  newChatBtnText: { fontSize: 11, color: Colors.primary, fontWeight: '800', borderWidth: 1.5, borderColor: Colors.primaryMuted, paddingHorizontal: 10, paddingVertical: 5, borderRadius: Radius.full, overflow: 'hidden', backgroundColor: Colors.primaryBg },
  
  // Layout
  keyboardAvoid: { flex: 1 },
  chatArea: { flex: 1, paddingHorizontal: Spacing.md },
  chatScrollContent: { paddingTop: Spacing.xl, paddingBottom: Spacing.xl },
  
  // Secure Notice
  secureNotice: {
    flexDirection: 'row', alignItems: 'center', alignSelf: 'center', gap: 6,
    backgroundColor: Colors.borderLight, paddingHorizontal: Spacing.lg, paddingVertical: 6,
    borderRadius: Radius.full, marginBottom: Spacing.xl,
  },
  secureIcon: { fontSize: 11 },
  secureText: { fontSize: 9, fontWeight: '800', color: Colors.textMuted, textTransform: 'uppercase', letterSpacing: 0.8 },
  
  // Bubbles
  bubbleWrapper: { flexDirection: 'row', marginBottom: Spacing.lg, alignItems: 'flex-end' },
  bubbleWrapperBot: { alignSelf: 'flex-start', paddingRight: '15%' },
  bubbleWrapperUser: { alignSelf: 'flex-end', paddingLeft: '15%' },
  avatarBot: {
    width: 30, height: 30, borderRadius: 15, backgroundColor: Colors.primaryBg,
    alignItems: 'center', justifyContent: 'center', marginRight: Spacing.sm, marginBottom: 2,
    borderWidth: 1, borderColor: Colors.primaryMuted
  },
  bubble: { paddingHorizontal: Spacing.xl, paddingVertical: Spacing.md, borderRadius: Radius.xl },
  bubbleBot: { backgroundColor: Colors.surface, borderBottomLeftRadius: 4, ...Shadows.sm, borderWidth: 1, borderColor: Colors.borderLight },
  bubbleUser: { backgroundColor: Colors.primary, borderBottomRightRadius: 4, ...Shadows.glow },
  bubbleText: { fontSize: 14, lineHeight: 21, fontWeight: '500' },
  textBot: { color: Colors.text },
  textUser: { color: '#FFF' },
  
  // Intent Card Visual Masterpiece
  intentCard: {
    backgroundColor: Colors.surface, borderRadius: Radius.xl, overflow: 'hidden',
    width: '92%', alignSelf: 'flex-start', marginLeft: 38, marginBottom: Spacing.xl,
    borderWidth: 1.5, borderColor: Colors.primaryMuted, ...Shadows.md,
  },
  intentCardHeader: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.md,
    backgroundColor: Colors.primaryBg, paddingHorizontal: Spacing.lg, paddingVertical: Spacing.md,
    borderBottomWidth: 1, borderBottomColor: Colors.primaryMuted,
  },
  intentIconWrap: {
    width: 32, height: 32, borderRadius: Radius.md, backgroundColor: 'rgba(37, 99, 235, 0.1)',
    alignItems: 'center', justifyContent: 'center'
  },
  intentCardTitle: { fontSize: 14, fontWeight: '900', color: Colors.primaryDark },
  intentCardSubtitle: { fontSize: 11, color: Colors.textSecondary, marginTop: 1, fontWeight: '600' },
  intentCardBody: { padding: Spacing.lg, gap: Spacing.lg },
  intentGrid: { flexDirection: 'row', justifyContent: 'space-between', gap: Spacing.md },
  intentCell: { flex: 1, gap: 4 },
  intentDivider: { height: 1, backgroundColor: Colors.borderLight },
  intentRow: { gap: 4 },
  intentLabel: { fontSize: 10, fontWeight: '800', color: Colors.textMuted, letterSpacing: 0.5 },
  intentValue: { fontSize: 14, fontWeight: '900', color: Colors.text },
  intentBodyText: { fontSize: 13, fontWeight: '700', color: Colors.textSecondary },
  priorityBadge: { alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 4, borderRadius: Radius.sm },
  priorityUrgent: { backgroundColor: Colors.errorBg },
  priorityNormal: { backgroundColor: Colors.successBg },
  priorityText: { fontSize: 10, fontWeight: '800' },
  intentActionBtn: {
    backgroundColor: Colors.primary, paddingVertical: 14, alignItems: 'center',
    margin: Spacing.md, borderRadius: Radius.lg, ...Shadows.sm
  },
  intentActionText: { color: '#FFF', fontWeight: '800', fontSize: 14 },
  
  // Suggestions
  suggestionBox: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm, marginLeft: 38, marginBottom: Spacing.lg },
  suggestionChip: {
    backgroundColor: Colors.surface, borderWidth: 1.5, borderColor: Colors.primaryLight,
    paddingHorizontal: Spacing.lg, paddingVertical: 8, borderRadius: Radius.full, ...Shadows.sm
  },
  suggestionText: { fontSize: 12, fontWeight: '800', color: Colors.primaryDark },
  
  // Input Section Style
  inputContainer: {
    backgroundColor: Colors.surface, borderTopWidth: 1, borderTopColor: Colors.border,
    paddingVertical: Spacing.md,
  },
  quickScroll: { maxHeight: 50, marginBottom: Spacing.sm },
  quickScrollContent: { paddingHorizontal: Spacing.lg, gap: Spacing.sm, alignItems: 'center' },
  quickPromptBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: Colors.bg,
    borderWidth: 1, borderColor: Colors.border, borderRadius: Radius.full,
    paddingHorizontal: Spacing.md, height: 36,
  },
  quickPromptText: { fontSize: 12, fontWeight: '800', color: Colors.textSecondary },
  inputRow: { flexDirection: 'row', alignItems: 'flex-end', paddingHorizontal: Spacing.lg, gap: Spacing.md },
  inputField: {
    flex: 1, backgroundColor: Colors.bg, borderRadius: Radius.xl, borderWidth: 1, borderColor: Colors.border,
    paddingHorizontal: Spacing.lg, paddingTop: 12, paddingBottom: 12, fontSize: 14, color: Colors.text,
    minHeight: 46, maxHeight: 100, fontWeight: '500'
  },
  sendBtn: {
    width: 46, height: 46, borderRadius: 23, backgroundColor: Colors.primary,
    alignItems: 'center', justifyContent: 'center', ...Shadows.glow,
  },
  sendArrow: { color: '#FFF', fontSize: 16, transform: [{ rotate: '-45deg' }], marginTop: -2, marginLeft: 2 },
  sendBtnDisabled: { backgroundColor: Colors.border, shadowOpacity: 0 },
});
