# Shipping Burrow Brawl — Global Web, Google Play (Android) & App Store (iOS)

Your repo now includes a **production Capacitor Android project (`mobile-capacitor/`)** targeting **Android 16 (API 36)** with official **Google Play Billing** (with mandatory purchase acknowledgment), **Google AdMob + UMP GDPR consent**, **full-screen immersive landscape**, **offline Solo AI**, and all **22 maps + 10 EDM songs**.

---

## Step 1: Deploy the Live 1v1 Multiplayer Server (2 minutes)

Your zero-dependency Node.js server serves the WebSocket 1v1 engine, installable Web/PWA client, `/privacy.html`, and `/support.html`.

### Option A — Render (1-Click from GitHub)
1. Go to Render → **New Blueprint** → select `acoustic-ai/burrow-brawl` (`render.yaml` is preconfigured) → **Deploy**.
2. Copy your live URL (e.g., `https://burrow-brawl.onrender.com`).

### Option B — Fly.io (Lowest WebSocket Latency)
```bash
fly auth login
fly launch --copy-config --name burrow-brawl
fly deploy
```

---

## Step 2: Plug In Your Live URL, AdMob IDs & Support Email (2 minutes)

Only **3 small places** need your personal info before Production launch:
1. **`client-web/config.js`**:
   - Set `nativeServerWsUrl` to your deployed `wss://<your-domain>` URL.
   - Replace `admobAndroidInterstitialId` (and iOS ID) with your real AdMob Interstitial Ad Unit ID, and set `admobTestMode: false`.
2. **`mobile-capacitor/android/app/src/main/res/values/strings.xml`**:
   - Replace `admob_app_id` (`ca-app-pub-3940256099942544~3347511713`) with your real AdMob App ID.
3. **`client-web/privacy.html` & `client-web/support.html`**:
   - Replace `support@burrowbrawl.app` with your real monitored support email.

---

## Step 3: Build & Upload Signed Android `.aab` to Google Play

### 1. Create Your Release Signing Keystore (Once — Back It Up Safely!)
```bash
keytool -genkey -v -keystore burrow-brawl-release.keystore \
  -alias burrowbrawl -keyalg RSA -keysize 2048 -validity 10000
```

### 2. Sync & Build the Signed Release App Bundle (`.aab`)
```bash
cd mobile-capacitor
npm install
npx cap sync android
BURROW_KEYSTORE_PATH="$(pwd)/../burrow-brawl-release.keystore" \
BURROW_KEYSTORE_PASSWORD="YOUR_STORE_PASSWORD" \
BURROW_KEY_ALIAS="burrowbrawl" \
BURROW_KEY_PASSWORD="YOUR_KEY_PASSWORD" \
npm run build:aab
```
Your signed Play Store bundle is created at:
`mobile-capacitor/android/app/build/outputs/bundle/release/app-release.aab`

### 3. Upload to Google Play Console
1. Upload `app-release.aab` to the **Closed testing** track (required for new personal developer accounts: **12+ opted-in testers for 14 continuous days** — invite 16–20 so dropouts don't reset the clock!).
2. Upload artwork & screenshots from `store/` (`android-play-icon-512.png`, `google-play-feature-1024x500.png`, `store/screenshots/*.png`) and paste metadata from `store/STORE_LISTING.md`.
3. Under **Monetize → Products → In-app products**, create Non-Consumable SKU:
   - **Product ID:** `burrow_brawl_pro_pack`
   - **Price:** `$3.99` (Remove Ads + Unlock 16 Pro Maps)
4. Set Privacy Policy URL to `https://<your-domain>/privacy.html` and declare Ads = Yes (AdMob Device ID).

---

## Step 4: Ship to iOS (App Store / TestFlight — Requires Mac + Xcode)
```bash
cd mobile-capacitor
npm install @capacitor/ios@^8.0.0
npx cap add ios
npx cap sync ios
npx cap open ios
```
In Xcode: enable **In-App Purchase** capability, set your Apple Developer Team ID, select Landscape Left & Right orientations, **Product → Archive → Distribute App → App Store Connect / TestFlight**, and attach the same `burrow_brawl_pro_pack` (`$3.99`) IAP.
