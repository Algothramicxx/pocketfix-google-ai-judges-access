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
  // if (!context.auth) throw new functions.https.HttpsError('unauthenticated', 'Login required');

  // Extract message and optional history
  const message: string = (data.message || '').toLowerCase();
  const history: string = data.history || '';
  const apiKey = process.env.GEMINI_API_KEY || '';

  // Rule-based fallback for when Gemini is unavailable
  const ruleBasedFallback = (): any => {
    const matchedService = normalizeService(message);
    const service = matchedService ? matchedService.id : 'unknown';
    
    // Simple rule-based check for missing info
    const hasTime = message.includes('kal') || message.includes('today') || message.includes('now') || message.includes('morning') || message.includes('tomorrow');
    const hasLoc = message.includes('in') || message.includes('at') || message.includes('phase') || message.includes('sector') || message.length > 20;

    if (service === 'unknown') {
      return {
        isComplete: false,
        replyMessage: "We don't provide this service.",
        intent: null
      };
    }

    if (!hasTime || !hasLoc) {
      return {
        isComplete: false,
        replyMessage: "Please provide your location and what time you need the service.",
        intent: null
      };
    }

    return { 
      isComplete: true,
      intent: { service, location: 'Unknown', time: 'ASAP', urgency: message.includes('urgent') || message.includes('jaldi') || message.includes('emergency'), description: message, confidenceScore: 0.8 }
    };
  };

  let parsedIntent = ruleBasedFallback();
  let reasoning = 'Rule-based fallback (no API key)';

  if (apiKey) {
    try {
      const ai = new GoogleGenAI({ apiKey });
      const servicesList = SERVICE_CATALOG.map(s => s.id).join('|');
      const prompt = `You are a helpful home service booking assistant for PocketFix. 
Your goal is to extract the following details from the user's request:
- service: (${servicesList}|unknown)
- location: where they need the service (e.g. G-13, DHA)
- time: when they need it (e.g. tomorrow morning, 10 AM)
- urgency: boolean (is it an emergency?)
- description: brief summary of the issue

Supported Services and keywords/aliases to match:
${SERVICE_CATALOG.map(s => `- ${s.id} (${s.displayName}): keywords: [${s.keywords.join(', ')}], aliases: [${s.aliases.join(', ')}]`).join('\n')}

Conversation History:
${history}
User's latest message: "${message}"

If the requested service is NOT in the supported list above, set 'service' to 'unknown' and 'isComplete' to false, and set 'replyMessage' to "We don't provide this service." in the same language the user is speaking.
If ANY of 'service', 'location', or 'time' are completely unknown or missing, set 'isComplete' to false, and provide a polite, conversational 'replyMessage' asking ONLY for the missing information in the same language the user is speaking (Urdu/Roman Urdu/English).
If all required info is gathered, set 'isComplete' to true.

Return STRICT JSON: { "isComplete": boolean, "replyMessage": string | null, "intent": { "service": string, "location": string, "time": string, "urgency": boolean, "description": string, "confidenceScore": number } }`;

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
        config: { responseMimeType: 'application/json', temperature: 0.1 }
      });
      parsedIntent = JSON.parse(response.text || '{}');
      reasoning = 'Extracted via Gemini 2.5 Flash';
      await logAgentTrace({ bookingId: 'pre-booking', agentName: 'IntentAgent', action: 'ExtractIntent', input: { message, history }, output: parsedIntent, reasoning: `Confidence: ${parsedIntent.intent?.confidenceScore || 0}` });
    } catch (e: any) {
      console.error('Gemini error:', e.message);
      parsedIntent = ruleBasedFallback();
      reasoning = 'Gemini failed → RecoveryAgent rule-based fallback';
      await logAgentTrace({ bookingId: 'pre-booking', agentName: 'RecoveryAgent', action: 'RuleBasedParsing', input: { message }, output: parsedIntent, reasoning });
    }
  } else {
    await logAgentTrace({ bookingId: 'pre-booking', agentName: 'RecoveryAgent', action: 'RuleBasedParsing', input: { message }, output: parsedIntent, reasoning });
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
