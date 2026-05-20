import * as functions from 'firebase-functions';
import * as admin from 'firebase-admin';
import { getFirestore } from 'firebase-admin/firestore';
import { Booking, AgentTrace, Provider, AgentName } from './models';
import { GoogleGenAI } from '@google/genai';
import { SERVICE_CATALOG, normalizeService } from './services';

admin.initializeApp();
const db = getFirestore('pocketfix');

// ─── Helpers ─────────────────────────────────────────────────────────────────

async function sendNotification(userId: string, title: string, body: string, data: Record<string, string> = {}) {
  console.log(`[FCM] → ${userId}: ${title}`);
  await db.collection('notifications').add({
    userId, title, body, data,
    read: false,
    timestamp: admin.firestore.FieldValue.serverTimestamp()
  });
}

async function logAgentTrace(trace: Omit<AgentTrace, 'id' | 'timestamp'>) {
  await db.collection('agentTraces').add({
    ...trace,
    timestamp: admin.firestore.FieldValue.serverTimestamp(),
  });
}

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a = Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// ─── Core matching logic (shared between callable and reassignment) ──────────

interface MatchInput {
  intent: { service: string; urgency?: boolean };
  lat: number;
  lng: number;
  radiusKm?: number;
  excludedProviders?: string[];
}

interface MatchResult {
  id: string;
  name: string;
  rating: number;
  distance: string;
  price: string;
  score: number;
  reason: string;
}

async function findMatchingProviders(input: MatchInput): Promise<MatchResult[]> {
  const { intent, lat, lng, radiusKm = 5, excludedProviders = [] } = input;

  const snapshot = await db.collection('providers').where('isOnline', '==', true).get();
  const matches: MatchResult[] = [];

  snapshot.forEach(doc => {
    if (excludedProviders.includes(doc.id)) return;
    const p = doc.data() as Provider;
    if (!p.skills.includes(intent.service)) return;

    const distance = haversineKm(lat, lng, p.location.lat, p.location.lng);
    if (distance > radiusKm) return;

    let score = (p.rating * 20) + (p.onTimeScore * 10) - (p.cancellationRate * 20) - (distance * 2);
    if (intent.urgency) score -= (distance * 3);

    matches.push({
      id: doc.id,
      name: p.name || `Provider ${doc.id}`,
      rating: p.rating,
      distance: distance.toFixed(1) + ' km',
      price: 'PKR ' + p.baseRate,
      score,
      reason: score > 90 ? 'Top Choice' : 'Good Match'
    });
  });

  matches.sort((a, b) => b.score - a.score);
  return matches.slice(0, 3);
}

// ─── 1. Intent Extraction ────────────────────────────────────────────────────

