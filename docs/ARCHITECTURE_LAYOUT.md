# Lexi.AI Architecture Layout

This document outlines the structure designed to maintain a single core game codebase while seamlessly integrating with multiple publishing platforms.

## 1. Directory Structure

```text
lexi-ai/
├── src/
│   ├── app/                # UI Layer (Next.js 15 App Router)
│   ├── components/         # Game View & Interaction (Pure Components)
│   ├── lib/
│   │   ├── yandex-sdk.ts   # PLATFORM ADAPTER (The Bridge)
│   │   ├── levels.ts       # Core Game Data
│   │   └── audio-manager.ts # Core SFX Engine
│   └── ai/                 # Genkit Logic (Strategy & Hints)
├── scripts/                # PLATFORM DEPLOYMENT (Build Automation)
└── .env                    # Platform Selector
```

## 2. The Platform Adapter Pattern

We use an **Adapter Strategy** to prevent code forking.

### Implementation Logic:
- **Core Game**: Never references `window.YaGames` or `vkBridge` directly.
- **The Bridge (`yandex-sdk.ts`)**: Defines a unified interface (`IPlatformAdapter`) for scoring, stats, and initialization.
- **Switching**: To target a new platform, change `NEXT_PUBLIC_GAME_PLATFORM` in `.env`. The bridge automatically routes all calls to the correct SDK.

## 3. Platform Specifics

### Yandex Games
- Integrates `YaGames.init()`.
- Uses Cloud Saves for high scores.
- Syncs to Yandex Leaderboards.

### VK Mini Apps
- Integrates `vk-bridge`.
- Uses `VKWebAppStorageSet` for cross-device persistence.
- Displays the native Leaderboard Box.

### Sber Salute (Devices)
- Integrates `AssistantClient`.
- Implements `getState` for voice assistant context awareness.
- Sends achievement data to the Salute Scenario via `sendData`.

### Standalone Web
- Falls back to `localStorage` for all data.
- Standard browser environment.

## 4. Build Pipeline

The project uses static export (`output: 'export'`) in `next.config.ts`. This allows the same "build" to be packaged into platform-specific ZIPs via `scripts/build-multiplatform.sh`, ensuring that platform-specific environment variables are baked in at build time.
