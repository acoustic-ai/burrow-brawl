# Shipping Burrow Brawl — Global Web, Android & iOS Launch Checklist

Everything in `/home/antigravity/burrow-brawl/` is ready to deploy. Follow these 3 steps to go live worldwide:

---

## Step 1: Deploy the Global 1v1 Multiplayer Server (2 minutes)

Your server has **zero npm dependencies** and serves both the **WebSocket match engine** and the **HTML5 Landscape Web App** (22 distinct maps across 7 biomes, 10 EDM songs, Quick Match, Friend Invite Links, and Play Again).

### Option A — Fly.io (Recommended for low-latency WebSockets)
```bash
fly auth login
fly launch --copy-config --name burrow-brawl
fly deploy
```
Your game is immediately live worldwide at `https://burrow-brawl.fly.dev` (and WebSocket `wss://burrow-brawl.fly.dev`).

### Option B — Render / Railway
Push this folder to GitHub, connect the repo in Render (`render.yaml` is preconfigured) or Railway (auto-detects `Dockerfile`), and click **Deploy**.

---

## Step 2: Ship to Google Play (Android)

1. Open `client-godot/project.godot` in **Godot 4.3+**.
2. Set `NetworkClient.server_url` in `client-godot/scripts/NetworkClient.gd` to your deployed `wss://...` URL.
3. Install **Godot Android Export Templates** + **GodotGooglePlayBilling** & **AdMob** Android plugins.
4. In **Google Play Console** (\$25 one-time fee):
   - Create app **Burrow Brawl** (Free, Contains Ads, Offers In-App Purchases).
   - Create Non-Consumable In-App Product:
     - **Product ID:** `burrow_brawl_pro_pack`
     - **Price:** **\$3.99** (Remove Ads + Unlock 16 Pro Maps)
5. Export signed **Android App Bundle (`.aab`)** in Landscape mode and publish to **Internal Testing → Production**.

---

## Step 3: Ship to App Store / TestFlight (iOS)

1. In **App Store Connect** (\$99/yr Apple Developer account):
   - Create app **Burrow Brawl** (Free, Contains Ads, In-App Purchases).
   - Create Non-Consumable In-App Purchase:
     - **Product ID:** `burrow_brawl_pro_pack`
     - **Price Tier:** **\$3.99** (Remove Ads + Unlock 16 Pro Maps)
2. In Godot 4: *Project → Export → iOS* → Export Xcode project (Landscape locked).
3. Open in Xcode, sign with your Apple Developer Team ID, **Archive → Upload to TestFlight**, test on real iPhones, and submit for App Store review.