export const extractIntent = functions
  .runWith({ secrets: ['GEMINI_API_KEY'] })
  .https.onCall(async (data, context) => {
  const message: string = (data.message || '').toLowerCase();
  const history: string = data.history || '';
  const apiKey = process.env.GEMINI_API_KEY || '';
  const userId = data.userId || context.auth?.uid;

  let preferredLanguage: 'en' | 'ur' | 'roman' = data.preferredLanguage || 'en';
  if (userId) {
    try {
      const userSnap = await db.collection('users').doc(userId).get();
      if (userSnap.exists) {
        const uLang = userSnap.data()?.preferredLanguage;
        if (uLang === 'en' || uLang === 'ur' || uLang === 'roman') {
          preferredLanguage = uLang;
        }
      }
    } catch (err) {
      console.warn("Failed to fetch user preferred language:", err);
    }
  }

  console.log(`[extractIntent] message: "${message}", userId: "${userId}", language: "${preferredLanguage}"`);

  // 1. Fetch real-time booking context from Firestore
  let bookingContextStr = "No active bookings found for this customer.";
  let lastBookings: any[] = [];

  if (userId) {
    try {
      const bookingsSnap = await db.collection('bookings')
        .where('customerId', '==', userId)
        .orderBy('createdAt', 'desc')
        .limit(3)
        .get();

      if (!bookingsSnap.empty) {
        const bookingsData: any[] = [];
        for (const docSnap of bookingsSnap.docs) {
          const b = docSnap.data();
          b.id = docSnap.id;

          // Fetch provider details if assigned
          if (b.providerId) {
            try {
              const pSnap = await db.collection('providers').doc(b.providerId).get();
              if (pSnap.exists) {
                b.provider = pSnap.data();
              }
            } catch (err) {
              console.warn(`Error fetching provider ${b.providerId}:`, err);
            }
          }

          // Fetch agent traces for this booking
          try {
            const tracesSnap = await db.collection('agentTraces')
              .where('bookingId', '==', docSnap.id)
              .orderBy('timestamp', 'asc')
              .limit(5)
              .get();
            b.traces = tracesSnap.docs.map(tDoc => {
              const t = tDoc.data();
              return {
                agentName: t.agentName,
                action: t.action,
                reasoning: t.reasoning,
                timestamp: t.timestamp?.toDate?.()?.toISOString() || t.timestamp
              };
            });
          } catch (err) {
            console.warn(`Error fetching agentTraces for booking ${docSnap.id}:`, err);
          }

          // Fetch disputes for this booking
          try {
            const disputesSnap = await db.collection('disputes')
              .where('bookingId', '==', docSnap.id)
              .limit(1)
              .get();
            if (!disputesSnap.empty) {
              b.dispute = disputesSnap.docs[0].data();
            }
          } catch (err) {
            console.warn(`Error fetching disputes for booking ${docSnap.id}:`, err);
          }

          bookingsData.push(b);
        }

        lastBookings = bookingsData;

        bookingContextStr = bookingsData.map((b, idx) => {
          const providerInfo = b.provider 
            ? `${b.provider.name} (Rating: ${b.provider.rating}/5, On-Time Score: ${b.provider.onTimeScore}%, Base Rate: PKR ${b.provider.baseRate})`
            : "None assigned yet";
          
          const tracesStr = b.traces && b.traces.length > 0
            ? b.traces.map((t: any) => `[${t.agentName} -> ${t.action}]: ${t.reasoning}`).join('\n')
            : "No telemetry agent traces found.";

          const disputeStr = b.dispute
            ? `Active Dispute registered! Reason: "${b.dispute.reason}", Status: "${b.dispute.status}"`
            : "No dispute registered.";

          return `Booking #${idx + 1}:
- Booking ID: ${b.id}
- Service Type: ${b.serviceType}
- Status: ${b.status} (created at ${b.createdAt?.toDate?.()?.toISOString() || b.createdAt})
- Location: ${JSON.stringify(b.customerLocation || b.location || 'Unknown')}
- Scheduled Time: ${b.time || 'ASAP'}
- Provider Match: ${providerInfo}
- ETA: ${b.eta || 'N/A'} mins, Distance: ${b.distance || 'N/A'} km
- Dispute Telemetry: ${disputeStr}
- System Orchestrator Traces:
${tracesStr}`;
        }).join('\n\n');
      }
    } catch (err: any) {
      console.error("Failed to query booking context:", err.message);
      bookingContextStr = "Error fetching active bookings context from Firestore: " + err.message;
    }
  }

  // 2. Rule-based fallback (in case Gemini is unavailable or errors out)
  const ruleBasedFallback = (): any => {
    const matchedService = normalizeService(message);
    const service = matchedService ? matchedService.id : 'unknown';
    
    const hasTime = message.includes('kal') || message.includes('today') || message.includes('now') || message.includes('morning') || message.includes('tomorrow');
    const hasLoc = message.includes('in') || message.includes('at') || message.includes('phase') || message.includes('sector') || message.length > 20;

    const bookingKeywords = [
      'order', 'booking', 'request', 'technician', 'provider', 'accepted', 'status',
      'where', 'eta', 'coming', 'assigned', 'cancel', 'reschedule', 'bill', 'invoice',
      'dispute', 'review', 'kya hua', 'progress', 'kahan', 'location', 'time'
    ];
    const isBookingFollowUp = lastBookings.length > 0 && bookingKeywords.some(keyword => message.includes(keyword));

    // Dynamic service label mapping
    const serviceLabels: Record<string, { en: string; ur: string; roman: string }> = {
      ac_repair: { en: "AC Repair", ur: "اے سی مرمت", roman: "AC Repair" },
      plumbing: { en: "Plumbing", ur: "پلمبنگ", roman: "Plumbing" },
      electrical_wiring: { en: "Electrical Wiring", ur: "بجلی کی وائرنگ", roman: "Electrical Wiring" },
      home_cleaning: { en: "Home Cleaning", ur: "گھر کی صفائی", roman: "Home Cleaning" },
      unknown: { en: "Service", ur: "سروس", roman: "Service" }
    };
    const sLabelObj = serviceLabels[service] || serviceLabels.unknown;
    const sLabel = sLabelObj[preferredLanguage];

    if (isBookingFollowUp) {
      const activeB = lastBookings[0];
      const pName = activeB.provider?.name || activeB.providerName || (preferredLanguage === 'ur' ? 'ماہر' : 'Specialist');
      const serviceText = (serviceLabels[activeB.serviceType] || serviceLabels.unknown)[preferredLanguage];
      
      let reply = "";
      const actionsList: any[] = [];

      if (preferredLanguage === 'ur') {
        reply = `آپ کی ${serviceText} کی بکنگ اس وقت "${activeB.status}" پر ہے۔`;
        if (message.includes('status') || message.includes('kya hua') || message.includes('progress') || message.includes('order') || message.includes('accepted')) {
          if (activeB.status === 'requested' || activeB.status === 'dispatched') {
            reply = `آپ کی ${serviceText} بکنگ موصول ہو چکی ہے۔ ہم جلد ہی بہترین ٹیکنیشن تفویض کر رہے ہیں۔`;
          } else if (activeB.status === 'accepted') {
            reply = `${pName} نے آپ کی بکنگ قبول کر لی ہے۔ آپ انہیں ٹریک کر سکتے ہیں۔`;
          } else if (activeB.status === 'en_route') {
            reply = `آپ کے ٹیکنیشن ${pName} راستے میں ہیں۔ متوقع وقت ~${activeB.eta || 8} منٹ ہے۔`;
          } else if (activeB.status === 'in_progress') {
            reply = `ٹیکنیشن ${pName} اس وقت آپ کے کام پر مصروف ہیں۔`;
          } else if (activeB.status === 'completed') {
            reply = `آپ کی ${serviceText} بکنگ مکمل ہو چکی ہے۔ انوائس تیار ہے۔`;
          }
        } else if (message.includes('cancel') || message.includes('khatam') || message.includes('band')) {
          if (message.includes('yes cancel') || message.includes('yes, cancel') || message.includes('confirm cancel')) {
            reply = `میں نے بکنگ #${activeB.id.slice(-6).toUpperCase()} کامیابی سے منسوخ کر دی ہے۔`;
            actionsList.push({ label: 'View Details', type: 'navigate', screen: 'BookingDetails', bookingId: activeB.id });
          } else {
            reply = `کیا آپ واقعی اپنی ${serviceText} بکنگ منسوخ کرنا چاہتے ہیں؟ تصدیق کے لیے 'Yes cancel' لکھیں۔`;
            actionsList.push({ label: '⚡ Confirm Cancellation', type: 'cancel_booking', bookingId: activeB.id });
          }
        } else if (message.includes('where') || message.includes('kahan') || message.includes('location') || message.includes('eta') || message.includes('coming')) {
          reply = `آپ کے ٹیکنیشن ${pName} اس وقت "${activeB.status}" پر ہیں۔ فاصلہ: ${activeB.distance || 0.8} کلومیٹر، وقت: ~${activeB.eta || 12} منٹ۔`;
          actionsList.push({ label: 'Track Provider', type: 'navigate', screen: 'Tracking', bookingId: activeB.id });
        } else if (message.includes('dispute') || message.includes('complaint') || message.includes('issue') || message.includes('masla')) {
          reply = `ہمیں افسوس ہے۔ آئیے تنازعات کے مانیٹر میں باضابطہ شکایت درج کرتے ہیں۔`;
          actionsList.push({ label: '⚠️ Open Dispute', type: 'open_dispute', bookingId: activeB.id });
        } else if (message.includes('invoice') || message.includes('bill') || message.includes('pay') || message.includes('detail') || message.includes('review')) {
          reply = `یہاں بکنگ #${activeB.id.slice(-6).toUpperCase()} کا بل اور تفصیلات موجود ہیں۔`;
          actionsList.push({ label: '🧾 View Invoice', type: 'navigate', screen: 'BookingDetails', bookingId: activeB.id });
        }
      } else if (preferredLanguage === 'roman') {
        reply = `Aap ki ${serviceText} ki booking is waqt "${activeB.status}" par hai.`;
        if (message.includes('status') || message.includes('kya hua') || message.includes('progress') || message.includes('order') || message.includes('accepted')) {
          if (activeB.status === 'requested' || activeB.status === 'dispatched') {
            reply = `Aap ki ${serviceText} booking abhi dispatch list mein hai. Hum jald hi best technician assign kar rahe hain.`;
          } else if (activeB.status === 'accepted') {
            reply = `${pName} ne aap ka kaam accept kar liya hai. Aap abhi unhein track kar sakte hain.`;
          } else if (activeB.status === 'en_route') {
            reply = `Aap ke technician ${pName} raste mein hain. ETA: ~${activeB.eta || 8} mins.`;
          } else if (activeB.status === 'in_progress') {
            reply = `Specialist ${pName} is waqt kaam kar rahe hain. Status: in_progress.`;
          } else if (activeB.status === 'completed') {
            reply = `Aap ki ${serviceText} booking complete ho chuki hai. Invoice ready hai.`;
          }
        } else if (message.includes('cancel') || message.includes('khatam') || message.includes('band')) {
          if (message.includes('yes cancel') || message.includes('yes, cancel') || message.includes('confirm cancel')) {
            reply = `Main ne booking #${activeB.id.slice(-6).toUpperCase()} kamyabi se cancel kar di hai.`;
            actionsList.push({ label: 'View Details', type: 'navigate', screen: 'BookingDetails', bookingId: activeB.id });
          } else {
            reply = `Kya aap sach mein apni ${serviceText} booking cancel karna chahte hain? Confirm karne ke liye 'Yes cancel' likhein.`;
            actionsList.push({ label: '⚡ Confirm Cancellation', type: 'cancel_booking', bookingId: activeB.id });
          }
        } else if (message.includes('where') || message.includes('kahan') || message.includes('location') || message.includes('eta') || message.includes('coming')) {
          reply = `Aap ke technician ${pName} is waqt "${activeB.status}" par hain. Distance: ${activeB.distance || 0.8} km, ETA: ~${activeB.eta || 12} mins.`;
          actionsList.push({ label: 'Track Provider', type: 'navigate', screen: 'Tracking', bookingId: activeB.id });
        } else if (message.includes('dispute') || message.includes('complaint') || message.includes('issue') || message.includes('masla')) {
          reply = `Humein afsos hai. Aayein dispute file karte hain takay operations team isey check kare.`;
          actionsList.push({ label: '⚠️ Open Dispute', type: 'open_dispute', bookingId: activeB.id });
        } else if (message.includes('invoice') || message.includes('bill') || message.includes('pay') || message.includes('detail') || message.includes('review')) {
          reply = `Yeh rahi aap ki booking #${activeB.id.slice(-6).toUpperCase()} ki details aur bill summary.`;
          actionsList.push({ label: '🧾 View Invoice', type: 'navigate', screen: 'BookingDetails', bookingId: activeB.id });
        }
      } else {
        // English Default
        reply = `Your booking for ${activeB.serviceType.replace(/_/g, ' ')} is currently "${activeB.status}".`;
        if (message.includes('status') || message.includes('kya hua') || message.includes('progress') || message.includes('order') || message.includes('accepted')) {
          if (activeB.status === 'requested' || activeB.status === 'dispatched') {
            reply = `Your ${activeB.serviceType.replace(/_/g, ' ')} booking is currently still requested/dispatched. We are actively matching an AI provider. I'll notify you as soon as they respond.`;
          } else if (activeB.status === 'accepted') {
            reply = `${pName} has accepted your ${activeB.serviceType.replace(/_/g, ' ')} booking. Current status: accepted. You can track the provider now.`;
          } else if (activeB.status === 'en_route') {
            reply = `Your technician ${pName} is on the way. Current status: en_route. ETA is about ${activeB.eta || 8} minutes.`;
          } else if (activeB.status === 'in_progress') {
            reply = `Your specialist ${pName} is currently working on the ${activeB.serviceType.replace(/_/g, ' ')}. Status: in_progress.`;
          } else if (activeB.status === 'completed') {
            reply = `Your ${activeB.serviceType.replace(/_/g, ' ')} booking is completed. You can review the service or open a dispute if something went wrong.`;
          }
        } else if (message.includes('cancel') || message.includes('khatam') || message.includes('band')) {
          if (message.includes('yes cancel') || message.includes('yes, cancel') || message.includes('confirm cancel')) {
            reply = `I have successfully processed your request. Your booking #${activeB.id.slice(-6).toUpperCase()} has been cancelled.`;
            actionsList.push({ label: 'View Details', type: 'navigate', screen: 'BookingDetails', bookingId: activeB.id });
          } else {
            reply = `Are you sure you want to cancel your booking for ${activeB.serviceType.replace(/_/g, ' ')}? Please confirm by typing "Yes cancel it" or clicking the cancel button.`;
            actionsList.push({ label: '⚡ Confirm Cancellation', type: 'cancel_booking', bookingId: activeB.id });
          }
        } else if (message.includes('where') || message.includes('kahan') || message.includes('location') || message.includes('eta') || message.includes('coming')) {
          reply = `Your provider ${pName} is currently at status "${activeB.status}". ETA: ~${activeB.eta || 12} mins, Distance: ${activeB.distance || 0.8} km.`;
          actionsList.push({ label: 'Track Provider', type: 'navigate', screen: 'Tracking', bookingId: activeB.id });
        } else if (message.includes('dispute') || message.includes('complaint') || message.includes('issue') || message.includes('masla')) {
          reply = `I understand you have an issue with the service. Let's file a formal dispute so our operations support can resolve this.`;
          actionsList.push({ label: '⚠️ Open Dispute', type: 'open_dispute', bookingId: activeB.id });
        } else if (message.includes('invoice') || message.includes('bill') || message.includes('pay') || message.includes('detail') || message.includes('review')) {
          reply = `Here are your service details and invoice for booking #${activeB.id.slice(-6).toUpperCase()}.`;
          actionsList.push({ label: '🧾 View Invoice', type: 'navigate', screen: 'BookingDetails', bookingId: activeB.id });
        }
      }

      if (actionsList.length === 0) {
        actionsList.push({ label: 'Track Provider', type: 'navigate', screen: 'Tracking', bookingId: activeB.id });
        if (activeB.providerId) {
          actionsList.push({ label: 'Chat with Provider', type: 'navigate', screen: 'ChatScreen', bookingId: activeB.id });
        }
      }

      return {
        type: 'booking_answer',
        message: reply || `Your booking status is "${activeB.status}".`,
        bookingId: activeB.id,
        bookingStatus: activeB.status,
        actions: actionsList
      };
    }

    let replyMessage = "";
    if (preferredLanguage === 'ur') {
      replyMessage = service !== 'unknown' 
        ? `سمجھ گیا۔ مجھے آپ کی ${sLabel} کی درخواست پر کام کرنے دیں...` 
        : "السلام علیکم! میں پاکٹ فکس کا ذہین اسسٹنٹ ہوں۔ آج میں آپ کی کیا مدد کر سکتا ہوں؟";
    } else if (preferredLanguage === 'roman') {
      replyMessage = service !== 'unknown' 
        ? `Got it! Mujhe aap ki ${sLabel} request process karne dein...` 
        : "Hello! Main PocketFix ka intelligent assistant hoon. Aaj main aap ki kya madad kar sakta hoon?";
    } else {
      replyMessage = service !== 'unknown' 
        ? `Got it! Let me process your ${service.replace(/_/g, ' ')} request...` 
        : "Hello! I am FIXIT, your intelligent service assistant. How can I help you today?";
    }

    return {
      type: 'new_service_request',
      isComplete: service !== 'unknown' && hasTime && hasLoc,
      requiresConfirmation: service !== 'unknown' && hasTime && hasLoc,
      replyMessage,
      intent: service !== 'unknown' ? { 
        service, 
        location: 'Unknown', 
        time: 'ASAP', 
        urgency: message.includes('urgent') || message.includes('jaldi') || message.includes('emergency'), 
        description: message, 
        confidenceScore: 0.8 
      } : null
    };
  };

  let parsedIntent = ruleBasedFallback();
  let reasoning = 'Rule-based fallback (no API key)';

  if (apiKey) {
    try {
      const ai = new GoogleGenAI({ apiKey });
      const servicesList = SERVICE_CATALOG.map(s => s.id).join('|');
      
      const prompt = `You are "FIXIT", the highly intelligent AI Service Operations Assistant & Workflow Orchestrator for PocketFix.
Your job is to act as a persistent operations companion who understands the user's booking status, provider assignments, and matching decisions, and can handle follow-up queries, navigate the app, explain AI decisions, and execute actions safely.

PREFERRED LANGUAGE PREFERENCE:
- Current customer's preferred language code: "${preferredLanguage}"
- You MUST formulate your conversational answers and responses ("message" and "replyMessage") strictly in the preferred language:
  - If preferred language is "ur": respond in standard Urdu script characters (using Urdu vocabulary and grammar). E.g. "جی ہاں، آپ کے اے سی ٹیکنیشن..."
  - If preferred language is "roman": respond in Roman Urdu (Urdu vocabulary and grammar but written using English alphabets). E.g. "Ji haan, aap ke AC technician..."
  - If preferred language is "en": respond in standard conversational English.
- Regardless of the preferred language, do NOT translate structural JSON keys, values like service types, screen names, or action labels like "Track Provider" or "Chat with Provider". Keep the action label values in English so the mobile app matches them perfectly.

REAL-TIME BOOKING CONTEXT FROM FIRESTORE (Use this to answer active queries!):
=========================================
${bookingContextStr}
=========================================

LIFECYCLE STATUS EXPLANATIONS:
- 'requested': Booking placed by user, dispatch matching active.
- 'dispatched': Dispatching request to providers.
- 'accepted': Provider accepted, preparing.
- 'en_route': Provider is driving. Look at provider location, ETA, distance.
- 'in_progress': Provider is currently working on the repair.
- 'completed': Job is completed. Invoice is ready and user can leave a review.
- 'cancelled' or 'cancelled_system': Job was cancelled.

==================================================
1. AI MESSAGE CLASSIFICATION ROUTER
==================================================
You must first classify every incoming user message into one of these intents:

A. NEW_SERVICE_REQUEST
User is explicitly trying to book a new service. (e.g. "I need AC repair tomorrow", "Leakage in bathroom plumber needed")

B. BOOKING_STATUS_QUERY
User is asking about an existing booking's status. (e.g. "Is my order accepted?", "Has my booking been approved?", "Status kya hai?")

C. PROVIDER_STATUS_QUERY
User is asking provider location/ETA/acceptance/status. (e.g. "Where is my provider?", "ETA component?", "When will Ali arrive?")

D. BOOKING_ACTION_REQUEST
User wants to cancel, reschedule, dispute, or review. (e.g. "Cancel my AC booking", "I need to open a dispute", "Show my bill/invoice")

E. EXPLANATION_QUERY
User asks why a provider was selected, reassigned, or priced. (e.g. "Why was Ali assigned?", "Why did my technician change?")

F. GENERAL_SUPPORT_QUERY
Support, help, privacy, billing, or general queries. (e.g. "How does payment work?", "What is your privacy policy?")

==================================================
2. BOOKING CONTEXT PRIORITY RULE
==================================================
CRITICAL RULE: If the customer has an active or recent booking listed in the FIRESTORE context above, and their message contains any booking keywords:
"order", "booking", "request", "technician", "provider", "accepted", "status", "where", "ETA", "coming", "assigned", "cancel", "reschedule", "bill", "invoice", "dispute", "review", "Ali", "technician", "electrician", "plumber"

Then you MUST classify it as an existing booking follow-up query (B, C, D, or E), NOT a new service request.
For example, "Does the AC technician accept my order?" or "Has the AC technician accepted my order?" MUST be classified as BOOKING_STATUS_QUERY, not NEW_SERVICE_REQUEST.

==================================================
3. MULTI-BOOKING CLARIFICATION RULE
==================================================
If the user has multiple active bookings and it's ambiguous which one they are asking about, list them and ask: "Which booking are you referring to?" In the JSON output, keep type as "booking_answer", and return no action buttons until they specify.

==================================================
4. DECISION EXPLANATION RULE
==================================================
If the user asks "Why this provider?" or "Why was Ali assigned?", look at the system's "agent traces" telemetry for matching details. Explain that the matching engine evaluates ratings, distances, on-time scores, or that the previous provider rejected/timed-out, triggering self-healing recovery.

==================================================
5. SAFELY MANAGING ACTIONS RULE
==================================================
- DO NOT automatically trigger mutating actions like cancel_booking unless the user explicitly confirms it.
- If they say "Cancel my booking", ask: "Are you sure you want to cancel your AC Repair booking? Tapping 'Yes, Cancel' below will immediately cancel the order." Do not perform the action yet, but include a cancel action chip so they can click it.
- ONLY when they explicitly confirm (e.g., "Yes, cancel", "Please confirm cancellation", or "yes cancel"), set type to "booking_answer" and return a cancel_booking action.

==================================================
6. RESPONSE PAYLOAD SCHEMAS
==================================================
Depending on your classification, return ONE of these two strict JSON structures:

--- SCHEMA 1: FOR NEW SERVICE REQUESTS (type: "new_service_request") ---
Only use this if classification is "NEW_SERVICE_REQUEST".
{
  "type": "new_service_request",
  "isComplete": boolean (true if standard service intent extraction like service, location, time is complete, false otherwise),
  "requiresConfirmation": boolean (true if intent is complete and you want to show the intent confirmation card),
  "replyMessage": "Got it! Let me process your request...",
  "intent": { 
     "service": "ac_repair | plumbing | electrical_wiring | home_cleaning | unknown",
     "location": "extracted location or null",
     "time": "extracted time or null",
     "urgency": boolean,
     "description": "symptoms summary or null",
     "confidenceScore": number
  }
}

--- SCHEMA 2: FOR ALL BOOKING QUESTIONS / SUPPORT / EXPLANATIONS (type: "booking_answer") ---
Use this for classes B, C, D, E, and F. NEVER show the intent confirmation card for these.
{
  "type": "booking_answer",
  "message": "Conversational, natural answer in English/Urdu/Roman Urdu utilizing the actual Firestore data above formulated strictly in the user's preferred language code.",
  "bookingId": "target active/recent booking ID from Firestore",
  "bookingStatus": "status of that booking (e.g. dispatched, accepted, en_route, etc.)",
  "actions": [
    { 
      "label": "Track Provider", 
      "type": "navigate", 
      "screen": "Tracking", 
      "bookingId": "booking_id"
    },
    { 
      "label": "Chat with Provider", 
      "type": "navigate", 
      "screen": "ChatScreen", 
      "bookingId": "booking_id"
    }
  ]
}

Supported Actions in actions array:
- { "label": "Track Provider", "type": "navigate", "screen": "Tracking", "bookingId": "..." }
- { "label": "Chat with Provider", "type": "navigate", "screen": "ChatScreen", "bookingId": "..." }
- { "label": "View Details", "type": "navigate", "screen": "BookingDetails", "bookingId": "..." }
- { "label": "Open Dispute", "type": "navigate", "screen": "Dispute", "bookingId": "..." }
- { "label": "⚡ Confirm Cancellation", "type": "cancel_booking", "bookingId": "..." }
Only include actions that are relevant and possible based on current booking status (e.g. don't track a provider if status is requested/dispatched).

Conversation History:
${history}
User's latest message: "${message}"

Return STRICT JSON structure:`;

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
        config: { responseMimeType: 'application/json', temperature: 0.15 }
      });
      
      const parsedText = response.text?.trim() || '{}';
      parsedIntent = JSON.parse(parsedText);
      reasoning = 'Extracted and orchestrated via Gemini 2.5 Flash';
      
      await logAgentTrace({ 
        bookingId: lastBookings[0]?.id || 'pre-booking', 
        agentName: 'IntentAgent', 
        action: 'OrchestrateConversation', 
        input: { message, history }, 
        output: parsedIntent, 
        reasoning: `Reply: ${parsedIntent.message || parsedIntent.replyMessage || ''}. Actions: ${JSON.stringify(parsedIntent.actions || [])}` 
      });
    } catch (e: any) {
      console.error('Gemini error:', e.message);
      parsedIntent = ruleBasedFallback();
      reasoning = 'Gemini failed → RecoveryAgent rule-based fallback';
      await logAgentTrace({ 
        bookingId: lastBookings[0]?.id || 'pre-booking', 
        agentName: 'RecoveryAgent', 
        action: 'RuleBasedOrchestration', 
        input: { message }, 
        output: parsedIntent, 
        reasoning 
      });
    }
  } else {
    await logAgentTrace({ 
      bookingId: lastBookings[0]?.id || 'pre-booking', 
      agentName: 'RecoveryAgent', 
      action: 'RuleBasedOrchestration', 
      input: { message }, 
      output: parsedIntent, 
      reasoning 
    });
  }

  return { parsedIntent, reasoning };
});

