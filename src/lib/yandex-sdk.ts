'use client';

/**
 * @fileOverview Refactored Platform Adapter for Lexi.AI.
 * 
 * Architecture:
 * 1. Interface (PlatformAdapter): Defines common game-to-platform operations.
 * 2. Strategies: Individual implementations for Yandex, VK, Sber, and Standalone.
 * 3. Context: The bridge that selects the active strategy based on environment.
 */

export interface PlayerStats {
  totalWordsFound: number;
  levelsCleared: number;
  hintsUsed: number;
  lastPlayed: number;
  totalSessions: number;
  longestWord: number;
}

type GamePlatform = 'standalone' | 'yandex' | 'vk' | 'sber';
const PLATFORM: GamePlatform = (process.env.NEXT_PUBLIC_GAME_PLATFORM as GamePlatform) || 'standalone';

const STATS_KEY = 'lexi_player_stats';
const HIGH_SCORE_KEY = 'lexi_high_score';

// --- Internal Platform Strategy Definitions ---

interface IPlatformAdapter {
  init(): Promise<any>;
  signalReady(): void;
  getLang(): string;
  updateStats(stats: PlayerStats): Promise<void>;
  syncHighScore(score: number): Promise<void>;
  reportScore(score: number): Promise<void>;
  fetchLeaderboard(limit: number): Promise<any>;
}

// 1. Yandex Games Implementation
const YandexStrategy: IPlatformAdapter = {
  async init() {
    await loadScript('https://yandex.ru/games/sdk/v2');
    const sdk = await (window as any).YaGames.init();
    const player = await sdk.getPlayer({ scopes: false });
    return { sdk, player };
  },
  signalReady() {
    if (activeSDK?.sdk?.features?.LoadingAPI) activeSDK.sdk.features.LoadingAPI.ready();
  },
  getLang() {
    return activeSDK?.sdk?.environment?.i18n?.lang === 'ru' ? 'ru' : 'en';
  },
  async updateStats(stats) {
    if (activeSDK?.player) activeSDK.player.setStats(stats);
  },
  async syncHighScore(score) {
    if (activeSDK?.player) activeSDK.player.setData({ highScore: score }, true);
  },
  async reportScore(score) {
    const lb = activeSDK?.sdk?.leaderboards || await activeSDK?.sdk?.getLeaderboards();
    if (lb) await lb.setLeaderboardScore('leaders', score);
  },
  async fetchLeaderboard(limit) {
    const lb = activeSDK?.sdk?.leaderboards || await activeSDK?.sdk?.getLeaderboards();
    return lb ? await lb.getLeaderboardEntries('leaders', { quantityTop: limit }) : { entries: [] };
  }
};

// 2. VK Mini Apps Implementation
const VKStrategy: IPlatformAdapter = {
  async init() {
    await loadScript('https://unpkg.com/@vkontakte/vk-bridge/dist/browser.min.js');
    const bridge = (window as any).vkBridge;
    await bridge.send('VKWebAppInit');
    return bridge;
  },
  signalReady() {},
  getLang() { return getBrowserLang(); },
  async updateStats(stats) {
    if (activeSDK) activeSDK.send('VKWebAppStorageSet', { key: STATS_KEY, value: JSON.stringify(stats) });
  },
  async syncHighScore() {},
  async reportScore(score) {
    if (activeSDK) activeSDK.send('VKWebAppShowLeaderBoardBox', { user_result: score });
  },
  async fetchLeaderboard() { return { entries: [] }; }
};

