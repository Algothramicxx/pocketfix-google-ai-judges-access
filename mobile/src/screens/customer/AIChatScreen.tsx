import React, { useState, useRef, useEffect } from 'react';
import {
  View, Text, ScrollView, TextInput, TouchableOpacity, StyleSheet,
  ActivityIndicator, KeyboardAvoidingView, Platform, Animated, Keyboard, Alert
} from 'react-native';
import { httpsCallable } from 'firebase/functions';
import { functions, db } from '../../lib/firebase';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Spacing, Radius, Shadows, Typography } from '../../theme/tokens';
import { useAuthStore } from '../../store/authStore';
import {
  collection, query, where, onSnapshot, orderBy, limit, addDoc,
  serverTimestamp, doc, updateDoc, getDocs, getDoc, deleteDoc
} from 'firebase/firestore';
import { useTranslation } from 'react-i18next';
import { useDrawer } from '../../context/DrawerContext';
import { TAB_BAR_HEIGHT } from '../../components/CustomTabBar';

interface Msg {
  id: string;
  text: string;
  isBot: boolean;
  type?: 'text' | 'intent_card' | 'suggestions' | 'system';
  data?: any;
}

const QUICK_PROMPTS = [
  { icon: '❄️', text: 'chat.quickPrompts.acNotCooling', defaultText: 'AC not cooling' },
  { icon: '🚰', text: 'chat.quickPrompts.tapLeaking', defaultText: 'Tap is leaking' },
  { icon: '⚡', text: 'chat.quickPrompts.shortCircuit', defaultText: 'Short circuit' },
];