// ─── 2. Match Providers ──────────────────────────────────────────────────────

export const matchProviders = functions.https.onCall(async (data, context) => {
  // if (!context.auth) throw new functions.https.HttpsError('unauthenticated', 'Login required');

  const { intent, lat, lng, radiusKm = 5, excludedProviders = [] } = data;
  const topMatches = await findMatchingProviders({ intent, lat, lng, radiusKm, excludedProviders });

  const agentName: AgentName = topMatches.length === 0 ? 'FallbackAgent' : 'MatchingAgent';
  const action = topMatches.length === 0 ? 'NoProvidersFound' : 'RankProviders';

  await logAgentTrace({
    bookingId: 'temp_matching',
    agentName,
    action,
    input: { intent, lat, lng, radiusKm },
    output: { count: topMatches.length, ids: topMatches.map(m => m.id) },
    reasoning: topMatches.length === 0
      ? `No providers within ${radiusKm}km. Suggest radius expansion.`
      : `Found ${topMatches.length} candidates. Top score ${topMatches[0]?.score ?? 0}`
  });

  return { matches: topMatches };
});

// ─── 3. Reassignment helper (server-side only) ──────────────────────────────

async function reassignProvider(bookingId: string, bookingData: any) {
  const excluded: string[] = bookingData.excludedProviders || [];
  if (bookingData.providerId) excluded.push(bookingData.providerId);

  await db.collection('bookings').doc(bookingId).update({
    status: 'reassigning',
    excludedProviders: excluded,
    providerId: admin.firestore.FieldValue.delete()
  });

  const topMatches = await findMatchingProviders({
    intent: bookingData.parsedIntent || { service: bookingData.serviceType, urgency: false },
    lat: bookingData.customerLocation?.lat ?? bookingData.location?.lat ?? 24.815,
    lng: bookingData.customerLocation?.lng ?? bookingData.location?.lng ?? 67.050,
    radiusKm: 10,
    excludedProviders: excluded
  });

  if (topMatches.length > 0) {
    const next = topMatches[0];
    await db.collection('bookings').doc(bookingId).update({ status: 'dispatched', providerId: next.id });
    await logAgentTrace({ bookingId, agentName: 'ConflictResolutionAgent', action: 'ReassignProvider', input: { previousProviders: excluded }, output: { newProviderId: next.id }, reasoning: 'Reassigned to next highest-ranked provider.' });
  } else {
    await db.collection('bookings').doc(bookingId).update({ status: 'cancelled_system' });
    await logAgentTrace({ bookingId, agentName: 'FallbackAgent', action: 'CancelBooking', input: {}, output: { status: 'cancelled_system' }, reasoning: 'No alternative providers. System cancelled.' });
  }
}

