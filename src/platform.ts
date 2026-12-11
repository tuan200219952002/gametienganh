import { PlayerStats } from './types';

const STATS_KEY = 'vocab_arena_stats_v1';
const memoryFallback = new Map<string, string>();

export const DEFAULT_STATS: PlayerStats = {
  schemaVersion: 2,
  totalScore: 0,
  wins: 0,
  losses: 0,
  draws: 0,
  currentStreak: 0,
  bestStreak: 0,
  fastestWinMs: null,
  muted: false,
  exp: 0,
  heroLevel: 1,
  coins: 0,
  highestStage: 1,
};

function safeLocalGet(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return memoryFallback.get(key) ?? null;
  }
}

function safeLocalSet(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    memoryFallback.set(key, value);
  }
}

function sanitizeStats(raw: unknown): PlayerStats {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_STATS };
  }
  const r = raw as Partial<PlayerStats>;
  return {
    schemaVersion: 2,
    totalScore: Number.isFinite(r.totalScore) ? Math.max(0, Math.floor(r.totalScore!)) : 0,
    wins: Number.isFinite(r.wins) ? Math.max(0, Math.floor(r.wins!)) : 0,
    losses: Number.isFinite(r.losses) ? Math.max(0, Math.floor(r.losses!)) : 0,
    draws: Number.isFinite(r.draws) ? Math.max(0, Math.floor(r.draws!)) : 0,
    currentStreak: Number.isFinite(r.currentStreak) ? Math.max(0, Math.floor(r.currentStreak!)) : 0,
    bestStreak: Number.isFinite(r.bestStreak) ? Math.max(0, Math.floor(r.bestStreak!)) : 0,
    fastestWinMs:
      typeof r.fastestWinMs === 'number' && Number.isFinite(r.fastestWinMs) && r.fastestWinMs > 0
        ? Math.floor(r.fastestWinMs)
        : null,
    muted: Boolean(r.muted),
    exp: Number.isFinite(r.exp) ? Math.max(0, Math.floor(r.exp!)) : 0,
    heroLevel: Number.isFinite(r.heroLevel) ? Math.max(1, Math.floor(r.heroLevel!)) : 1,
    coins: Number.isFinite(r.coins) ? Math.max(0, Math.floor(r.coins!)) : 0,
    highestStage: Number.isFinite(r.highestStage) ? Math.max(1, Math.floor(r.highestStage!)) : 1,
  };
}

export async function loadPlayerStats(): Promise<PlayerStats> {
  try {
    const pfStorage = window.pillowfort?.storage;
    if (pfStorage) {
      const val = await Promise.race([
        pfStorage.get<PlayerStats>(STATS_KEY, DEFAULT_STATS),
        new Promise<null>((resolve) => setTimeout(() => resolve(null), 1200)),
      ]);
      if (val) return sanitizeStats(val);
    }
  } catch {
    // Fall through to safe local fallback
  }

  const rawStr = safeLocalGet(STATS_KEY);
  if (rawStr) {
    try {
      return sanitizeStats(JSON.parse(rawStr));
    } catch {
      return { ...DEFAULT_STATS };
    }
  }
  return { ...DEFAULT_STATS };
}

export async function savePlayerStats(stats: PlayerStats): Promise<void> {
  const clean = sanitizeStats(stats);
  try {
    const pfStorage = window.pillowfort?.storage;
    if (pfStorage) {
      await pfStorage.set(STATS_KEY, clean);
      return;
    }
  } catch {
    // Fall back to local/memory
  }
  safeLocalSet(STATS_KEY, JSON.stringify(clean));
}

export function registerAutoSave(getStats: () => PlayerStats): () => void {
  try {
    const pfStorage = window.pillowfort?.storage;
    if (pfStorage?.onAutoSave) {
      return pfStorage.onAutoSave(
        () => ({
          [STATS_KEY]: sanitizeStats(getStats()),
        }),
        { intervalMs: 10000 }
      );
    }
  } catch {
    // No-op outside platform
  }
  return () => {};
}