export default function AIChatScreen({ navigation, route }: any) {
  const { t, i18n } = useTranslation();
  const { openDrawer } = useDrawer();
  const isUrdu = i18n.language === 'ur';
  const textAlignment = isUrdu ? 'right' : 'left';

  const prefill = route?.params?.prefill || '';
  const [message, setMessage] = useState('');
  const [messages, setMessages] = useState<Msg[]>([]);
  const [loading, setLoading] = useState(false);
  const [activeBooking, setActiveBooking] = useState<any>(null);
  const [pastBookings, setPastBookings] = useState<any[]>([]);
  
  const scrollRef = useRef<ScrollView>(null);
  const insets = useSafeAreaInsets();
  const typingPulse = useRef(new Animated.Value(0.4)).current;

  const { user } = useAuthStore();
  const userId = user?.uid;

  // 1. Listen to real-time conversation history in Firestore
  useEffect(() => {
    if (!userId) return;

    const messagesRef = collection(db, 'aiConversations', userId, 'messages');
    const q = query(messagesRef, orderBy('createdAt', 'asc'));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      if (snapshot.empty) {
        // Automatically seed the welcome message on a fresh chat
        const welcomeText = t('chat.welcomeText', "Hello! I'm FIXIT, your AI orchestrator. Tell me what needs fixing in English, Urdu or Roman Urdu, and I'll find the perfect provider for you.");

        addDoc(messagesRef, {
          sender: 'assistant',
          text: welcomeText,
          createdAt: serverTimestamp(),
          metadata: { type: 'text' }
        }).catch(err => console.error("Error seeding welcome message:", err));
        return;
      }

      const loadedMessages: Msg[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          text: d.text || '',
          isBot: d.sender === 'assistant' || d.sender === 'system',
          type: d.metadata?.type || (d.sender === 'system' ? 'system' : 'text'),
          data: {
            ...(d.intent ? { intent: d.intent } : {}),
            ...(d.metadata?.data ? { data: d.metadata.data } : {}),
            actions: d.metadata?.actions || (d.metadata?.action ? [d.metadata.action] : [])
          },
        };
      });

      setMessages(loadedMessages);
    });

    return () => unsubscribe();
  }, [userId, i18n.language]);

  // 2. Listen to real-time booking history to inject operational context and show past history
  useEffect(() => {
    if (!userId) return;

    const bookingsRef = collection(db, 'bookings');
    const q = query(
      bookingsRef,
      where('customerId', '==', userId),
      orderBy('createdAt', 'desc'),
      limit(15)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const allBookings = snapshot.docs.map(docSnap => {
        const data = docSnap.data();
        data.id = docSnap.id;
        return data;
      });

      // Active statuses
      const activeStatuses = ['requested', 'dispatched', 'accepted', 'confirmed', 'en_route', 'in_progress', 'reassigning'];

      // Find the first booking in the list that is active
      const active = allBookings.find(b => activeStatuses.includes(b.status));
      setActiveBooking(active || null);

      // Past bookings are bookings that are not active
      const past = allBookings.filter(b => !activeStatuses.includes(b.status));
      setPastBookings(past);
    });

    return () => unsubscribe();
  }, [userId]);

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

  const send = async (textToSend?: string) => {
    const msg = textToSend || message.trim();
    if (!msg) return;
    
    setMessage('');
    Keyboard.dismiss();
    setLoading(true);
    
    // Auto-scroll on send
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);

    try {
      // 1. Write the user message directly to Firestore (reactive snapshot will update UI)
      if (userId) {
        const messagesRef = collection(db, 'aiConversations', userId, 'messages');
        await addDoc(messagesRef, {
          sender: 'user',
          text: msg,
          createdAt: serverTimestamp(),
          metadata: { type: 'text' }
        });

        // 2. Invoke Cloud Function with history context & userId for live Firestore telemetry extraction
        const fn = httpsCallable(functions, 'extractIntent');
        const historyStr = messages.map(m => `${m.isBot ? 'Bot' : 'User'}: ${m.text}`).join('\n');
        const res = (await fn({ message: msg, history: historyStr, userId, preferredLanguage: i18n.language })) as any;
        const { parsedIntent } = res.data;
        
        setLoading(false);

        // 3. Write bot responses back to Firestore
        if (!parsedIntent || !parsedIntent.type) {
          console.warn('[FIXIT] parsedIntent is null/undefined, falling back to generic error message');
          await addDoc(messagesRef, {
            sender: 'assistant',
            text: t('chat.provideMoreInfo', "I'm sorry, I couldn't process that. Could you rephrase?"),
            createdAt: serverTimestamp(),
            metadata: { type: 'text', actions: [] }
          });
          return;
        }
        const isFollowUpOrSupport = ['booking_follow_up', 'post_cancelled_booking_options', 'post_completed_booking_support', 'dispute_intent', 'general_chat', 'booking_answer'].includes(parsedIntent.type);

        if (isFollowUpOrSupport) {
          await addDoc(messagesRef, {
            sender: 'assistant',
            text: parsedIntent.message || parsedIntent.replyMessage || t('chat.checkedBookingStatus', "I've checked your booking status."),
            createdAt: serverTimestamp(),
            metadata: { 
              type: 'text',
              actions: parsedIntent.actions || (parsedIntent.action ? [parsedIntent.action] : [])
            }
          });
        } else if (parsedIntent.type === 'new_service_request_missing_info') {
          await addDoc(messagesRef, {
            sender: 'assistant',
            text: parsedIntent.replyMessage || t('chat.provideMoreInfo', "Please provide a bit more info so I can help you better."),
            createdAt: serverTimestamp(),
            metadata: { 
              type: 'text',
              actions: parsedIntent.actions || (parsedIntent.action ? [parsedIntent.action] : [])
            }
          });
        } else if (parsedIntent.type === 'new_service_request_ready' || parsedIntent.type === 'new_service_request') {
          const intentData = parsedIntent.intent || parsedIntent;
          if (intentData.confidenceScore < 0.6 && intentData.service === 'unknown') {
            await addDoc(messagesRef, {
              sender: 'assistant',
              text: t('chat.couldNotUnderstand', "I couldn't quite understand exactly what service you need. Could you clarify?"),
              createdAt: serverTimestamp(),
              metadata: {
                type: 'suggestions',
                data: ['AC Repair', 'Plumbing', 'Electrical Wiring', 'Home Cleaning']
              }
            });
          } else {
            const svcName = (intentData.service || 'Service').replace(/_/g, ' ');
            const urgencyTxt = intentData.urgency ? ' (High Priority)' : '';
            
            // Add conversation intro message
            await addDoc(messagesRef, {
              sender: 'assistant',
              text: parsedIntent.replyMessage || `Got it! You need ${svcName}${urgencyTxt}.\n\nI've extracted the details below. If everything looks correct, tap continue and I will match you with the best available providers.`,
              createdAt: serverTimestamp(),
              metadata: { type: 'text' }
            });

            // Add the intent card block
            await addDoc(messagesRef, {
              sender: 'assistant',
              text: '',
              createdAt: serverTimestamp(),
              intent: intentData,
              metadata: { 
                type: 'intent_card',
                actions: parsedIntent.actions || (parsedIntent.action ? [parsedIntent.action] : [])
              }
            });
          }
        }

        // Note: actions are rendered as passive chips in renderMsg(). 
        // They execute ONLY when the user explicitly taps them.
      }
    } catch (err: any) {
      console.error(err);
      setLoading(false);
      if (userId) {
        const messagesRef = collection(db, 'aiConversations', userId, 'messages');
        await addDoc(messagesRef, {
          sender: 'assistant',
          text: `Connection Error: ${err.message || 'Unknown error'}`,
          createdAt: serverTimestamp(),
          metadata: { type: 'text' }
        });
      }
    }
    
    // Auto-scroll on receive
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 200);
  };

  const resetChat = async () => {
    if (!userId) return;
    Alert.alert(
      t('chat.resetConfirmTitle'),
      t('chat.resetConfirmMsg'),
      [
        { text: t('common.cancel'), style: "cancel" },
        {
          text: t('chat.resetChat'),
          style: "destructive",
          onPress: async () => {
            try {
              setLoading(true);
              const messagesRef = collection(db, 'aiConversations', userId, 'messages');
              const snap = await getDocs(messagesRef);
              const deletePromises = snap.docs.map(docSnap => deleteDoc(docSnap.ref));
              await Promise.all(deletePromises);
              setLoading(false);
            } catch (err) {
              console.error("Failed to reset chat:", err);
              setLoading(false);
            }
          }
        }
      ]
    );
  };

  const confirmIntent = (intent: any) => {
    navigation.navigate('IntentConfirmation', { intent });
  };

  const executeClientAction = async (action: any) => {
    if (!action || !action.type || action.type === 'none') return;
    const { type, bookingId, screen } = action;

    if (type === 'cancel_booking' && bookingId) {
      try {
        setLoading(true);
        await updateDoc(doc(db, 'bookings', bookingId), { status: 'cancelled' });
        setLoading(false);
        Alert.alert(t('booking.cancelConfirmTitle'), t('booking.cancelledSuccess'));

        if (userId) {
          const messagesRef = collection(db, 'aiConversations', userId, 'messages');
          await addDoc(messagesRef, {
            sender: 'system',
            text: t('chat.systemCancelledMessage', '⚠️ [System Update] Booking #{{id}} has been successfully cancelled.', { id: bookingId.slice(-6).toUpperCase() }),
            createdAt: serverTimestamp(),
            metadata: { type: 'text' }
          });
        }
      } catch (err: any) {
        setLoading(false);
        console.error(err);
        Alert.alert(t('common.error'), t('booking.cancelError') + ": " + err.message);
      }
    } else if (type === 'navigate' && screen) {
      if (screen === 'Tracking') {
        navigation.navigate('Tracking', { bookingId });
      } else if (screen === 'BookingDetails') {
        navigation.navigate('BookingDetails', { bookingId });
      } else if (screen === 'Dispute') {
        navigation.navigate('Dispute', { bookingId });
      } else if (screen === 'ChatScreen' || screen === 'BookingChat') {
        try {
          const bSnap = await getDoc(doc(db, 'bookings', bookingId));
          if (bSnap.exists()) {
            const bData = bSnap.data();
            if (bData.providerId) {
              navigation.navigate('ChatScreen', {
                bookingId,
                otherUserId: bData.providerId,
                otherUserRole: 'provider'
              });
            } else {
              Alert.alert(t('chat.noProviderAssignedTitle'), t('booking.noProviderAssigned'));
            }
          }
        } catch (err) {
          console.error(err);
        }
      }
    } else if (type === 'track_provider') {
      navigation.navigate('Tracking', { bookingId });
    } else if (type === 'chat_provider') {
      try {
        const bSnap = await getDoc(doc(db, 'bookings', bookingId));
        if (bSnap.exists()) {
          const bData = bSnap.data();
          if (bData.providerId) {
            navigation.navigate('ChatScreen', {
              bookingId,
              otherUserId: bData.providerId,
              otherUserRole: 'provider'
            });
          } else {
            Alert.alert(t('chat.noProviderAssignedTitle'), t('booking.noProviderAssigned'));
          }
        }
      } catch (err) {
        console.error(err);
      }
    } else if (type === 'open_dispute') {
      navigation.navigate('Dispute', { bookingId });
    } else if (type === 'view_invoice') {
      navigation.navigate('BookingDetails', { bookingId });
    } else if (type === 'send_message') {
      send(action.text);
    } else if (type === 'structured_action') {
      // Fix 4 (frontend): pass structured payload directly to extractIntent
      // This avoids Gemini misreading chip label text as conversational input
      await handleStructuredAction(action);
    }
  };

  const handleStructuredAction = async (action: any) => {
    if (!userId) return;
    setLoading(true);
    try {
      const messagesRef = collection(db, 'aiConversations', userId, 'messages');
      // Log the action tap as a user message for UI continuity
      const actionLabel = action.label || action.actionType;
      await addDoc(messagesRef, {
        sender: 'user',
        text: actionLabel,
        createdAt: serverTimestamp(),
        metadata: { type: 'text', isChipTap: true }
      });

      const fn = httpsCallable(functions, 'extractIntent');
      const historyStr = messages.map(m => `${m.isBot ? 'Bot' : 'User'}: ${m.text}`).join('\n');
      const res = (await fn({
        message: actionLabel.toLowerCase(),
        history: historyStr,
        userId,
        preferredLanguage: i18n.language,
        structuredAction: {
          actionType: action.actionType,
          bookingId: action.bookingId || null,
          value: action.value || null
        }
      })) as any;

      const { parsedIntent } = res.data;
      setLoading(false);

      if (!parsedIntent || !parsedIntent.type) return;

      await addDoc(messagesRef, {
        sender: 'assistant',
        text: parsedIntent.replyMessage || parsedIntent.message || 'Got it!',
        createdAt: serverTimestamp(),
        metadata: {
          type: parsedIntent.type === 'new_service_request_ready' ? 'intent_card' : 'text',
          actions: parsedIntent.actions || [],
          ...(parsedIntent.type === 'new_service_request_ready' ? { data: parsedIntent.intent } : {})
        },
        ...(parsedIntent.type === 'new_service_request_ready' ? { intent: parsedIntent.intent } : {})
      });
    } catch (err: any) {
      setLoading(false);
      console.error('handleStructuredAction error:', err);
    }
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 200);
  };

  const confirmCancelBooking = () => {
    if (!activeBooking) return;
    Alert.alert(
      t('booking.cancelConfirmTitle'),
      t('booking.cancelConfirmMsg'),
      [
        { text: t('common.no'), style: "cancel" },
        { 
          text: t('common.yes'), 
          style: "destructive",
          onPress: () => executeClientAction({ type: 'cancel_booking', bookingId: activeBooking.id })
        }
      ]
    );
  };

  const renderMsg = (msg: Msg) => {
    // 1. System events & cancel warnings
    if (msg.type === 'system' || msg.text.startsWith('⚠️')) {
      return (
        <View key={msg.id} style={[styles.systemEventCard, isUrdu && { flexDirection: 'row-reverse' }]}>
          <Text style={styles.systemEventIcon}>⚙️</Text>
          <Text style={[styles.systemEventText, isUrdu && { textAlign: 'right' }]}>{msg.text}</Text>
        </View>
      );
    }

    // 2. Intent Card Rendering
    if (msg.type === 'intent_card' && msg.data?.intent) {
      const d = msg.data.intent;
      return (
        <View key={msg.id} style={styles.intentCard}>
          <View style={[styles.intentCardHeader, isUrdu && { flexDirection: 'row-reverse' }]}>
            <View style={styles.intentIconWrap}>
              <Text style={{ fontSize: 16 }}>🎯</Text>
            </View>
            <View style={isUrdu && { alignItems: 'flex-end' }}>
              <Text style={[styles.intentCardTitle, isUrdu && { textAlign: 'right' }]}>{t('chat.orchestrationIntent')}</Text>
              <Text style={[styles.intentCardSubtitle, isUrdu && { textAlign: 'right' }]}>{t('chat.extractedParameters')}</Text>
            </View>
          </View>
          
          <View style={styles.intentCardBody}>
            <View style={[styles.intentGrid, isUrdu && { flexDirection: 'row-reverse' }]}>
              <View style={[styles.intentCell, isUrdu && { alignItems: 'flex-end' }]}>
                <Text style={styles.intentLabel}>{t('chat.serviceType')}</Text>
                <Text style={styles.intentValue}>
                  {String(t('home.serviceList.' + String(d.service).toLowerCase().replace(' ', '_'), d.service)).toUpperCase()}
                </Text>
              </View>
              
              <View style={[styles.intentCell, isUrdu && { alignItems: 'flex-end' }]}>
                <Text style={styles.intentLabel}>{t('chat.priority')}</Text>
                <View style={[styles.priorityBadge, d.urgency ? styles.priorityUrgent : styles.priorityNormal]}>
                  <Text style={[styles.priorityText, d.urgency ? { color: Colors.error } : { color: Colors.success }]}>
                    {d.urgency ? t('chat.urgent') : t('chat.standard')}
                  </Text>
                </View>
              </View>
            </View>

            <View style={styles.intentDivider} />

            <View style={[styles.intentRow, isUrdu && { alignItems: 'flex-end' }]}>
              <Text style={styles.intentLabel}>{t('chat.location')}</Text>
              <Text style={[styles.intentBodyText, isUrdu && { textAlign: 'right' }]}>
                {typeof d.location === 'object' && d.location
                  ? (d.location.label || d.location.address || JSON.stringify(d.location))
                  : (d.location || t('chat.detectingAddress'))}
              </Text>
            </View>

            <View style={[styles.intentRow, isUrdu && { alignItems: 'flex-end' }]}>
              <Text style={styles.intentLabel}>{t('chat.schedule')}</Text>
              <Text style={[styles.intentBodyText, isUrdu && { textAlign: 'right' }]}>{d.time || t('chat.immediateDispatch')}</Text>
            </View>

            {d.description ? (
              <View style={[styles.intentRow, isUrdu && { alignItems: 'flex-end' }]}>
                <Text style={styles.intentLabel}>{t('chat.symptoms')}</Text>
                <Text style={[styles.intentBodyText, isUrdu && { textAlign: 'right' }]}>{d.description}</Text>
              </View>
            ) : null}
          </View>

          <TouchableOpacity style={styles.intentActionBtn} onPress={() => confirmIntent(d)} activeOpacity={0.8}>
            <Text style={styles.intentActionText}>{t('chat.proceedMatching')}</Text>
          </TouchableOpacity>
        </View>
      );
    }

    // 3. Suggestions Rendering
    if (msg.type === 'suggestions' && msg.data?.data) {
      return (
        <View key={msg.id} style={[styles.suggestionBox, isUrdu && { flexDirection: 'row-reverse', marginRight: 38, marginLeft: 0 }]}>
          {msg.data.data.map((s: string) => (
            <TouchableOpacity key={s} style={styles.suggestionChip} onPress={() => send(s)} activeOpacity={0.7}>
              <Text style={styles.suggestionText}>{s}</Text>
            </TouchableOpacity>
          ))}
        </View>
      );
    }

    // 4. Standard Text Bubbles + Contextual Inline Actions
    const isBot = msg.isBot;
    const actionsList = msg.data?.actions || (msg.data?.action ? [msg.data.action] : []);
    const hasActions = isBot && actionsList && actionsList.length > 0;

    return (
      <View key={msg.id} style={[styles.bubbleWrapper, isBot ? styles.bubbleWrapperBot : styles.bubbleWrapperUser, isUrdu && { flexDirection: 'row-reverse' }]}>
        {isBot && (
          <View style={styles.avatarBot}>
            <Text style={{ fontSize: 13 }}>🤖</Text>
          </View>
        )}
        <View style={[styles.bubble, isBot ? styles.bubbleBot : styles.bubbleUser]}>
          {msg.text ? <Text style={[styles.bubbleText, isBot ? styles.textBot : styles.textUser, isUrdu && { textAlign: 'right' }]}>{msg.text}</Text> : null}
          
          {hasActions && (
            <View style={[styles.bubbleActionsWrapper, isUrdu && { alignItems: 'flex-end' }]}>
              {actionsList.map((act: any, idx: number) => {
                if (!act || !act.type || act.type === 'none') return null;
                return (
                  <TouchableOpacity 
                    key={idx}
                    style={styles.bubbleActionBtn} 
                    onPress={() => executeClientAction(act)}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.bubbleActionText}>
                      {act.label || (
                        act.type === 'track_provider' ? '📍 ' + t('chat.trackProviderChip') :
                        act.type === 'chat_provider' ? '💬 ' + t('chat.chatProviderChip') :
                        act.type === 'cancel_booking' ? '⚡ ' + t('chat.cancelBookingChip') :
                        act.type === 'open_dispute' ? '⚠️ ' + t('chat.openDisputeChip') :
                        act.type === 'view_invoice' ? '🧾 ' + t('chat.viewInvoiceChip') :
                        act.type === 'reschedule_booking' ? '📅 ' + t('chat.rescheduleChip') :
                        '➡️ ' + t('common.proceed')
                      )}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {/* ── HEADER ── */}
      <View style={[styles.header, { paddingTop: Math.max(insets.top, 20) }, isUrdu && { flexDirection: 'row-reverse' }]}>
        {navigation.canGoBack() ? (
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn} activeOpacity={0.7}>
            <Text style={styles.backArrow}>{isUrdu ? '→' : '←'}</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity onPress={openDrawer} style={styles.backBtn} activeOpacity={0.7}>
            <Text style={{ fontSize: 20, color: Colors.textSecondary, fontWeight: '700' }}>☰</Text>
          </TouchableOpacity>
        )}
        <View style={styles.headerTitleBox}>
          <Text style={styles.headerTitle}>{t('chat.title')}</Text>
          <View style={[styles.onlineBadge, isUrdu && { flexDirection: 'row-reverse' }]}>
            <View style={styles.onlineDot} />
            <Text style={styles.onlineText}>{t('chat.orchestratorOnline')}</Text>
          </View>
        </View>
        <TouchableOpacity style={styles.menuBtn} onPress={resetChat} activeOpacity={0.7}>
          <Text style={styles.newChatBtnText}>➕ {t('chat.resetChat')}</Text>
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
          <View style={[styles.secureNotice, isUrdu && { flexDirection: 'row-reverse' }]}>
            <Text style={styles.secureIcon}>🔒</Text>
            <Text style={styles.secureText}>{t('chat.encryptionNotice')}</Text>
          </View>

          {messages.map(renderMsg)}

          {/* Loading Typing Indicator */}
          {loading && (
            <View style={[styles.bubbleWrapper, styles.bubbleWrapperBot, isUrdu && { flexDirection: 'row-reverse' }]}>
              <View style={styles.avatarBot}><Text style={{ fontSize: 13 }}>🤖</Text></View>
              <View style={[styles.bubble, styles.bubbleBot, { paddingVertical: 14, paddingHorizontal: 16 }]}>
                <View style={[styles.loadingWrapper, { flexDirection: 'row', gap: 8, alignItems: 'center' }, isUrdu && { flexDirection: 'row-reverse' }]}>
                  <ActivityIndicator size="small" color={Colors.primary} />
                  <Text style={[styles.bubbleText, styles.textBot, { fontWeight: '600', color: Colors.textSecondary }]}>
                    {t('chat.orchestratorProcessing')}
                  </Text>
                </View>
              </View>
            </View>
          )}
        </ScrollView>

        {/* Input Section */}
        <View style={[styles.inputContainer, { paddingBottom: Math.max(insets.bottom, 12) }]}>
          {/* Real-time Dynamic Operations Action Center */}
          {activeBooking && (
            <View style={styles.bookingContextContainer}>
              <View style={[styles.bookingContextInfo, isUrdu && { flexDirection: 'row-reverse' }]}>
                <Text style={styles.bookingContextTitle}>
                  {['completed', 'cancelled', 'cancelled_system', 'customer_cancelled', 'provider_cancelled', 'declined', 'timeout'].includes(activeBooking.status) 
                    ? t('chat.lastBookingHeader', 'Last Booking') 
                    : t('chat.activeBookingHeader')}: {String(t('home.serviceList.' + activeBooking.serviceType.toLowerCase().replace(' ', '_'), activeBooking.serviceType)).toUpperCase()}
                </Text>
                <View style={[styles.bookingContextStatusWrap, isUrdu && { flexDirection: 'row-reverse' }]}>
                  <View style={[
                    styles.statusDot,
                    activeBooking.status === 'completed' ? { backgroundColor: Colors.success } :
                    ['cancelled', 'cancelled_system', 'customer_cancelled', 'provider_cancelled', 'declined', 'timeout'].includes(activeBooking.status) ? { backgroundColor: Colors.error } :
                    { backgroundColor: Colors.warning }
                  ]} />
                  <Text style={styles.bookingContextStatus}>
                    {String(t('bookingStatus.' + activeBooking.status)).toUpperCase()}
                  </Text>
                </View>
              </View>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.contextQuickScroll} contentContainerStyle={styles.contextQuickScrollContent}>
                {!['completed', 'cancelled', 'cancelled_system', 'customer_cancelled', 'provider_cancelled', 'declined', 'timeout'].includes(activeBooking.status) && (
                  <>
                    <TouchableOpacity 
                      style={[styles.contextChip, isUrdu && { flexDirection: 'row-reverse' }]} 
                      onPress={() => navigation.navigate('Tracking', { bookingId: activeBooking.id })}
                      activeOpacity={0.8}
                    >
                      <Text style={styles.contextChipEmoji}>📍</Text>
                      <Text style={styles.contextChipText}>{t('chat.trackProviderChip')}</Text>
                    </TouchableOpacity>

                    {activeBooking.providerId && (
                      <TouchableOpacity 
                        style={[styles.contextChip, isUrdu && { flexDirection: 'row-reverse' }]} 
                        onPress={() => navigation.navigate('ChatScreen', { 
                          bookingId: activeBooking.id, 
                          otherUserId: activeBooking.providerId, 
                          otherUserRole: 'provider' 
                        })}
                        activeOpacity={0.8}
                      >
                        <Text style={styles.contextChipEmoji}>💬</Text>
                        <Text style={styles.contextChipText}>{t('chat.chatProviderChip')}</Text>
                      </TouchableOpacity>
                    )}

                    <TouchableOpacity 
                      style={[styles.contextChip, styles.contextChipDanger, isUrdu && { flexDirection: 'row-reverse' }]} 
                      onPress={confirmCancelBooking}
                      activeOpacity={0.8}
                    >
                      <Text style={styles.contextChipEmoji}>⚡</Text>
                      <Text style={[styles.contextChipText, { color: Colors.error }]}>{t('chat.cancelBookingChip')}</Text>
                    </TouchableOpacity>

                    <TouchableOpacity 
                      style={[styles.contextChip, isUrdu && { flexDirection: 'row-reverse' }]} 
                      onPress={() => send(t('chat.reschedulePrompt', 'Can I reschedule my {{service}} booking?', { service: t('home.serviceList.' + activeBooking.serviceType.toLowerCase().replace(' ', '_'), activeBooking.serviceType) }))}
                      activeOpacity={0.8}
                    >
                      <Text style={styles.contextChipEmoji}>📅</Text>
                      <Text style={styles.contextChipText}>{t('chat.rescheduleChip')}</Text>
                    </TouchableOpacity>

                    <TouchableOpacity 
                      style={[styles.contextChip, isUrdu && { flexDirection: 'row-reverse' }]} 
                      onPress={() => navigation.navigate('Dispute', { bookingId: activeBooking.id })}
                      activeOpacity={0.8}
                    >
                      <Text style={styles.contextChipEmoji}>⚠️</Text>
                      <Text style={styles.contextChipText}>{t('chat.openDisputeChip')}</Text>
                    </TouchableOpacity>
                  </>
                )}

                {['cancelled', 'cancelled_system', 'customer_cancelled', 'provider_cancelled', 'declined', 'timeout'].includes(activeBooking.status) && (
                  <>
                    <TouchableOpacity 
                      style={[styles.contextChip, isUrdu && { flexDirection: 'row-reverse' }]} 
                      onPress={() => send(t('chat.bookAgainPrompt', 'I need a new {{service}} technician', { service: t('home.serviceList.' + activeBooking.serviceType.toLowerCase().replace(' ', '_'), activeBooking.serviceType) }))}
                      activeOpacity={0.8}
                    >
                      <Text style={styles.contextChipEmoji}>🔄</Text>
                      <Text style={styles.contextChipText}>{t('chat.bookAgainChip', 'Book Again')}</Text>
                    </TouchableOpacity>

                    <TouchableOpacity 
                      style={[styles.contextChip, isUrdu && { flexDirection: 'row-reverse' }]} 
                      onPress={() => navigation.navigate('BookingDetails', { bookingId: activeBooking.id })}
                      activeOpacity={0.8}
                    >
                      <Text style={styles.contextChipEmoji}>ℹ️</Text>
                      <Text style={styles.contextChipText}>{t('chat.viewDetailsChip', 'View Details')}</Text>
                    </TouchableOpacity>
                    
                    <TouchableOpacity 
                      style={[styles.contextChip, isUrdu && { flexDirection: 'row-reverse' }]} 
                      onPress={() => navigation.navigate('Dispute', { bookingId: activeBooking.id })}
                      activeOpacity={0.8}
                    >
                      <Text style={styles.contextChipEmoji}>⚠️</Text>
                      <Text style={styles.contextChipText}>{t('chat.openDisputeChip')}</Text>
                    </TouchableOpacity>
                  </>
                )}

                {activeBooking.status === 'completed' && (
                  <>
                    <TouchableOpacity 
                      style={[styles.contextChip, isUrdu && { flexDirection: 'row-reverse' }]} 
                      onPress={() => navigation.navigate('BookingDetails', { bookingId: activeBooking.id })}
                      activeOpacity={0.8}
                    >
                      <Text style={styles.contextChipEmoji}>⭐</Text>
                      <Text style={styles.contextChipText}>{t('chat.leaveReviewChip')}</Text>
                    </TouchableOpacity>

                    <TouchableOpacity 
                      style={[styles.contextChip, isUrdu && { flexDirection: 'row-reverse' }]} 
                      onPress={() => navigation.navigate('Dispute', { bookingId: activeBooking.id })}
                      activeOpacity={0.8}
                    >
                      <Text style={styles.contextChipEmoji}>⚠️</Text>
                      <Text style={styles.contextChipText}>{t('chat.openDisputeChip')}</Text>
                    </TouchableOpacity>
                    
                    <TouchableOpacity 
                      style={[styles.contextChip, isUrdu && { flexDirection: 'row-reverse' }]} 
                      onPress={() => send(t('chat.bookAgainPrompt', 'I need a new {{service}} technician', { service: t('home.serviceList.' + activeBooking.serviceType.toLowerCase().replace(' ', '_'), activeBooking.serviceType) }))}
                      activeOpacity={0.8}
                    >
                      <Text style={styles.contextChipEmoji}>🔄</Text>
                      <Text style={styles.contextChipText}>{t('chat.bookAgainChip', 'Book Again')}</Text>
                    </TouchableOpacity>
                  </>
                )}
              </ScrollView>
            </View>
          )}

          {/* Quick Prompts */}
          {messages.length <= 2 && !loading && !activeBooking && (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.quickScroll} contentContainerStyle={styles.quickScrollContent}>
              {QUICK_PROMPTS.map((q, idx) => (
                <TouchableOpacity key={idx} style={[styles.quickPromptBtn, isUrdu && { flexDirection: 'row-reverse' }]} onPress={() => send(t(q.text, q.defaultText))} activeOpacity={0.8}>
                  <Text style={{ fontSize: 14 }}>{q.icon}</Text>
                  <Text style={styles.quickPromptText}>{t(q.text, q.defaultText)}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          )}

          {/* Past Bookings Horizontal Scroll View */}
          {pastBookings.length > 0 && (
            <View style={styles.pastBookingsContainer}>
              <Text style={[styles.pastBookingsTitle, isUrdu && { textAlign: 'right' }]}>
                📋 {t('chat.pastBookingsTitle', 'Past Bookings')}
              </Text>
              <ScrollView 
                horizontal 
                showsHorizontalScrollIndicator={false} 
                style={styles.pastBookingsScroll} 
                contentContainerStyle={styles.pastBookingsScrollContent}
              >
                {pastBookings.map((b) => (
                  <TouchableOpacity 
                    key={b.id} 
                    style={styles.pastBookingCard}
                    onPress={() => navigation.navigate('BookingDetails', { bookingId: b.id })}
                    activeOpacity={0.8}
                  >
                    <View style={styles.pastBookingHeader}>
                      <Text style={styles.pastBookingService} numberOfLines={1}>
                        {String(t('home.serviceList.' + b.serviceType.toLowerCase().replace(' ', '_'), b.serviceType))}
                      </Text>
                      <View style={[
                        styles.pastBookingStatusBadge,
                        b.status === 'completed' ? { backgroundColor: '#E6F4EA' } : { backgroundColor: '#FCE8E6' }
                      ]}>
                        <Text style={[
                          styles.pastBookingStatusText,
                          b.status === 'completed' ? { color: Colors.success } : { color: Colors.error }
                        ]}>
                          {String(t('bookingStatus.' + b.status)).toUpperCase()}
                        </Text>
                      </View>
                    </View>
                    <Text style={styles.pastBookingTime}>
                      {b.createdAt ? new Date(b.createdAt.seconds * 1000).toLocaleDateString() : ''}
                    </Text>
                    <TouchableOpacity 
                      style={styles.pastBookingRebookBtn}
                      onPress={() => send(t('chat.bookAgainPrompt', 'I need a new {{service}} technician', { service: t('home.serviceList.' + b.serviceType.toLowerCase().replace(' ', '_'), b.serviceType) }))}
                      activeOpacity={0.7}
                    >
                      <Text style={styles.pastBookingRebookText}>🔄 {t('chat.bookAgainChip', 'Book Again')}</Text>
                    </TouchableOpacity>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}

          <View style={[styles.inputRow, isUrdu && { flexDirection: 'row-reverse' }]}>
            <TextInput
              style={[styles.inputField, isUrdu && { textAlign: 'right' }]}
              placeholder={t('chat.inputPlaceholder')}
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
  container: { flex: 1, backgroundColor: Colors.bg, marginBottom: TAB_BAR_HEIGHT },
  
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

  bubbleActionsWrapper: {
    flexDirection: 'column',
    gap: 4,
    marginTop: Spacing.xs,
    width: '100%',
  },
  // Bubble inline action
  bubbleActionBtn: {
    backgroundColor: Colors.primaryDark,
    borderRadius: Radius.md,
    paddingVertical: 8,
    paddingHorizontal: Spacing.md,
    marginTop: Spacing.sm,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  bubbleActionText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: '800',
  },
  
  // System Event Card
  systemEventCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.warningBg,
    borderColor: Colors.warning,
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    marginVertical: Spacing.md,
    alignSelf: 'center',
    maxWidth: '90%',
  },
  systemEventIcon: {
    fontSize: 16,
  },
  systemEventText: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.warning,
    lineHeight: 18,
  },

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
    paddingBottom: 12,
  },
  quickScroll: { maxHeight: 50, marginBottom: Spacing.sm },
  quickScrollContent: { paddingHorizontal: Spacing.lg, gap: Spacing.sm, alignItems: 'center' },
  quickPromptBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: Colors.bg,
    borderWidth: 1, borderColor: Colors.border, borderRadius: Radius.full,
    paddingHorizontal: Spacing.md, height: 36,
  },
  quickPromptText: { fontSize: 12, fontWeight: '800', color: Colors.textSecondary },
  
  // Contextual booking container
  bookingContextContainer: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
    backgroundColor: Colors.primaryBg,
    marginBottom: Spacing.sm,
  },
  bookingContextInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  bookingContextTitle: {
    fontSize: 11,
    fontWeight: '900',
    color: Colors.primaryDark,
    letterSpacing: 0.3,
  },
  bookingContextStatusWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  bookingContextStatus: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.textSecondary,
  },
  contextQuickScroll: { maxHeight: 40 },
  contextQuickScrollContent: { paddingHorizontal: Spacing.sm, gap: Spacing.sm, alignItems: 'center' },
  contextChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.full,
    paddingHorizontal: Spacing.md,
    height: 32,
    ...Shadows.sm,
  },
  contextChipDanger: {
    borderColor: Colors.errorBg,
    backgroundColor: Colors.errorBg,
  },
  contextChipEmoji: {
    fontSize: 12,
  },
  contextChipText: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.textSecondary,
  },

  pastBookingsContainer: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
    marginBottom: Spacing.xs,
  },
  pastBookingsTitle: {
    fontSize: 11,
    fontWeight: '900',
    color: Colors.text,
    letterSpacing: 0.2,
    marginBottom: Spacing.xs,
  },
  pastBookingsScroll: {
    maxHeight: 110,
  },
  pastBookingsScrollContent: {
    paddingHorizontal: Spacing.xs,
    gap: Spacing.md,
    alignItems: 'center',
    paddingVertical: Spacing.xs,
  },
  pastBookingCard: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    minWidth: 160,
    height: 90,
    justifyContent: 'space-between',
    ...Shadows.sm,
  },
  pastBookingHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  pastBookingService: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.text,
    flex: 1,
  },
  pastBookingStatusBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radius.sm,
  },
  pastBookingStatusText: {
    fontSize: 8,
    fontWeight: '900',
  },
  pastBookingTime: {
    fontSize: 10,
    color: Colors.textMuted,
    fontWeight: '500',
  },
  pastBookingRebookBtn: {
    backgroundColor: Colors.primaryBg,
    borderWidth: 1,
    borderColor: Colors.primaryMuted,
    borderRadius: Radius.sm,
    paddingVertical: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pastBookingRebookText: {
    fontSize: 9,
    fontWeight: '800',
    color: Colors.primaryDark,
  },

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
  loadingWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
