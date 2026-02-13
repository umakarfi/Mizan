/**
 * Mizan â€“ SQLite Database Schema (Offline-First)
 * Optimized for one-tap logging and auto-calculated dimensions
 */

export const DB_NAME = 'mizan.db';
export const DB_VERSION = 1;

// =============================================================================
// 15 Dimensions (Islamic Life Design)
// =============================================================================

export interface Dimension {
  id: number;
  name: string;
  slug: string;
  category: 'spirituality' | 'health' | 'character';
  current_score: number; // 0-10, auto-calculated
  weight: number; // For calculation (default 1.0)
  visible: boolean; // Progressive disclosure (start with 3-5 visible)
  created_at: string;
  updated_at: string;
}

export const DIMENSIONS: Omit<Dimension, 'id' | 'current_score' | 'created_at' | 'updated_at'>[] = [
  // Core 3 (always visible)
  { name: 'Spirituality', slug: 'spirituality', category: 'spirituality', weight: 1.0, visible: true },
  { name: 'Health', slug: 'health', category: 'health', weight: 1.0, visible: true },
  { name: 'Character', slug: 'character', category: 'character', weight: 1.0, visible: true },
  
  // Spirituality (unlock after 7 days)
  { name: 'Prayer', slug: 'prayer', category: 'spirituality', weight: 1.0, visible: false },
  { name: 'Quran', slug: 'quran', category: 'spirituality', weight: 1.0, visible: false },
  { name: 'Dhikr', slug: 'dhikr', category: 'spirituality', weight: 1.0, visible: false },
  { name: 'Dua', slug: 'dua', category: 'spirituality', weight: 1.0, visible: false },
  
  // Health (unlock after 7 days)
  { name: 'Fitness', slug: 'fitness', category: 'health', weight: 1.0, visible: false },
  { name: 'Nutrition', slug: 'nutrition', category: 'health', weight: 1.0, visible: false },
  { name: 'Sleep', slug: 'sleep', category: 'health', weight: 1.0, visible: false },
  { name: 'Hydration', slug: 'hydration', category: 'health', weight: 1.0, visible: false },
  
  // Character (unlock after 7 days)
  { name: 'Patience', slug: 'patience', category: 'character', weight: 1.0, visible: false },
  { name: 'Gratitude', slug: 'gratitude', category: 'character', weight: 1.0, visible: false },
  { name: 'Kindness', slug: 'kindness', category: 'character', weight: 1.0, visible: false },
  { name: 'Discipline', slug: 'discipline', category: 'character', weight: 1.0, visible: false },
];

// =============================================================================
// Table Definitions
// =============================================================================

export const CREATE_DIMENSIONS_TABLE = `
  CREATE TABLE IF NOT EXISTS dimensions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    category TEXT NOT NULL CHECK(category IN ('spirituality', 'health', 'character')),
    current_score REAL NOT NULL DEFAULT 0 CHECK(current_score >= 0 AND current_score <= 10),
    weight REAL NOT NULL DEFAULT 1.0,
    visible INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
`;

export const CREATE_DAILY_LOGS_TABLE = `
  CREATE TABLE IF NOT EXISTS daily_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    log_date TEXT NOT NULL UNIQUE,
    -- Prayers (one-tap booleans)
    fajr INTEGER NOT NULL DEFAULT 0,
    dhuhr INTEGER NOT NULL DEFAULT 0,
    asr INTEGER NOT NULL DEFAULT 0,
    maghrib INTEGER NOT NULL DEFAULT 0,
    isha INTEGER NOT NULL DEFAULT 0,
    -- Optional metrics
    steps INTEGER,
    quran_pages INTEGER,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
`;

export const CREATE_LOGS_TABLE = `
  CREATE TABLE IF NOT EXISTS logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    dimension_id INTEGER NOT NULL,
    log_date TEXT NOT NULL,
    metric_value INTEGER NOT NULL DEFAULT 0,
    notes TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (dimension_id) REFERENCES dimensions(id) ON DELETE CASCADE,
    UNIQUE(dimension_id, log_date)
  );
`;

export const CREATE_USER_STATS_TABLE = `
  CREATE TABLE IF NOT EXISTS user_stats (
    id INTEGER PRIMARY KEY CHECK(id = 1),
    total_xp INTEGER NOT NULL DEFAULT 0,
    level INTEGER NOT NULL DEFAULT 1 CHECK(level >= 1),
    streak_count INTEGER NOT NULL DEFAULT 0,
    last_log_date TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
`;

// =============================================================================
// Indexes for Performance
// =============================================================================

export const CREATE_INDEXES = [
  `CREATE INDEX IF NOT EXISTS idx_daily_logs_date ON daily_logs(log_date);`,
  `CREATE INDEX IF NOT EXISTS idx_logs_dimension_date ON logs(dimension_id, log_date);`,
  `CREATE INDEX IF NOT EXISTS idx_logs_date ON logs(log_date);`,
];

// =============================================================================
// Type Definitions
// =============================================================================

export interface DailyLogRow {
  id: number;
  log_date: string; // YYYY-MM-DD
  fajr: boolean;
  dhuhr: boolean;
  asr: boolean;
  maghrib: boolean;
  isha: boolean;
  steps: number | null;
  quran_pages: number | null;
  created_at: string;
  updated_at: string;
}

export interface LogRow {
  id: number;
  dimension_id: number;
  log_date: string;
  metric_value: number;
  notes: string | null;
  created_at: string;
}

export interface UserStatsRow {
  id: number;
  total_xp: number;
  level: number;
  streak_count: number;
  last_log_date: string | null;
  created_at: string;
  updated_at: string;
}