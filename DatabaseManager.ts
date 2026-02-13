import * as SQLite from 'expo-sqlite';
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

export class DatabaseManager {
  private db: SQLite.SQLiteDatabase | null = null;
  private initialized = false;

  async initialize(): Promise<void> {
    if (this.initialized && this.db) return;

    try {
      this.db = await SQLite.openDatabaseAsync(DB_NAME);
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

    if (existing && existing.count > 0) return; // Already seeded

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

  // =============================================================================
  // Daily Logs (One-Tap Prayer Logging)
  // =============================================================================

  async getDailyLog(logDate: string): Promise<DailyLogRow | null> {
    if (!this.db) throw new Error('Database not initialized');

    const result = await this.db.getFirstAsync<DailyLogRow>(
      `SELECT * FROM daily_logs WHERE log_date = ?`,
      [logDate]
    );

    if (!result) return null;

    // Convert INTEGER to boolean
    return {
      ...result,
      fajr: Boolean(result.fajr),
      dhuhr: Boolean(result.dhuhr),
      asr: Boolean(result.asr),
      maghrib: Boolean(result.maghrib),
      isha: Boolean(result.isha),
    };
  }

  async upsertDailyLog(
    logDate: string,
    updates: Partial<Pick<DailyLogRow, 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha' | 'steps' | 'quran_pages'>>
  ): Promise<DailyLogRow> {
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

    // Update streak and recalculate dimensions
    await this.updateStreak(logDate);
    await this.recalculateDimensions();

    return updated;
  }

  // =============================================================================
  // User Stats (XP, Level, Streak)
  // =============================================================================

  async getUserStats(): Promise<UserStatsRow> {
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
        // Continuing streak
        newStreak = stats.streak_count + 1;
      } else if (stats.last_log_date !== today) {
        // New streak (first log today)
        newStreak = 1;
      }
      // Same day, no change

      await this.db.runAsync(
        `UPDATE user_stats 
         SET streak_count = ?, last_log_date = ?, updated_at = datetime('now')
         WHERE id = 1`,
        [newStreak, logDate]
      );
    }
  }

  // =============================================================================
  // Dimensions (Auto-Calculated)
  // =============================================================================

  async getDimensions(visibleOnly = false): Promise<Dimension[]> {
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

    // Recalculate Spirituality from prayers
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

      const maxPossible = last7Days.length * 5; // 5 prayers per day
      const score = maxPossible > 0 ? (totalPrayers / maxPossible) * 10 : 0;
      await this.updateDimensionScore(spiritualityDim.id, score);
    }

    // Recalculate Health from steps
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
        // Normalize: 10000 steps = 10, 0 steps = 0
        const score = Math.min(10, (avgSteps / 10000) * 10);
        await this.updateDimensionScore(healthDim.id, score);
      }
    }

    // Character can be calculated from logs table or other metrics
    // For now, keep it at 0 or calculate from other sources
  }

  // =============================================================================
  // Logs (Flexible Dimension Entries)
  // =============================================================================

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

  // =============================================================================
  // Analytics (For Stage 4)
  // =============================================================================

  async getCorrelation(
    dimension1Slug: string,
    dimension2Slug: string,
    days: number = 30
  ): Promise<{ correlation: number; message: string }> {
    if (!this.db) throw new Error('Database not initialized');

    // This is a placeholder for Stage 4 analytics
    // Will be implemented when building the Insights service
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

// Singleton instance
let dbManager: DatabaseManager | null = null;

export function getDatabaseManager(): DatabaseManager {
  if (!dbManager) {
    dbManager = new DatabaseManager();
  }
  return dbManager;
}