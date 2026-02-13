import AsyncStorage from '@react-native-async-storage/async-storage';
import type {
  DailyLogRow,
  DimensionScoreRow,
  DimensionType,
  UserRow,
} from '../types/database';

const STORAGE_KEY = 'mizan_data';
const LOCAL_USER_ID = 'local-user';

export interface Store {
  user: UserRow;
  dailyLogs: DailyLogRow[];
  dimensionScores: DimensionScoreRow[];
}

function now(): string {
  return new Date().toISOString();
}

function generateId(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function getDefaultStore(): Store {
  const ts = now();
  return {
    user: {
      id: LOCAL_USER_ID,
      xp_total: 0,
      level: 1,
      created_at: ts,
      updated_at: ts,
    },
    dailyLogs: [],
    dimensionScores: [],
  };
}

export async function loadStore(): Promise<Store> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultStore();
    const parsed = JSON.parse(raw) as Store;
    if (!parsed.user || !Array.isArray(parsed.dailyLogs) || !Array.isArray(parsed.dimensionScores)) {
      return getDefaultStore();
    }
    return parsed;
  } catch {
    return getDefaultStore();
  }
}

export async function saveStore(store: Store): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(store));
}

// --- Helpers ---

export function getDailyLog(store: Store, logDate: string): DailyLogRow | undefined {
  return store.dailyLogs.find((l) => l.log_date === logDate);
}

export function upsertDailyLog(
  store: Store,
  logDate: string,
  patch: Partial<Omit<DailyLogRow, 'id' | 'user_id' | 'log_date' | 'created_at' | 'updated_at'>>
): Store {
  const ts = now();
  const existing = store.dailyLogs.find((l) => l.log_date === logDate);
  const base = {
    user_id: LOCAL_USER_ID,
    log_date: logDate,
    fajr: false,
    dhuhr: false,
    asr: false,
    maghrib: false,
    isha: false,
    steps: null,
    quran_pages: null,
  };

  if (existing) {
    const updated: DailyLogRow = {
      ...existing,
      ...patch,
      updated_at: ts,
    };
    return {
      ...store,
      dailyLogs: store.dailyLogs.map((l) => (l.log_date === logDate ? updated : l)),
    };
  }

  const newLog: DailyLogRow = {
    id: generateId(),
    ...base,
    ...patch,
    created_at: ts,
    updated_at: ts,
  };
  return {
    ...store,
    dailyLogs: [...store.dailyLogs, newLog],
  };
}

export function getDimensionScore(store: Store, dimension: DimensionType): DimensionScoreRow | undefined {
  return store.dimensionScores.find((s) => s.dimension === dimension);
}

export function upsertDimensionScore(
  store: Store,
  dimension: DimensionType,
  score: number
): Store {
  const ts = now();
  const existing = store.dimensionScores.find((s) => s.dimension === dimension);
  const clamped = Math.max(0, Math.min(10, score));

  if (existing) {
    const updated: DimensionScoreRow = { ...existing, score: clamped, computed_at: ts };
    return {
      ...store,
      dimensionScores: store.dimensionScores.map((s) =>
        s.dimension === dimension ? updated : s
      ),
    };
  }

  const newScore: DimensionScoreRow = {
    id: generateId(),
    user_id: LOCAL_USER_ID,
    dimension,
    score: clamped,
    computed_at: ts,
  };
  return {
    ...store,
    dimensionScores: [...store.dimensionScores, newScore],
  };
}

export function updateUser(store: Store, patch: Partial<Pick<UserRow, 'xp_total' | 'level'>>): Store {
  return {
    ...store,
    user: {
      ...store.user,
      ...patch,
      updated_at: now(),
    },
  };
}
