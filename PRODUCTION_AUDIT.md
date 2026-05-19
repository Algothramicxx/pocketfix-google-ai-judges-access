# PocketFix Production Deployment Audit & Completion Plan

## 1. Current State Summary
The PocketFix project has a robust, fully functioning logical architecture running locally. 
- **Expo App**: UI screens for Customer and Provider flows are built.
- **Firebase Local Emulator**: Uses a simulated project (`demo-pocketfix`).
- **Cloud Functions**: Contains complex, functional agentic workflows (Intent extraction, Geospatial matching, Reassignment).
- **Mock Infrastructure**: Uses mock OTP login and in-app Toast notifications instead of real FCM.

It is an excellent, stable prototype, but it is **not yet connected to a live cloud environment**.

## 2. Missing / Risk Items
| Severity | Item | Details |
| --- | --- | --- |
| **Blocker** | No Live Firebase Project | `.firebaserc` is missing; no production Firebase project is linked. |
| **Blocker** | Hardcoded Demo Config | `mobile/src/lib/firebase.ts` uses dummy config (`demo-api-key`). Must use env vars. |
| **High** | Gemini API Key Unsecured | `process.env.GEMINI_API_KEY` is expected in `functions/src/index.ts`, but no Google Cloud Secret Manager / `.env` is formally set up. |
| **High** | Expo `app.json` Incomplete | Lacks Android/iOS package IDs required for building standalone binaries. |
| **Medium** | Authentication Mocked | `LoginScreen.tsx` bypasses real Firebase Phone Auth. Real Auth requires Firebase console setup. |
| **Medium** | Missing Deploy Scripts | `firebase.json` lacks deployment targets, and NPM scripts are localized to emulator running. |

## 3. Required Environment Variables
To safely deploy, the following variables must be abstracted:

**Frontend (`mobile/.env`):**
*(Never hardcode these; use `expo-env` or standard `.env` injection)*
- `EXPO_PUBLIC_FIREBASE_API_KEY`
- `EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN`
- `EXPO_PUBLIC_FIREBASE_PROJECT_ID`
- `EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET`
- `EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
- `EXPO_PUBLIC_FIREBASE_APP_ID`

**Backend (Firebase Functions Secrets Manager):**
- `GEMINI_API_KEY`: Must be stored securely. Do NOT put this in the frontend `.env`.

## 4. Firebase Console Setup Checklist
To move from local-only to cloud-deployed, perform these actions in the Firebase Console:
1. [ ] **Create Project**: E.g., `pocketfix-prod`.
2. [ ] **Upgrade to Blaze Plan**: Required to deploy Node.js 18+ Cloud Functions making external API calls (Gemini).
3. [ ] **Enable Firestore**: Create a database in "Production Mode".
4. [ ] **Enable Firebase Auth**: Turn on "Phone" and "Anonymous" (for fallback testing).
5. [ ] **Register Apps**: Add a Web App (for Expo config keys), Android app, and iOS app. Download `google-services.json` and `GoogleService-Info.plist`.
6. [ ] **Enable Google APIs**: Enable the Gemini / Vertex AI API in the linked Google Cloud project.

## 5. Local Development Setup Plan (Current State)
If judges just want to run it locally (No deployment needed):
```bash
npm install
cd mobile && npm install
cd ../firebase/functions && npm install
cd ../../
export GEMINI_API_KEY="your-real-key-here" # Required for IntentAgent to work
npm run demo:start
npm run demo:init
```

## 6. Production/Cloud Deployment Plan (To Complete)
**Step 1: Link Project**
```bash
firebase login
firebase use --add pocketfix-prod
```
**Step 2: Secure Secrets**
```bash
firebase functions:secrets:set GEMINI_API_KEY
```
*(Update `index.ts` to use `defineSecret('GEMINI_API_KEY')` instead of `process.env`)*

**Step 3: Deploy Backend**
```bash
firebase deploy --only firestore:rules,firestore:indexes
firebase deploy --only functions
```

**Step 4: Configure Expo**
Update `mobile/src/lib/firebase.ts` to pull from `process.env.EXPO_PUBLIC_*` variables. Set these in a `.env` file or Vercel/EAS environment config.

**Step 5: Build App**
Use Expo Application Services (EAS):
```bash
eas build --profile preview --platform android
```

## 7. Security Fix Plan
- **Remove Hardcoded Keys**: Replace dummy keys in `firebase.ts` with Environment Variables.
- **Functions Secrets**: Transition from `process.env.GEMINI_API_KEY` to Firebase Secret Manager `defineSecret`.
- **Firestore Rules**: Current `firestore.rules` are well-structured (using `isAuthenticated()` and `isOwner()`), but ensure `agentTraces` collection stays strictly `allow read: if isAuthenticated(); allow write: if false;` to prevent spoofing.

## 8. Code Changes Needed
1. `mobile/src/lib/firebase.ts`: Rewrite to use `EXPO_PUBLIC_FIREBASE_*`.
2. `firebase/functions/src/index.ts`: Import and configure `defineSecret('GEMINI_API_KEY')`.
3. `mobile/app.json`: Add `android.package` and `ios.bundleIdentifier`.
4. `mobile/.env.example`: Create template for developer handover.

## 9. Testing Checklist
- [ ] **Auth**: Can a user log in with a real Phone OTP?
- [ ] **Intent**: Does the Cloud Function securely retrieve the Gemini secret and return JSON?
- [ ] **Emulator Bypass**: If `__DEV__` is false, does the app hit the live Firestore database?
- [ ] **Rules**: Can a customer maliciously write to `agentTraces`? (Should fail).

## 10. Final Completion Roadmap
- **Phase 1: Configuration**: Create live Firebase project and populate `mobile/.env`.
- **Phase 2: Secrets**: Inject `GEMINI_API_KEY` into Firebase Secret Manager.
- **Phase 3: Deployment**: Run `firebase deploy` for Functions, Rules, and Indexes.
- **Phase 4: Mobile Updates**: Refactor `firebase.ts` and `app.json` for live connection.
- **Phase 5: Real Auth**: Replace `LoginScreen.tsx` dummy buttons with actual `signInWithPhoneNumber`.
- **Phase 6: EAS Build**: Generate APKs/IPAs for judges to test on physical devices.
