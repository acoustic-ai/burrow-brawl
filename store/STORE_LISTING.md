# Burrow Brawl — Google Play & Apple App Store Submission Pack

Copy-paste every field directly into **Google Play Console** and **App Store Connect**.

---

## 1. Ready-to-Upload Store Artwork (in `store/`)

| Store Requirement | File | Dimensions |
|---|---|---|
| **Apple App Store Icon** | `store/ios-app-icon-1024.png` | `1024 × 1024` RGB PNG (no alpha) |
| **Google Play App Icon** | `store/android-play-icon-512.png` | `512 × 512` PNG |
| **Google Play Feature Graphic** | `store/google-play-feature-1024x500.png` | `1024 × 500` PNG |
| **Godot & PWA Icons** | `client-godot/icon.png`, `client-web/icon-192.png`, `client-web/icon-512.png` | `512 × 512` & `192 × 192` |

---

## 2. Copy-Paste Store Listing Metadata

- **App Name:** `Burrow Brawl`
- **App Store Subtitle (30 chars max):** `1v1 Cavern Dig & Sabotage!`
- **Google Play Short Description (80 chars max):**
  `100 vs 100 critters! Dig, build & lob wind-curved bombs across 22 arenas!`
- **Category:** Games → Strategy (Secondary: Action / Puzzle)
- **Bundle ID / Package Name:** `com.burrowbrawl.app`
- **Age Rating:** `4+` (iOS) / `Everyone` (Google Play) — Mild cartoon fantasy violence, no chat, no personal accounts.
- **Privacy Policy URL:** `https://<YOUR-DEPLOYED-DOMAIN>/privacy.html` *(already built & served automatically!)*
- **Support URL:** `https://<YOUR-DEPLOYED-DOMAIN>/support.html` *(already built & served automatically!)*

### Full Description (Copy-Paste)
> **100 Mosskins vs. 100 Embers — Real-Time 1v1 Mobile Strategy!**
>
> Burrow Brawl turns classic tunnel-digging action into a fast, explosive 3-minute head-to-head duel! Guide your swarm of 100 critters across wildly asymmetric destructible arenas and get more into your opponent's goal gate before time runs out.
>
> **DIG, BUILD & SABOTAGE WITH 5 TOOLS (×5 CHARGES EACH)**
> • **Directional Dig:** Drag in ANY direction to carve custom tunnels — watch out for hard underground Granite Rock that blocks diggers!
> • **Stair Builder:** Bridge chasms, scale cliffs, and bypass hazards.
> • **Bomb:** Shatter underground granite rock, enemy bridges, and rival critters.
> • **2 Hidden Secret Tools:** Randomly dealt every match and hidden from your opponent until you strike! Lob wind-curved **Mortar Bombs**, plant invisible **Mines**, drop **Freeze** blasts, place **Springs**, set **Blockers**, or glide on the **Wind** with **Parachutes**.
>
> **22 WILDLY DISTINCT LANDSCAPE ARENAS ACROSS 7 BIOMES**
> Battle across Meadow ridges, subterranean Desert ant-farms, erupting Volcano calderas, windswept Glacier archipelagos, Jungle canopy bridges, Amethyst crystal caverns, and Neon Cyber fortresses — each with unique geometry, weather, hazards, and wind physics.
>
> **PLAY ANYONE WORLDWIDE OR INVITE A FRIEND**
> • **Global Quick Match:** Jump straight into a live 1v1 match against players worldwide.
> • **Invite a Friend:** Share a 4-letter Room Code or link — and if the host owns Pro, friends play all 16 Pro Maps in that room for free!
> • **10 Switchable EDM Tracks:** High-energy procedural EDM soundtrack that ramps up in the final 30-second clutch!
> • **Play Again Rematch:** Instant rematch with automatic side swap and map rotation.
>
> **FAIR FREE-TO-PLAY — ZERO PAY-TO-WIN**
> Play 6 arenas free with occasional between-match ads, or upgrade once with **Burrow Brawl PRO ($3.99)** to permanently remove all ads and unlock all 16 Pro Maps (22 total).

### App Store Keywords (100 chars max)
`lemmings,1v1,strategy,dig,worms,multiplayer,puzzle,critters,bomb,retro,pvp,burrow,arcade,landscape`

---

## 3. In-App Purchase Setup (Exact SKU Required in BOTH Stores)

Create **1 Non-Consumable In-App Product** in both Google Play Console & App Store Connect:
- **Product ID / SKU:** `burrow_brawl_pro_pack`
- **Reference Name:** `Burrow Brawl PRO (Remove Ads + 16 Pro Maps)`
- **Type:** Non-Consumable (One-time purchase)
- **Price:** `$3.99` USD (App Store Tier 4 / Google Play `$3.99`)
- **Review Screenshot:** Screenshot of the `👑 Burrow Brawl PRO` upgrade modal.

---

## 4. App Privacy / Data Safety Questionnaire Answers

- **Do you collect user accounts or personal info?** No.
- **Third-Party Advertising (Google AdMob):**
  - Data collected: **Device ID** (IDFA/AAID) & **Advertising Data** — *Not linked to user identity*, used for *Third-Party Advertising*.
  - Enable Apple's App Tracking Transparency (`NSUserTrackingUsageDescription`) if using personalized AdMob ads, OR configure AdMob in **Non-Personalized Ads (NPA)** mode to skip ATT prompts cleanly.
- **No chat / no UGC / no location / no contacts.**

---

## 5. Exact Launch Steps (In Order)

1. **Deploy the Live Server (2 min):**
   - Connect GitHub & deploy to **Fly.io** (`fly launch --copy-config --name burrow-brawl && fly deploy`) or **Render** (`render.yaml`).
   - Verify `https://<your-domain>/health`, `/privacy.html`, `/support.html`, and `/manifest.json` all return `200 OK`.
   - Paste your `wss://<your-domain>` URL into `client-godot/scripts/NetworkClient.gd` (`server_url`).
2. **Export & Upload Android (`.aab`) to Google Play Console ($25 one-time fee):**
   - Open `client-godot/project.godot` in **Godot 4.3+** (install Android Export Templates + `GodotGooglePlayBilling` + `AdMob` plugins; paste your real AdMob IDs in `client-godot/scripts/MonetizationManager.gd`).
   - *Project → Export → Android (Google Play AAB)* (already preconfigured in `client-godot/export_presets.cfg`!).
   - Upload `builds/android/burrow-brawl-release.aab` to **Google Play Console → Closed Testing → Production**, upload icons/feature graphic from `store/`, paste metadata above, and submit!
3. **Export & Upload iOS to App Store Connect ($99/yr Apple Developer account, requires Mac + Xcode):**
   - In **Godot 4.3+** on macOS: *Project → Export → iOS (App Store & TestFlight)* (enter your Apple Team ID in the preconfigured preset).
   - Open `builds/ios/BurrowBrawl.xcodeproj` in **Xcode**, enable **In-App Purchase** capability, **Product → Archive → Distribute App → App Store Connect / TestFlight**.
   - Upload `store/ios-app-icon-1024.png`, landscape gameplay screenshots, paste metadata above, attach the `burrow_brawl_pro_pack` IAP, and click **Submit for Review**!
