# PocketFix AI Orchestrator 

PocketFix is an agentic, mobile-first marketplace platform designed to bridge the trust and efficiency gap in the informal service economy (plumbers, electricians, AC technicians). Powered by **Google Antigravity** patterns and **Gemini 2.5 Flash**, it autonomously handles natural language intent extraction, geospatial matching, and conflict resolution without human intervention.

## 🎯 Problem Statement
In developing markets, finding reliable home service providers involves unstructured WhatsApp messages, haggling, and high cancellation rates. Existing platforms act as passive directories rather than active coordinators. When a provider cancels, the burden of finding a replacement falls back on the frustrated customer.

## 💡 Solution Summary
PocketFix acts as an intelligent intermediary. A user simply types what they need in natural language. A swarm of specialized AI agents running on Firebase Cloud Functions instantly extracts the intent, ranks local providers using a multidimensional formula (distance + rating + reliability score), dispatches the job, and manages the entire state machine. If a provider declines or times out, the system automatically runs fallback workflows to reassign the job.

## 🏗 Architecture & Tech Stack

### Tech Stack
- **Frontend**: React Native (Expo) + NativeWind (Tailwind) + Zustand
- **Backend Infrastructure**: Firebase Cloud Functions (Node.js) + Firestore + Firebase Auth
- **AI Core**: Google Gemini 2.5 Flash API

### Architecture Flow
```text
[ Expo Mobile App (Customer/Provider) ]
        │
        ▼
[ Firebase Auth & Firestore Listeners ] ──► (Real-time UI Updates & Notifications)
        │
        ▼
[ Firebase Cloud Functions (Orchestrator) ]
        │
        ├──► IntentAgent (Gemini: parses "My AC is leaking" -> {service: ac_repair, urgency: true})
        ├──► MatchingAgent (Geospatial + Rating heuristic ranking)
        ├──► ConflictResolutionAgent (Triggers on Decline/Timeout -> Reassigns Job)
        └──► FallbackAgent (Triggers on 0 matches -> Expands search radius)
        │
        ▼
[ Firestore 'agentTraces' Collection ] ──► (Powers the in-app Developer Logs view)
```

## 🧠 Agent Workflow Explanation
PocketFix follows the **Observe-Reason-Decide-Act (ORDA)** loop pattern:
1. **Observe:** The system listens to Firestore document updates (e.g., new chat message, booking status change).
2. **Reason:** An agent is invoked (e.g., `extractIntent` uses Gemini to parse natural language; `ConflictResolutionAgent` evaluates why a job was declined).
3. **Decide:** The agent formulates a plan (e.g., "Exclude Provider A, query next best match").
4. **Act:** The Orchestrator writes the new state to Firestore and pushes notifications. Every automated decision is permanently logged as an `AgentTrace`.

---

## 🚀 Setup Instructions

### Prerequisites
1. Node.js (v18+)
2. npm installed
3. Expo CLI (`npm install -g expo-cli`)
4. Firebase CLI (`npm install -g firebase-tools`)

### 1. Initial Setup
Install all dependencies across the monorepo:
```bash
npm install
cd mobile && npm install
cd ../firebase/functions && npm install
cd ../../
```

### 2. Start the Backend (Cloud or Emulator)
To run against the **Live Cloud Backend**:
- Ensure your mobile app `.env` is populated with the keys from `pocketfixer-dd4c7`.
- The backend is already deployed.

To run against the **Local Emulators**:
```bash
npm run demo:start
```

### 3. Database & Secrets
**Seeding the Database:**
```bash
cd firebase/functions && npm run seed
```
*(This works for both local and cloud environments automatically)*

**Managing Secrets:**
The Gemini API key is stored in Firebase Secret Manager. To update it:
```bash
firebase functions:secrets:set GEMINI_API_KEY
```

---

## 🎬 Demo Scenarios

### Scenario 1: The Happy Path
1. **Customer**: On the Chat screen, type: *"My AC is leaking water and needs fixing urgently!"*
2. **Customer**: Select a provider from the AI-generated list and tap **Book Now**.
3. **Provider**: The Provider app receives an instant request. Tap **Accept Job** → **Start Travel** → **Complete Job**.
4. **Customer**: Watch the Tracking screen update in real-time.

### Scenario 2: The Agentic Fallback (Reassignment)
1. **Customer**: Create a new booking request.
2. **Provider**: When the request arrives, tap **Decline**.
3. **Observe**: The Orchestrator intercepts the decline, invokes the Conflict Resolution Agent, excludes the declined provider, and instantly reassigns the job to the next highest-ranked technician. The customer's UI seamlessly transitions to *Reassigning Provider...* and then restores.

---

## 🗺️ Geospatial Maps & Geolocation Setup

PocketFix integrates **real interactive maps**, live route tracking, and custom service circles powered by **`react-native-maps`** and **`expo-location`**.

### Easiest Expo Integration & Free-Tier Optimization
- **Zero Configuration & Billing Risk:** In development (via Expo Go), maps automatically fall back to **Apple Maps (iOS)** and **Google Maps (Android)** natively using **zero-cost, keyless SDK bindings**.
- **No Cost Reverse Geocoding & Routing:** To avoid external API costs, the app includes a high-performance local reverse geocoder optimized for Karachi DHA sectors and a mathematically interpolated driving route generator.
- **Environment Variable Binding:** For production standalone builds, simply inject your Google Maps API Key:
  ```bash
  EXPO_PUBLIC_GOOGLE_MAPS_API_KEY=your_key_here
  ```

### Live Synchronized Simulation (Firestore-Driven)
For live demonstrations, the provider's movement en route to the customer is **fully Firestore-driven**:
- Progress updates are written directly to `bookings/{bookingId}/providerLocation` at regular intervals.
- Both the Customer and Provider apps listen to the exact same Firestore state, animating the provider marker along the generated polyline in perfect synchronization.

---

## 🔒 Assumptions, Limitations & Privacy
- **Mock Infrastructure:** SMS, payment gateways, and native push notifications are simulated via Firestore triggers.
- **Location Permission fallback:** If location permissions are denied, the system seamlessly falls back to central Karachi DHA coordinates to ensure zero-risk demo continuity.
- **Privacy Note:** No real PII (Personally Identifiable Information) is used. All data are synthetic, mock values.

---
*Built with ❤️ for the Google Agentic Framework Hackathon*
