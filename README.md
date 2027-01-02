# 🏍️ Tron Lazer Bike — 3D Light-Cycle Racing App

<div align="center">

[![Android APK](https://img.shields.io/badge/Android-APK%20Ready-3DDC84?style=flat-square&logo=android&logoColor=white)](./Tron-Lazer-Bike.apk)
[![Capacitor](https://img.shields.io/badge/Capacitor-Android%20%26%20Mobile-119EFF?style=flat-square&logo=capacitor&logoColor=white)](./capacitor.config.json)
[![Three.js](https://img.shields.io/badge/Three.js-0.188%20WebGL-000000?style=flat-square&logo=three.js&logoColor=white)](./index.html)
[![Electron](https://img.shields.io/badge/Electron-Windows%20Desktop-47848F?style=flat-square&logo=electron&logoColor=white)](./main.js)
[![UI Gallery](https://img.shields.io/badge/UI%20Preview-18%20Screens-53EEFF?style=flat-square)](./preview.html)
[![Audio Preview](https://img.shields.io/badge/Audio%20Preview-18%20Synth%20SFX-FFA35F?style=flat-square)](./audio-preview.html)

A 3D light-cycle arena racing game built with Three.js, WebGL, and real-time synthesized Web Audio — packaged as an **Android APK** (`Tron-Lazer-Bike.apk`) and **Windows Electron desktop app**. Features a *Tron: Legacy*-inspired Grid intro & loader, **Frost Circuit** glass UI, 3D Garage customization, solo & 4-player **Teams / Free-for-all** multiplayer (Online, zero-internet Local Wi-Fi hotspot with QR pairing, and Same-device play), AI bots, and explosive victory celebrations.

<br/>

| Grid Intro & Loader | Main Menu | Live Race Arena |
| :---: | :---: | :---: |
| <img src="./preview-images/00-intro-loading.png" alt="Tron Lazer Bike Grid Intro" width="280" /> | <img src="./preview-images/01-main-menu.png" alt="Tron Lazer Bike Main Menu" width="280" /> | <img src="./preview-images/08-gameplay.png" alt="Tron Lazer Bike Live Gameplay" width="280" /> |

</div>

---

## 📸 Mobile UI Previews (`915 × 412` Landscape)

| Play Menu | Multiplayer Menu | Online Setup | Online Team Lobby |
| :---: | :---: | :---: | :---: |
| <img src="./preview-images/02-play-menu.png" width="100%" alt="Play Menu" /> | <img src="./preview-images/03-multiplayer-menu.png" width="100%" alt="Multiplayer Menu" /> | <img src="./preview-images/10-online-setup.png" width="100%" alt="Online Setup" /> | <img src="./preview-images/11-online-lobby.png" width="100%" alt="Online Team Lobby" /> |
| **Arenas & Solo Modes** | **Online / Wi-Fi / Same Device** | **Name & Host / Join** | **Room Code, Teams & Bots** |

| Local Wi-Fi Entry | Local Lobby & Bots | QR Code Pairing | Free-for-All Lobby |
| :---: | :---: | :---: | :---: |
| <img src="./preview-images/04-multiplayer-connect.png" width="100%" alt="Local Wi-Fi Entry" /> | <img src="./preview-images/12-local-lobby-bots.png" width="100%" alt="Local Lobby and Bots" /> | <img src="./preview-images/13-qr-invite.png" width="100%" alt="QR Code Pairing" /> | <img src="./preview-images/14-lobby-ffa.png" width="100%" alt="Free-for-All Lobby" /> |
| **Offline Hotspot Host/Join** | **Invite Friends or `+ Bot`** | **Scan QR (Zero Internet)** | **4-Player Lobby & Wins** |

| Garage — Bikes | Garage — Characters | Records & Stats | Settings |
| :---: | :---: | :---: | :---: |
| <img src="./preview-images/05-garage.png" width="100%" alt="Garage Bikes" /> | <img src="./preview-images/16-garage-character.png" width="100%" alt="Garage Characters" /> | <img src="./preview-images/06-records.png" width="100%" alt="Records and Stats" /> | <img src="./preview-images/07-settings.png" width="100%" alt="Settings" /> |
| **Pulse / Vector / Orbit** | **Nova / Atlas / Vega** | **Races, Wins & Best Time** | **Sound, Graphics & Camera** |

| 4-Player Team Race | Pause Menu | Victory Celebration |
| :---: | :---: | :---: |
| <img src="./preview-images/15-gameplay-multiplayer.png" width="100%" alt="4-Player Team Race" /> | <img src="./preview-images/09-pause-menu.png" width="100%" alt="Pause Menu" /> | <img src="./preview-images/17-victory-celebration.png" width="100%" alt="Victory Celebration" /> |
| **2v2 HUD & 4-Bike Radar** | **Mid-Race Audio & Graphics** | **Victory Lap & Match Results** |

> Open [`preview.html`](./preview.html) locally in any browser for the full interactive 18-screen gallery with category filters and fullscreen arrow-key lightbox navigation.
> Open [`audio-preview.html`](./audio-preview.html) to audition all **18 synthesized Web Audio sounds** (4 interactive engine/ambience loops + 14 one-shot SFX).

---

## ✨ Features

- 🎬 ***Tron: Legacy*-Inspired Grid Intro & Real Loader**: Procedural 60 fps Canvas 2D circuit traces, speed-tunnel light ribs, digital city skyline, stepped perspective floor tiles, custom double-line hollow SVG `TRON` wordmark with glass floor reflection, and a real progress bar that warms up the 3D engine and bike models before entering the menu.
- 🧊 **Frost Circuit Glass UI**: Translucent glass surfaces, glowing cyan hairline edges, responsive phone-landscape layout, and clean touch-first design (no keyboard shortcut clutter on phones).
- 🏍️ **Two 3D Arenas**: **Nightfall** (open single-level arena) and **Skybridge** (multi-level ramps and jumps) with crisp floor reflections, subtle dark moody stadium stands, and real-time shadows.
- 🎮 **Solo & Practice Modes**: Race against AI rivals or practice jumps, turns, and nitro boost freely.
- 🌐 **3 Multiplayer Modes (Up to 4 Players)**:
  - **Online**: 6-digit room codes via PeerJS & WebRTC (no login required).
  - **Local Wi-Fi**: Completely **offline** peer-to-peer play over a phone hotspot or local Wi-Fi using built-in **QR code scanning** (or copyable text codes).
  - **Same Device**: 2-player split controls on one screen (touch pads on each side or dual keyboard controls).
  - **Lobby Controls**: Add/remove AI bots (`Blaze`, `Raze`, `Comet`), rearrange players across slots, switch between **Teams (2v2)** and **Free-for-all**, and pick arenas.
- 🛠️ **Interactive 3D Garage**: Swipe/drag to spin your light cycle (**Pulse**, **Vector**, **Orbit**) and rider (**Nova**, **Atlas**, **Vega**) 360° with a close-up toggle and custom player name saved locally.
- 🔊 **100% Procedural Web Audio Engine**: Zero external audio files — real-time dual-sawtooth engines with Doppler stereo panning, arena crowd ambience, nitro jet roar, countdown chords, jump/land/scrape/crash effects, win/lose fanfares, and celebration fireworks.
- 📊 **Career Records & Graphics Presets**: Persistent local stats (`Races`, `Wins`, `Win rate`, `Longest race`), `Off`/`Low`/`Medium`/`High` audio, and locked `Performance`/`Balanced`/`High` graphics presets so mobile GPUs never silently degrade `High` to blurry low-res.
- 📦 **Custom App Icon & Dark Launch Screen**: Full-bleed adaptive Android launcher icons (`mdpi`–`xxxhdpi`) and `#01040a` native launch background with zero white flash.

---

## 🧭 Menus & Controls

| Area | Screen | Capabilities |
| :--- | :--- | :--- |
| **Startup** | **Grid Intro & Loader** | Animated Tron grid, custom SVG wordmark, real 3D model warmup, tap to enter |
| **Home** | **Main Menu** | Quick-launch `RACE` / `MULTIPLAYER`, top bar (`Garage`, `Records`, `Settings`, `Exit`), profile pill |
| **Solo** | **Play Menu** | Pick `Nightfall` or `Skybridge`, launch `Race a rival` or `Practice alone` |
| **Multiplayer** | **Multiplayer Hub** | Choose `Online`, `Local Wi-Fi` (offline hotspot), or `Same device` |
| **Multiplayer** | **Room Lobbies & QR** | 6-digit room code copy, QR invite/scan, `+ Bot` / `Remove`, `Move`, `Teams` / `Free-for-all`, `Start race` |
| **Customize** | **3D Garage** | Player name, 3 bikes & 3 characters, 360° swipe/drag rotation, close-up view |
| **Progress** | **Records & Settings** | Lifetime stats, Sound, Graphics (`Performance` / `Balanced` / `High`), Starting camera, Intro toggle |
| **In-Game** | **Race / Pause / Results** | HUD, live radar, team roster, pause menu, derez crash explosion & victory celebration |

**Controls:**
- **Phone APK (Touch)**: Bottom-left circular **`<`** / **`>`** steering pads · Bottom-right **`Jump`** & **`Nitro`** gauge buttons · Top-left **Pause** & **Camera** icons.
- **Desktop (Keyboard)**: `A`/`D` or `←`/`→` Steer · `W`/`↑` Nitro · `Space` Jump · `C` Camera · `P`/`Esc` Pause · `M` Mute · `F11` Fullscreen (Electron app).

---

## 🚀 How to Run & Build

### Option 1: Install on Android Phone (Easiest)
Download [`Tron-Lazer-Bike.apk`](./Tron-Lazer-Bike.apk) directly from this repository, open it on your Android phone (Android 8.0+), allow install from unknown sources if prompted, and play!

### Option 2: Run as Desktop App (Electron)
```bash
npm install
npm start
```
To package a Windows `.exe` into `dist/`:
```bash
npm run pack
```

### Option 3: Open Directly in a Browser
Simply open [`index.html`](./index.html) in Chrome, Edge, or any modern WebGL browser.

### Option 4: Rebuild the Android APK
Prerequisites: Node.js, Java 21+ (or Android Studio JBR), and Android SDK (`platform 36`, `build-tools 36.0.0`).
```bash
npm run android:sync
cd android
gradlew.bat clean assembleDebug
```
The compiled APK is output to `android/app/build/outputs/apk/debug/app-debug.apk`.

### Optional: Online Multiplayer Across 4G/5G Networks
**Local Wi-Fi** (phone hotspot) works completely offline with zero configuration. **Online** room codes use the public PeerJS server (`0.peerjs.com`) and Google STUN by default — for guaranteed connections across strict carrier NATs (4G/5G), add your own TURN relay credentials to [`tron-network.js`](./tron-network.js) and rebuild the APK.

---

## 📁 Project Structure

```text
├── index.html              # Complete self-contained 3D game (Three.js, PeerJS, jsQR, Web Audio, Intro)
├── tron-ui.css             # Frost Circuit glass theme, mobile touch layout & Tron intro styles
├── tron-network.js         # Optional WebRTC STUN/TURN configuration for Online multiplayer
├── main.js / preload.js    # Electron desktop shell (window, F11 fullscreen, Exit bridge)
├── capacitor.config.json   # Capacitor Android configuration (com.soorajstudio.tronlazerbike)
├── android/                # Native Android project (sensorLandscape, immersive fullscreen, icons)
├── assets/                 # Master app icons (icon.png 512×512, icon.ico)
├── preview-images/         # All 18 mobile UI screenshots (915 × 412 landscape)
├── preview.html            # Standalone interactive 18-screen UI gallery
├── audio-preview.html      # Live Web Audio soundboard for all 18 synthesized game sounds
└── Tron-Lazer-Bike.apk     # Ready-to-install Android APK
```

---

## 📄 Notes

- **Local Wi-Fi Tip**: When hosting on a phone hotspot with mobile data off, tap **Stay connected** if Android warns that the Wi-Fi has no internet access.
- **Audio Preview**: See [`audio-preview.html`](./audio-preview.html) to test every loop and SFX without launching a race.
- **UI Preview**: See [`preview.html`](./preview.html) for the complete screen-by-screen walkthrough.
- Built by [Sooraj Studio](https://github.com/soorajstudio).
