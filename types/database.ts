/**
 * Mizan – Database types for Supabase (Golden Triangle: Spirituality, Health, Character)
 * Keep in sync with supabase/migrations/20250202000000_golden_triangle_schema.sql
 */

export type DimensionType = 'spirituality' | 'health' | 'character';

/** Golden Triangle dimension labels for UI */
export const DIMENSION_LABELS: Record<DimensionType, string> = {
  spirituality: 'Spirituality',
  health: 'Health',
  character: 'Character',
};

// =============================================================================
// Table row types
// =============================================================================

export interface UserRow {
  id: string;
  xp_total: number;
  level: number;
  created_at: string;
  updated_at: string;
}

export interface DailyLogRow {
  id: string;
  user_id: string;
  log_date: string; // ISO date YYYY-MM-DD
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

export interface DimensionScoreRow {
  id: string;
  user_id: string;
  dimension: DimensionType;
  score: number; // 0–10
  computed_at: string;
}

// =============================================================================
// Insert types (for .insert())
// =============================================================================

export interface UserInsert {
  id: string;
  xp_total?: number;
  level?: number;
}

export interface DailyLogInsert {
  user_id: string;
  log_date: string;
  fajr?: boolean;
  dhuhr?: boolean;
  asr?: boolean;
  maghrib?: boolean;
  isha?: boolean;
  steps?: number | null;
  quran_pages?: number | null;
}

export interface DimensionScoreInsert {
  user_id: string;
  dimension: DimensionType;
  score: number;
  computed_at?: string;
}

// =============================================================================
// Update types (for .update())
// =============================================================================

export interface UserUpdate {
  xp_total?: number;
  level?: number;
  updated_at?: string;
}

export interface DailyLogUpdate {
  fajr?: boolean;
  dhuhr?: boolean;
  asr?: boolean;
  maghrib?: boolean;
  isha?: boolean;
  steps?: number | null;
  quran_pages?: number | null;
  updated_at?: string;
}

export interface DimensionScoreUpdate {
  score?: number;
  computed_at?: string;
}

// =============================================================================
// Supabase generated-style Database type (for typed client)
// =============================================================================

export interface Database {
  public: {
    Tables: {
      users: {
        Row: UserRow;
        Insert: UserInsert;
        Update: UserUpdate;
      };
      daily_logs: {
        Row: DailyLogRow;
        Insert: DailyLogInsert;
        Update: DailyLogUpdate;
      };
      dimension_scores: {
        Row: DimensionScoreRow;
        Insert: DimensionScoreInsert;
        Update: DimensionScoreUpdate;
      };
    };
    Enums: {
      dimension_type: DimensionType;
    };
  };
}