// 3. Sber Devices (Salute) Implementation
const SberStrategy: IPlatformAdapter = {
  async init() {
    await loadScript('https://smart-display.sberdevices.ru/assistant-client.js');
    const client = (window as any).AssistantClient.createAssistant({
      getState: () => ({
        stats: JSON.parse(localStorage.getItem(STATS_KEY) || '{}'),
        highScore: parseInt(localStorage.getItem(HIGH_SCORE_KEY) || '0')
      })
    });
    client.on('data', (event: any) => {
      console.log('[Sber Salute] Event Received:', event);
    });
    return client;
  },
  signalReady() {},
  getLang() { return 'ru'; },
  async updateStats(stats) {
    if (activeSDK) activeSDK.sendData({ action: 'update_stats', stats });
  },
  async syncHighScore(score) {
    if (activeSDK) activeSDK.sendData({ action: 'new_high_score', score });
  },
  async reportScore(score) {
    if (activeSDK) activeSDK.sendData({ action: 'report_score', score });
  },
  async fetchLeaderboard() { return { entries: [] }; }
};

// 4. Standalone Web Implementation
const StandaloneStrategy: IPlatformAdapter = {
  async init() { return null; },
  signalReady() {},
  getLang() { return getBrowserLang(); },
  async updateStats() {},
  async syncHighScore() {},
  async reportScore() {},
  async fetchLeaderboard() { return { entries: [] }; }
};

// --- Context Manager ---

let activeSDK: any = null;
const adapters: Record<GamePlatform, IPlatformAdapter> = {
  yandex: YandexStrategy,
  vk: VKStrategy,
  sber: SberStrategy,
  standalone: StandaloneStrategy
};

const currentAdapter = adapters[PLATFORM];

// --- Public API ---

export async function initYandexSDK(): Promise<any> {
  if (typeof window === 'undefined') return null;
  activeSDK = await currentAdapter.init();
  return activeSDK;
}

export function signalGameReady() { currentAdapter.signalReady(); }

export function getEnvironmentLanguage(): string { return currentAdapter.getLang(); }

export async function updatePlayerStats(newStats: Partial<PlayerStats>) {
  const current = await fetchPlayerStats() || {
    totalWordsFound: 0, levelsCleared: 0, hintsUsed: 0, 
    totalSessions: 0, longestWord: 0, lastPlayed: Date.now()
  };
  
  const updated = {
    ...current,
    totalWordsFound: current.totalWordsFound + (newStats.totalWordsFound || 0),
    levelsCleared: current.levelsCleared + (newStats.levelsCleared || 0),
    hintsUsed: current.hintsUsed + (newStats.hintsUsed || 0),
    totalSessions: current.totalSessions + (newStats.totalSessions || 0),
    longestWord: Math.max(current.longestWord, newStats.longestWord || 0),
    lastPlayed: Date.now()
  };

  localStorage.setItem(STATS_KEY, JSON.stringify(updated));
  await currentAdapter.updateStats(updated);
}

export async function fetchPlayerStats(): Promise<PlayerStats | null> {
  try {
    const saved = localStorage.getItem(STATS_KEY);
    return saved ? JSON.parse(saved) : null;
  } catch (e) { return null; }
}

export async function syncHighScoreToYandex(score: number) {
  localStorage.setItem(HIGH_SCORE_KEY, score.toString());
  await currentAdapter.syncHighScore(score);
}

export async function reportScoreToLeaderboard(score: number) {
  await currentAdapter.reportScore(score);
}

export async function fetchLeaderboardEntries(limit = 10) {
  return await currentAdapter.fetchLeaderboard(limit);
}

export function getPlayerInstance(): any {
  return activeSDK?.player || null;
}

// --- Utils ---

function loadScript(src: string): Promise<void> {
  return new Promise((resolve) => {
    if (typeof document === 'undefined' || document.querySelector(`script[src="${src}"]`)) return resolve();
    const script = document.createElement('script');
    script.src = src;
    script.async = true;
    script.onload = () => resolve();
    document.head.appendChild(script);
  });
}

function getBrowserLang(): string {
  if (typeof navigator === 'undefined') return 'en';
  return (navigator.language || (navigator as any).userLanguage).startsWith('ru') ? 'ru' : 'en';
}