// ─── 4. Booking State Machine (Firestore trigger) ───────────────────────────

const VALID_TRANSITIONS: Record<string, string[]> = {
  requested:          ['dispatched', 'cancelled'],
  dispatched:         ['accepted', 'declined', 'timeout', 'cancelled'],
  accepted:           ['en_route', 'provider_cancelled', 'cancelled'],
  en_route:           ['in_progress', 'provider_cancelled', 'cancelled'],
  in_progress:        ['completed', 'cancelled'],
  completed:          ['reviewed'],
  declined:           ['reassigning', 'cancelled_system'],
  provider_cancelled: ['reassigning', 'cancelled_system'],
  reassigning:        ['dispatched', 'cancelled_system'],
};

export const onBookingCreate = functions.firestore
  .database('pocketfix')
  .document('bookings/{bookingId}')
  .onCreate(async (snap, context) => {
    const booking = snap.data();
    const bookingId = context.params.bookingId;
    if (booking.status === 'requested' && booking.providerId) {
      console.log(`[SM] ${bookingId}: requested → dispatched`);
      await logAgentTrace({ bookingId, agentName: 'Orchestrator', action: 'ReceiveBooking', input: { intent: booking.parsedIntent }, output: { status: 'dispatched' }, reasoning: 'Booking created. Dispatching to provider.' });
      return db.collection('bookings').doc(bookingId).update({ status: 'dispatched' });
    }
    return null;
  });

