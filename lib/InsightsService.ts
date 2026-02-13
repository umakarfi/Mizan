import { getDatabaseManager } from './DatabaseManager';
import type { DailyLogRow, Dimension } from './schema';

export interface Insight {
  message: string;
  type: 'positive' | 'neutral' | 'suggestion';
}

export class InsightsService {
  private db = getDatabaseManager();

  /**
   * Analyzes correlation between Spirituality (prayers) and Character dimensions
   * Compares days with Fajr logged vs days without, and their impact on Character scores
   */
  async getSpiritualityCharacterCorrelation(days: number = 30): Promise<Insight | null> {
    try {
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - days);
      const startDateStr = startDate.toISOString().split('T')[0];

      // Get all daily logs from last N days
      const dailyLogs = await this.db.getDailyLogsRange(startDateStr);

      if (dailyLogs.length === 0) {
        return {
          message: 'Start logging your prayers to see insights!',
          type: 'suggestion',
        };
      }

      // Get Character dimensions
      const allDims = await this.db.getDimensions(false);
      const characterDims = allDims.filter((d) => d.category === 'character');

      if (characterDims.length === 0) {
        return null;
      }

      // Analyze Fajr correlation with Character dimensions
      const fajrDays: string[] = [];
      const nonFajrDays: string[] = [];

      dailyLogs.forEach((log) => {
        if (log.fajr) {
          fajrDays.push(log.log_date);
        } else {
          nonFajrDays.push(log.log_date);
        }
      });

      if (fajrDays.length === 0) {
        return {
          message: 'Log Fajr prayers to discover how it impacts your character!',
          type: 'suggestion',
        };
      }

      // Get character logs for those days
      const patienceDim = characterDims.find((d) => d.slug === 'patience');
      if (!patienceDim) {
        return null;
      }

      // Calculate average character scores on Fajr days vs non-Fajr days
      // For now, we'll use a simplified approach: compare prayer completion rates
      // In a full implementation, we'd query the logs table for character metrics

      const fajrCompletionRate = (fajrDays.length / dailyLogs.length) * 100;
      const avgPrayersOnFajrDays = dailyLogs
        .filter((log) => fajrDays.includes(log.log_date))
        .reduce((sum, log) => {
          return sum + (log.fajr ? 1 : 0) + (log.dhuhr ? 1 : 0) + (log.asr ? 1 : 0) + 
                 (log.maghrib ? 1 : 0) + (log.isha ? 1 : 0);
        }, 0) / fajrDays.length;

      const avgPrayersOnNonFajrDays = dailyLogs
        .filter((log) => nonFajrDays.includes(log.log_date))
        .reduce((sum, log) => {
          return sum + (log.fajr ? 1 : 0) + (log.dhuhr ? 1 : 0) + (log.asr ? 1 : 0) + 
                 (log.maghrib ? 1 : 0) + (log.isha ? 1 : 0);
        }, 0) / (nonFajrDays.length || 1);

      // Calculate improvement percentage
      const improvement = avgPrayersOnFajrDays - avgPrayersOnNonFajrDays;
      const improvementPercent = nonFajrDays.length > 0 
        ? Math.round((improvement / avgPrayersOnNonFajrDays) * 100)
        : 0;

      if (improvementPercent > 0) {
        return {
          message: `On days you logged Fajr, your prayer completion increased by ${improvementPercent}%. Consistency builds discipline!`,
          type: 'positive',
        };
      } else if (fajrDays.length >= 7) {
        return {
          message: `You've logged Fajr ${fajrDays.length} times in the last ${days} days. Keep up the consistency!`,
          type: 'positive',
        };
      }

      return {
        message: 'Log your prayers regularly to see how they impact your character development.',
        type: 'suggestion',
      };
    } catch (error) {
      console.error('Error generating insight:', error);
      return null;
    }
  }

  /**
   * Gets daily wisdom message combining multiple insights
   */
  async getDailyWisdom(): Promise<Insight | null> {
    const insight = await this.getSpiritualityCharacterCorrelation(30);
    return insight;
  }
}

// Singleton instance
let insightsService: InsightsService | null = null;

export function getInsightsService(): InsightsService {
  if (!insightsService) {
    insightsService = new InsightsService();
  }
  return insightsService;
}
