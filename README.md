# Burrow Brawl — 2-Player Competitive Landscape Game (HTML5 + Godot 4 Android/iOS)

A real-time 1v1 Lemmings-inspired mobile strategy game in **full-screen landscape (`640 × 320`)** where two players guide **100 critters each** across **22 wildly asymmetric destructible maps** spanning **7 biomes** using **5 tools (×5 charges each)** — 3 shared tools (**Directional Dig**, **Stairs**, **Bomb**) and **2 randomly dealt secret tools** hidden from the opponent (including the wind-curved **Mortar Lob Bomb**, **Hidden Mine**, **Freeze**, **Spring**, **Blocker**, and **Parachute**) — paired with a **10-track switchable EDM jukebox**.

## Project Structure

```text
burrow-brawl/
├── shared/
│   ├── protocol.json      # Canonical WebSocket protocol v2 (HTML5 + Godot 4 + Server)
│   ├── generate_maps.mjs  # Generates 22 distinct 640×320 landscape maps (6 Free + 16 Pro)
│   ├── maps.json          # Generated map definitions across 7 biomes
│   ├── maps.mjs           # Terrain builder (polygons, tunnel carves, granite rocks, biome hazards)
│   └── sim.mjs            # Authoritative 640×320 landscape simulation core
├── server/
│   ├── package.json       # Node.js 20+ zero-dependency package
│   ├── ws_lite.mjs        # RFC 6455 WebSocket server helper
│   └── server.mjs         # Authoritative 1v1 server (Quick Match, Friend Rooms, Play Again, Pro Paywall, Anti-Cheat)
├── client-web/
│   ├── audio.js           # 10-track Web Audio EDM jukebox + layered SFX engine
│   ├── maps.json          # Synced 22-map dataset
│   └── index.html         # Full-screen landscape HTML5 2-player online client
└── client-godot/          # Godot 4.3+ landscape project ready for Android & iOS export
    ├── project.godot
    ├── data/maps.json
    ├── scenes/Main.tscn
    └── scripts/
        ├── NetworkClient.gd
        ├── MonetizationManager.gd
        ├── ArenaRenderer.gd
        └── Main.gd
```

## 1. Run the Authoritative 2-Player Server (Zero Dependencies)

```bash
cd server
node server.mjs
```

- Opens on `http://localhost:8080` (configurable via `PORT=8080`).
- Open `http://<YOUR-LAN-IP>:8080` on **two phones** (or two browser tabs) to play live 1v1 via **Global Quick Match**, a **4-letter Friend Room Code** (or shareable `?join=CODE` link), or **Solo Practice vs AI**, with instant **Play Again** rematches.
- **Anti-cheat secret protection:** `shared/sim.mjs` strictly filters every per-player WebSocket snapshot (`getSnapshotFor`) so a player's client **never** receives the opponent's unused secret tool IDs or un-triggered hidden mines.

## 2. Export to Android & iOS in Godot 4

1. Open `client-godot/project.godot` in **Godot 4.3+**.
2. Point the server URL field (or `NetworkClient.server_url`) at your deployed WebSocket server (`wss://your-server.fly.dev` or `ws://<LAN-IP>:8080`).
3. **Android:** Install Godot Export Templates → *Project → Export → Add Android* (Landscape orientation is already set in `project.godot`) → Export `.apk` / `.aab` for Google Play Internal Testing.
4. **iOS:** *Project → Export → Add iOS* → Export Xcode project → Sign with your Apple Developer Team ID and upload to TestFlight.