export const onBookingUpdate = functions.firestore
  .database('pocketfix')
  .document('bookings/{bookingId}')
  .onUpdate(async (change, context) => {
    const before = change.before.data();
    const after  = change.after.data();
    const bookingId = context.params.bookingId;

    if (before.status === after.status) return null;

    // ── Validate transition ──
    const allowed = VALID_TRANSITIONS[before.status];
    if (!allowed || !allowed.includes(after.status)) {
      await logAgentTrace({ bookingId, agentName: 'Orchestrator', action: 'InvalidTransitionBlocked', input: { from: before.status, to: after.status }, output: { revertedTo: before.status }, reasoning: `Blocked ${before.status} → ${after.status}` });
      return db.collection('bookings').doc(bookingId).update({ status: before.status });
    }

    console.log(`[SM] ${bookingId}: ${before.status} → ${after.status}`);

    switch (after.status) {
      case 'dispatched':
        if (after.providerId) {
          await sendNotification(after.providerId, 'New Job Request', `New ${after.serviceType} request nearby.`, { bookingId });
          await logAgentTrace({ bookingId, agentName: 'Orchestrator', action: 'DispatchJob', input: { providerId: after.providerId }, output: { status: 'dispatched' }, reasoning: 'Dispatched to provider.' });
        }
        break;

      case 'accepted':
        await sendNotification(after.customerId, 'Provider Found!', 'A provider has accepted your request.', { bookingId });
        await logAgentTrace({ bookingId, agentName: 'Orchestrator', action: 'ProviderAccepted', input: { providerId: after.providerId }, output: { status: 'accepted' }, reasoning: 'Provider accepted.' });
        break;

      case 'en_route':
        await sendNotification(after.customerId, 'Provider On The Way', 'Your provider has started travel.', { bookingId });
        break;

      case 'in_progress':
        // Handled via Provider Dashboard explicit action
        break;

      case 'completed':
        await sendNotification(after.customerId, 'Job Completed', 'Your service is complete! Please leave a review.', { bookingId });
        await logAgentTrace({ bookingId, agentName: 'Orchestrator', action: 'JobCompleted', input: {}, output: { status: 'completed' }, reasoning: 'Provider marked complete.' });
        break;

      case 'declined':
      case 'provider_cancelled':
      case 'timeout':
        await logAgentTrace({ bookingId, agentName: 'ConflictResolutionAgent', action: 'HandleProviderRejection', input: { reason: after.status, providerId: before.providerId }, output: { action: 'TriggerReassignment' }, reasoning: `Provider ${after.status}. Running fallback.` });
        await sendNotification(after.customerId, 'Reassigning Provider', 'Finding a new provider for you.', { bookingId });
        await reassignProvider(bookingId, after);
        break;

      case 'cancelled_system':
        await sendNotification(after.customerId, 'Booking Cancelled', 'No providers available right now.', { bookingId });
        break;
    }

    return null;
  });

