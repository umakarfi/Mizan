import { Platform } from 'react-native';
import {
  CREATE_DIMENSIONS_TABLE,
  CREATE_DAILY_LOGS_TABLE,
  CREATE_LOGS_TABLE,
  CREATE_USER_STATS_TABLE,
  CREATE_INDEXES,
  DB_NAME,
  DIMENSIONS,
  type DailyLogRow,
  type LogRow,
  type UserStatsRow,
  type Dimension,
} from './schema';

const isWeb = Platform.OS === 'web';

// Lazy-loaded on native only; never imported on web to avoid "Cannot find native module 'ExpoSQLite'"
interface SQLiteDatabase {
  execAsync(sql: string): Promise<void>;
  runAsync(sql: string, params?: unknown[]): Promise<{ lastInsertRowId: number }>;
  getFirstAsync<T>(sql: string, params?: unknown[]): Promise<T | undefined>;
  getAllAsync<T>(sql: string, params?: unknown[]): Promise<T[]>;
  closeAsync(): Promise<void>;
}

export class DatabaseManager {
  private db: SQLiteDatabase | null = null;
  private initialized = false;

  async initialize(): Promise<void> {
    if (this.initialized && this.db) return;

    if (isWeb) {
      throw new Error(
        'SQLite is not available on web. Please run this app on iOS or Android for full functionality.'
      );
    }

    try {
      // Dynamic import to avoid loading native module on web
      const SQLite = await import('expo-sqlite');
      const dbInstance = await SQLite.openDatabaseAsync(DB_NAME);
      // Cast to our interface since we can't import types statically
      this.db = dbInstance as unknown as SQLiteDatabase;
      await this.createTables();
      await this.seedDimensions();
      await this.ensureUserStats();
      this.initialized = true;
    } catch (error) {
      console.error('Database initialization error:', error);
      throw error;
    }
  }

  private async createTables(): Promise<void> {
    if (isWeb) throw new Error('SQLite not available on web');
    if (!this.db) throw new Error('Database not initialized');

    await this.db.execAsync(`
      ${CREATE_DIMENSIONS_TABLE}
      ${CREATE_DAILY_LOGS_TABLE}
      ${CREATE_LOGS_TABLE}
      ${CREATE_USER_STATS_TABLE}
    `);

    for (const index of CREATE_INDEXES) {
      await this.db.execAsync(index);
    }
  }

  private async seedDimensions(): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    const existing = await this.db.getFirstAsync<{ count: number }>(
      'SELECT COUNT(*) as count FROM dimensions'
    );

    if (existing && existing.count > 0) return;

