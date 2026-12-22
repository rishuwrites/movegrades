# MoveGrades — Zero-Cost Launch, Deployment, Firebase & Ads Guide

This checklist takes **MoveGrades** (configured via `VITE_SITE_URL`, default `https://rishuwrites.github.io/movegrades` / `com.movegrades.app`) from local build to full public release with **$0 upfront** infrastructure cost.

---

## 1. Free Firebase Setup (Google + Email Auth & Cloud Firestore)

1. Go to [Firebase Console](https://console.firebase.google.com/) and create a free Spark-plan project (`movegrades`).
2. **Authentication → Sign-in method:**
   - Enable **Email/Password**.
   - Enable **Google** (set support email).
   - Under **Settings → Authorized domains**, add your active host (e.g. `rishuwrites.github.io` today, and your custom domain + `www.` subdomain once purchased), plus `localhost` (without protocol or port).
3. **Register Web App:**
   - Copy the Firebase config values into `.env` (see `.env.example`):
     - `VITE_FIREBASE_API_KEY`
     - `VITE_FIREBASE_AUTH_DOMAIN`
     - `VITE_FIREBASE_PROJECT_ID`
     - `VITE_FIREBASE_STORAGE_BUCKET`
     - `VITE_FIREBASE_MESSAGING_SENDER_ID`
     - `VITE_FIREBASE_APP_ID`
4. **Register Android App (`com.movegrades.app`):**
   - Get your release SHA-1 fingerprint from `android/movegrades-release.jks`:
     ```powershell
     & "C:\Program Files\Java\jdk-21\bin\keytool.exe" -list -v -keystore android\movegrades-release.jks -alias movegrades
     ```
   - Add the SHA-1 (and SHA-256) fingerprint in Firebase Project Settings → Android App, and download `google-services.json` into `android/app/google-services.json` if using native Google Sign-In.
5. **Cloud Firestore:**
   - Create a Firestore database in Production Mode and deploy `firestore.rules`:
     ```bash
     npx -y firebase-tools@latest deploy --only firestore:rules
     ```

---

## 2. Free Website Hosting (`dist/`)

MoveGrades requires **zero COOP/COEP headers** because it uses single-threaded Stockfish 19 WASM (`stockfish-19-lite-single.wasm`). Deploy `dist/` free on any static host:

- **Cloudflare Pages** (recommended — unlimited bandwidth):
  - Build command: `npm run build`
  - Output directory: `dist`
  - Connect your custom domain later via `VITE_SITE_URL` and `VITE_CUSTOM_DOMAIN`
- **Vercel / Netlify:**
  - Build command: `npm run build`
  - Output directory: `dist`
  - Add SPA fallback rewrite (`/* -> /index.html`).

---

## 3. Direct Android APK Distribution & In-App Updates

1. Upload the signed release APK (`movegrades-v1.0.0.apk` — **9.69 MB / 10,164,815 bytes**, SHA-256 `b6347e2a1b2f409cc8bcc1095e49922ccd9ad659f55548057e8c7f5cdd1640ea`) to **GitHub Releases** or **Cloudflare R2** (free tier).
2. Update `public/version.json` with the exact download URL, `version`, `versionCode`, and release `notes`:
   ```json
   {
     "version": "1.0.0",
     "versionCode": 1,
     "apkUrl": "https://github.com/<your-org>/movegrades/releases/download/v1.0.0/movegrades-v1.0.0.apk",
     "notes": "Initial public release"
   }
   ```
3. Redeploy `dist/` (and push `public/version.json` to `main`) so the update check URL and `/download` serve the live APK link. See `RELEASE.md` for the exact routine.
4. **CRITICAL KEYSTORE BACKUP:** Back up `android/movegrades-release.jks` and `android/keystore.properties` in a secure password manager/offline drive. Losing the keystore prevents installing future APK updates over existing installs.

---

## 4. Switching From Test Ads to Production Ads (Pre-Live Checklist)

Currently, MoveGrades uses official Google test ad unit IDs (`useTestAds: true`) and does **not** load live production ads.

Before switching `useTestAds` to `false`, complete **all** of these prerequisites:
1. **EU / UK / India Consent:** Implement a certified CMP / Google User Messaging Platform (UMP) consent dialog for EEA/UK/Switzerland (and India DPDP notice) **before** personalized ads or advertising IDs load.
2. **Domain & Verification Files:** Publish live `ads.txt` (AdSense) and `app-ads.txt` (AdMob) on your owned production domain with your real `pub-...` publisher ID.
3. **Google Play Data Safety Answers (if distributing via Play Store):** Declare every SDK enabled in the release APK (AdMob Advertising ID / diagnostics, Firebase Auth email/user ID when configured, Cloud Firestore synced user data, and note that PGNs stay local during Stockfish analysis).
4. **GPL-3.0 Licensing Decision:** Resolve Decision 1 in `DECISIONS.md` regarding bundling proprietary Google Mobile Ads SDK alongside Stockfish 19.

- **Web (Google AdSense):**
  1. Apply for AdSense once your custom domain is live and owned.
  2. Put your publisher ID and slot IDs in `.env`:
     - `VITE_ADSENSE_CLIENT=ca-pub-...`
     - `VITE_ADSENSE_SLOT_HOME=...`
     - `VITE_ADSENSE_SLOT_IMPORT=...`
     - `VITE_ADSENSE_SLOT_ARCHIVE=...`
     - `VITE_ADSENSE_SLOT_REVIEW=...`
  3. Update `public/ads.txt` (and `scripts/generate-site-meta.mjs`) with your `pub-...` ID and rebuild.
- **Android (Google AdMob):**
  1. Note: AdMob requires linking a published **Google Play Store** listing before serving real production Android ads cleanly.
  2. Update `androidProdIds` and set `useTestAds: false` in `src/config/ads.ts`.
  3. Replace the test `com.google.android.gms.ads.APPLICATION_ID` value in `android/app/src/main/AndroidManifest.xml` with your real AdMob App ID.
  4. Update `public/app-ads.txt` (and `scripts/generate-site-meta.mjs`) with your AdMob publisher ID.