// ─── Email OTP ────────────────────────────────────────────────────────────────

import * as nodemailer from 'nodemailer';

function generateOTP(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

/**
 * sendEmailOTP
 * Generates a 6-digit OTP, stores it in Firestore (expires in 10 min),
 * and sends it to the user's email via Gmail SMTP.
 *
 * Required Firebase Secrets:
 *   GMAIL_USER   — your Gmail address (e.g. pocketfix.demo@gmail.com)
 *   GMAIL_PASS   — Gmail App Password (16-char, no spaces)
 *
 * Set them with:
 *   firebase functions:secrets:set GMAIL_USER
 *   firebase functions:secrets:set GMAIL_PASS
 */
export const sendEmailOTP = functions
  .runWith({ secrets: ['GMAIL_USER', 'GMAIL_PASS'] })
  .https.onCall(async (data: { email: string }) => {
    const { email } = data;
    if (!email || !email.includes('@')) {
      throw new functions.https.HttpsError('invalid-argument', 'Valid email required');
    }

    const otp = generateOTP();
    const expiresAt = Date.now() + 10 * 60 * 1000; // 10 minutes

    // Store OTP in Firestore (keyed by email)
    await db.collection('otpVerifications').doc(email.toLowerCase()).set({
      otp,
      expiresAt,
      email: email.toLowerCase(),
      attempts: 0,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    // Send email via Gmail
    const gmailUser = process.env.GMAIL_USER;
    const gmailPass = process.env.GMAIL_PASS;

    if (!gmailUser || !gmailPass) {
      // Fallback: log OTP for demo if secrets not set
      console.log(`[OTP DEMO] Code for ${email}: ${otp}`);
      return { success: true, demo: true, message: 'OTP logged to Cloud Functions console (secrets not set)' };
    }

    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: { user: gmailUser, pass: gmailPass },
    });

    await transporter.sendMail({
      from: `"PocketFix" <${gmailUser}>`,
      to: email,
      subject: 'Your PocketFix Verification Code',
      html: `
        <div style="font-family: Inter, Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 32px; background: #f9fafb; border-radius: 16px;">
          <div style="text-align: center; margin-bottom: 24px;">
            <div style="background: #2563EB; width: 64px; height: 64px; border-radius: 16px; display: inline-flex; align-items: center; justify-content: center; font-size: 28px; margin-bottom: 12px;">🔧</div>
            <h1 style="color: #111827; font-size: 22px; margin: 0;">PocketFix</h1>
          </div>
          <div style="background: #ffffff; border-radius: 12px; padding: 24px; text-align: center; box-shadow: 0 2px 8px rgba(0,0,0,0.06);">
            <p style="color: #6B7280; font-size: 15px; margin-top: 0;">Your verification code is:</p>
            <div style="font-size: 42px; font-weight: 800; letter-spacing: 12px; color: #2563EB; margin: 16px 0; font-family: monospace;">${otp}</div>
            <p style="color: #9CA3AF; font-size: 13px; margin-bottom: 0;">This code expires in <strong>10 minutes</strong>. Do not share it with anyone.</p>
          </div>
          <p style="color: #9CA3AF; font-size: 12px; text-align: center; margin-top: 20px;">If you didn't request this, you can safely ignore this email.</p>
        </div>
      `,
    });

    return { success: true, demo: false };
  });

/**
 * verifyEmailOTP
 * Validates the 6-digit OTP submitted by the user.
 * Returns { valid: true } on success, throws HttpsError on failure.
 */
export const verifyEmailOTP = functions.https.onCall(
  async (data: { email: string; otp: string }) => {
    const { email, otp } = data;
    if (!email || !otp) {
      throw new functions.https.HttpsError('invalid-argument', 'Email and OTP required');
    }

    const docRef = db.collection('otpVerifications').doc(email.toLowerCase());
    const snap = await docRef.get();

    if (!snap.exists) {
      throw new functions.https.HttpsError('not-found', 'No OTP found for this email. Please request a new code.');
    }

    const stored = snap.data()!;

    // Check expiry
    if (Date.now() > stored.expiresAt) {
      await docRef.delete();
      throw new functions.https.HttpsError('deadline-exceeded', 'OTP has expired. Please request a new one.');
    }

    // Max 5 attempts
    if (stored.attempts >= 5) {
      await docRef.delete();
      throw new functions.https.HttpsError('resource-exhausted', 'Too many attempts. Please request a new code.');
    }

    if (stored.otp !== otp) {
      await docRef.update({ attempts: admin.firestore.FieldValue.increment(1) });
      const remaining = 4 - stored.attempts;
      throw new functions.https.HttpsError('unauthenticated', `Incorrect code. ${remaining} attempt${remaining === 1 ? '' : 's'} remaining.`);
    }

    // Valid — delete the OTP record
    await docRef.delete();
    return { valid: true };
  }
);