    for (const dim of DIMENSIONS) {
      await this.db.runAsync(
        `INSERT INTO dimensions (name, slug, category, weight, visible, current_score)
         VALUES (?, ?, ?, ?, ?, 0)`,
        [dim.name, dim.slug, dim.category, dim.weight, dim.visible ? 1 : 0]
      );
    }
  }

  private async ensureUserStats(): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    const existing = await this.db.getFirstAsync<UserStatsRow>(
      'SELECT * FROM user_stats WHERE id = 1'
    );

    if (!existing) {
      await this.db.runAsync(
        `INSERT INTO user_stats (id, total_xp, level, streak_count)
         VALUES (1, 0, 1, 0)`
      );
    }
  }

  async getDailyLog(logDate: string): Promise<DailyLogRow | null> {
    if (isWeb) return null;
    if (!this.db) throw new Error('Database not initialized');

    const result = await this.db.getFirstAsync<DailyLogRow>(
      `SELECT * FROM daily_logs WHERE log_date = ?`,
      [logDate]
    );

    if (!result) return null;

    return {
      ...result,
      fajr: Boolean(result.fajr),
      dhuhr: Boolean(result.dhuhr),
      asr: Boolean(result.asr),
      maghrib: Boolean(result.maghrib),
      isha: Boolean(result.isha),
    };
  }

  async getDailyLogsRange(startDate: string, endDate?: string): Promise<DailyLogRow[]> {
    if (isWeb) return [];
    if (!this.db) throw new Error('Database not initialized');

    let query = `SELECT * FROM daily_logs WHERE log_date >= ?`;
    const params: unknown[] = [startDate];

    if (endDate) {
      query += ` AND log_date <= ?`;
      params.push(endDate);
    }

    query += ` ORDER BY log_date DESC`;

    const results = await this.db.getAllAsync<DailyLogRow>(query, params);

    return results.map((r) => ({
      ...r,
      fajr: Boolean(r.fajr),
      dhuhr: Boolean(r.dhuhr),
      asr: Boolean(r.asr),
      maghrib: Boolean(r.maghrib),
      isha: Boolean(r.isha),
    }));
  }

  async upsertDailyLog(
    logDate: string,
    updates: Partial<Pick<DailyLogRow, 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha' | 'steps' | 'quran_pages'>>
  ): Promise<DailyLogRow> {
    if (isWeb) throw new Error('SQLite not available on web');
    if (!this.db) throw new Error('Database not initialized');

    const existing = await this.getDailyLog(logDate);

    if (existing) {
      const setClause: string[] = [];
      const values: any[] = [];

      Object.entries(updates).forEach(([key, value]) => {
        if (value !== undefined) {
          setClause.push(`${key} = ?`);
          values.push(typeof value === 'boolean' ? (value ? 1 : 0) : value);
        }
      });

      setClause.push(`updated_at = datetime('now')`);
      values.push(logDate);

      await this.db.runAsync(
        `UPDATE daily_logs SET ${setClause.join(', ')} WHERE log_date = ?`,
        values
      );
    } else {
      const fields = ['log_date', 'fajr', 'dhuhr', 'asr', 'maghrib', 'isha', 'steps', 'quran_pages'];
      const placeholders = fields.map(() => '?').join(', ');
      const values = [
        logDate,
        updates.fajr ? 1 : 0,
        updates.dhuhr ? 1 : 0,
        updates.asr ? 1 : 0,
        updates.maghrib ? 1 : 0,
        updates.isha ? 1 : 0,
        updates.steps ?? null,
        updates.quran_pages ?? null,
      ];

      await this.db.runAsync(
        `INSERT INTO daily_logs (${fields.join(', ')}) VALUES (${placeholders})`,
        values
      );
    }

    const updated = await this.getDailyLog(logDate);
    if (!updated) throw new Error('Failed to retrieve updated daily log');

    await this.updateStreak(logDate);
    await this.recalculateDimensions();

    return updated;
  }

  async getUserStats(): Promise<UserStatsRow> {
    if (isWeb) {
      // Return default stats for web
      return {
        id: 1,
        total_xp: 0,
        level: 1,
        streak_count: 0,
        last_log_date: null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
    }
    if (!this.db) throw new Error('Database not initialized');

    const result = await this.db.getFirstAsync<UserStatsRow>(
      'SELECT * FROM user_stats WHERE id = 1'
    );

    if (!result) throw new Error('User stats not found');
    return result;
  }

  async addXP(amount: number): Promise<UserStatsRow> {
    if (!this.db) throw new Error('Database not initialized');

    const current = await this.getUserStats();
    const newXP = current.total_xp + amount;
    const newLevel = Math.floor(newXP / 1000) + 1;

    await this.db.runAsync(
      `UPDATE user_stats 
       SET total_xp = ?, 
           level = ?,
           updated_at = datetime('now')
       WHERE id = 1`,
      [newXP, newLevel]
    );

    return this.getUserStats();
  }

  private async updateStreak(logDate: string): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    const stats = await this.getUserStats();
    const today = new Date().toISOString().split('T')[0];
    const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().split('T')[0];

    let newStreak = stats.streak_count;

    if (logDate === today) {
      if (stats.last_log_date === yesterday) {
        newStreak = stats.streak_count + 1;
      } else if (stats.last_log_date !== today) {
        newStreak = 1;
      }

      await this.db.runAsync(
        `UPDATE user_stats 
         SET streak_count = ?, last_log_date = ?, updated_at = datetime('now')
         WHERE id = 1`,
        [newStreak, logDate]
      );

      // Check and unlock dimensions based on streak
      await this.checkAndUnlockDimensions(newStreak);
    }
  }

  /**
   * Unlocks dimensions based on streak milestones
   * - After 7 days: Unlock all remaining dimensions
   */
  async checkAndUnlockDimensions(streak: number): Promise<string[]> {
    if (!this.db) throw new Error('Database not initialized');
    const unlocked: string[] = [];

    if (streak >= 7) {
      // Unlock all dimensions that are still hidden
      const allDims = await this.getDimensions(false);
      const hiddenDims = allDims.filter((d) => !d.visible);

      if (hiddenDims.length > 0) {
        await this.db.runAsync(
          `UPDATE dimensions SET visible = 1 WHERE visible = 0`
        );
        unlocked.push(...hiddenDims.map((d) => d.name));
      }
    }

    return unlocked;
  }

  async getDimensions(visibleOnly = false): Promise<Dimension[]> {
    if (isWeb) return []; // Return empty array for web
    if (!this.db) throw new Error('Database not initialized');

    const query = visibleOnly
      ? 'SELECT * FROM dimensions WHERE visible = 1 ORDER BY category, id'
      : 'SELECT * FROM dimensions ORDER BY category, id';

    const results = await this.db.getAllAsync<Dimension>(query);
    return results.map((d) => ({
      ...d,
      visible: Boolean(d.visible),
    }));
  }

  async getDimensionBySlug(slug: string): Promise<Dimension | null> {
    if (!this.db) throw new Error('Database not initialized');

    const result = await this.db.getFirstAsync<Dimension>(
      'SELECT * FROM dimensions WHERE slug = ?',
      [slug]
    );

    if (!result) return null;
    return {
      ...result,
      visible: Boolean(result.visible),
    };
  }

  async updateDimensionScore(dimensionId: number, score: number): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    const clamped = Math.max(0, Math.min(10, score));
    await this.db.runAsync(
      `UPDATE dimensions 
       SET current_score = ?, updated_at = datetime('now')
       WHERE id = ?`,
      [clamped, dimensionId]
    );
  }

  async recalculateDimensions(): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    const spiritualityDim = await this.getDimensionBySlug('spirituality');
    if (spiritualityDim) {
      const last7Days = await this.db.getAllAsync<DailyLogRow>(
        `SELECT * FROM daily_logs 
         WHERE log_date >= date('now', '-7 days')
         ORDER BY log_date DESC`
      );

      const totalPrayers = last7Days.reduce((sum, log) => {
        return sum + (log.fajr ? 1 : 0) + (log.dhuhr ? 1 : 0) + (log.asr ? 1 : 0) + 
               (log.maghrib ? 1 : 0) + (log.isha ? 1 : 0);
      }, 0);

      const maxPossible = last7Days.length * 5;
      const score = maxPossible > 0 ? (totalPrayers / maxPossible) * 10 : 0;
      await this.updateDimensionScore(spiritualityDim.id, score);
    }

    const healthDim = await this.getDimensionBySlug('health');
    if (healthDim) {
      const last7Days = await this.db.getAllAsync<DailyLogRow>(
        `SELECT * FROM daily_logs 
         WHERE log_date >= date('now', '-7 days')
         AND steps IS NOT NULL
         ORDER BY log_date DESC`
      );

      if (last7Days.length > 0) {
        const avgSteps = last7Days.reduce((sum, log) => sum + (log.steps || 0), 0) / last7Days.length;
        const score = Math.min(10, (avgSteps / 10000) * 10);
        await this.updateDimensionScore(healthDim.id, score);
      }
    }
  }

  async getLogs(dimensionId: number, startDate?: string, endDate?: string): Promise<LogRow[]> {
    if (!this.db) throw new Error('Database not initialized');

    let query = 'SELECT * FROM logs WHERE dimension_id = ?';
    const params: any[] = [dimensionId];

    if (startDate) {
      query += ' AND log_date >= ?';
      params.push(startDate);
    }
    if (endDate) {
      query += ' AND log_date <= ?';
      params.push(endDate);
    }

    query += ' ORDER BY log_date DESC';

    return this.db.getAllAsync<LogRow>(query, params);
  }

  async upsertLog(
    dimensionId: number,
    logDate: string,
    metricValue: number,
    notes?: string | null
  ): Promise<LogRow> {
    if (!this.db) throw new Error('Database not initialized');

    const existing = await this.db.getFirstAsync<LogRow>(
      'SELECT * FROM logs WHERE dimension_id = ? AND log_date = ?',
      [dimensionId, logDate]
    );

    if (existing) {
      await this.db.runAsync(
        `UPDATE logs SET metric_value = ?, notes = ? WHERE id = ?`,
        [metricValue, notes ?? null, existing.id]
      );
      const updated = await this.db.getFirstAsync<LogRow>(
        'SELECT * FROM logs WHERE id = ?',
        [existing.id]
      );
      if (!updated) throw new Error('Failed to retrieve updated log');
      return updated;
    } else {
      const result = await this.db.runAsync(
        `INSERT INTO logs (dimension_id, log_date, metric_value, notes)
         VALUES (?, ?, ?, ?)`,
        [dimensionId, logDate, metricValue, notes ?? null]
      );
      const inserted = await this.db.getFirstAsync<LogRow>(
        'SELECT * FROM logs WHERE id = ?',
        [result.lastInsertRowId]
      );
      if (!inserted) throw new Error('Failed to retrieve inserted log');
      return inserted;
    }
  }

  async getCorrelation(
    dimension1Slug: string,
    dimension2Slug: string,
    days: number = 30
  ): Promise<{ correlation: number; message: string }> {
    if (!this.db) throw new Error('Database not initialized');
    return { correlation: 0, message: 'Analytics coming soon' };
  }

  async close(): Promise<void> {
    if (this.db) {
      await this.db.closeAsync();
      this.db = null;
      this.initialized = false;
    }
  }
}

let dbManager: DatabaseManager | null = null;

export function getDatabaseManager(): DatabaseManager {
  if (!dbManager) {
    dbManager = new DatabaseManager();
  }
  return dbManager;
}