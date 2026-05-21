# PocketFix Mobile — React Native Expo Client client ✦

This is the official mobile application frontend for **PocketFix**, designed with React Native, Expo SDK 54, NativeWind (TailwindCSS), and TypeScript.

---

## 🔒 Google Cloud Platform (GCP) Security & API Safety

To ensure production security and prevent API quota abuse/unauthorized billing, the Google Maps API key MUST be strictly protected on the Google Cloud Console.

### 1. Key Restrictions (Critical)
Always restrict the API key generated for production before releasing the APK/AAB:

* **Application Restrictions**:
  * Select **Android apps**.
  * Add an item under **Website/App restrictions**:
    * **Package name**: `com.pocketfix.app`
    * **SHA-1 fingerprint**: (Generate from your signing keystore or copy from the Expo/Google Play Developer Console).

* **API Restrictions**:
  * Restrict the key to only call necessary services. Under **API restrictions**, select **Restrict key** and enable:
    * `Maps SDK for Android` (Core mapping rendering)
    * `Geocoding API` (Converting addresses to/from coordinates)
    * `Places API` (Location autocompletion and searching)

### 2. Environment Configuration
The application leverages dynamic, environment-based configuration. Never commit or hardcode the production API key directly inside standard component files.

* **Configuration File**: `mobile/.env` (This is ignored by Git in `.gitignore`)
  ```env
  EXPO_PUBLIC_GOOGLE_MAPS_API_KEY=AIzaSyBnwOgOuDu3G8za2pd5YX5A5n_989sdreA
  ```
* **Example Configuration**: `mobile/.env.example`
  ```env
  EXPO_PUBLIC_GOOGLE_MAPS_API_KEY=
  ```

---

## 🛠️ Tech Stack & Dependencies

* **Core**: React Native (Expo SDK 54) & TypeScript
* **Styling**: NativeWind (Tailwind CSS v3)
* **Maps & Location**: `react-native-maps` & `expo-location`
* **Database & Auth**: Cloud Firestore, Firebase Auth, and live backend APIs

---

## ⚡ Production Verification & Quality Checks

### 1. TypeScript Validation
Ensure 0 compilation errors across the code:
```bash
npx tsc --noEmit
```

### 2. Compatibility & Build Audits
Validate package lock state, duplicate native libraries, and Expo SDK compatibility:
```bash
npx expo-doctor
```

### 3. Build Production APK / AAB
We use EAS Build to compile APKs for developer preview and AABs for Google Play Store release:

* **Internal / Preview APK (Hackathon Demo)**:
  ```bash
  eas build -p android --profile preview
  ```
* **Production Google Play Store AAB**:
  ```bash
  eas build -p android --profile production
  ```
