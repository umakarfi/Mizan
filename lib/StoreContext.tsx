import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { getDatabaseManager } from './DatabaseManager';
import type {
  DailyLogRow,
  Dimension,
  UserStatsRow,
} from './schema';

const isWeb = Platform.OS === 'web';

interface StoreContextValue {
  initialized: boolean;
  userStats: UserStatsRow | null;
  dimensions: Dimension[];
  dailyLog: DailyLogRow | null;
  refreshData: () => Promise<void>;
  logPrayer: (prayer: 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha') => Promise<void>;
  updateDailyLog: (updates: Partial<Pick<DailyLogRow, 'steps' | 'quran_pages'>>) => Promise<void>;
  newlyUnlockedDimensions: string[];
  clearUnlockedDimensions: () => void;
  showXPAnimation: boolean;
  showLevelUp: number | null;
  clearXPAnimation: () => void;
  clearLevelUp: () => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [initialized, setInitialized] = useState(false);
  const [userStats, setUserStats] = useState<UserStatsRow | null>(null);
  const [dimensions, setDimensions] = useState<Dimension[]>([]);
  const [dailyLog, setDailyLog] = useState<DailyLogRow | null>(null);
  const [newlyUnlockedDimensions, setNewlyUnlockedDimensions] = useState<string[]>([]);
  const [showXPAnimation, setShowXPAnimation] = useState(false);
  const [showLevelUp, setShowLevelUp] = useState<number | null>(null);

  const db = getDatabaseManager();

  const refreshData = useCallback(async () => {
    try {
      const stats = await db.getUserStats();
      
      // Check and unlock dimensions if streak threshold met
      if (stats.streak_count >= 7) {
        const unlocked = await db.checkAndUnlockDimensions(stats.streak_count);
        if (unlocked.length > 0 && newlyUnlockedDimensions.length === 0) {
          setNewlyUnlockedDimensions(unlocked);
        }
      }

      const dims = await db.getDimensions(true); // Only visible dimensions
      const today = new Date().toISOString().split('T')[0];
      const log = await db.getDailyLog(today);

      setUserStats(stats);
      setDimensions(dims);
      setDailyLog(log);
    } catch (error) {
      console.error('Error refreshing data:', error);
    }
  }, [db, newlyUnlockedDimensions.length]);

  useEffect(() => {
    const init = async () => {
      if (isWeb) {
        // On web, set initialized to true but show a message
        setInitialized(true);
        console.warn('SQLite is not available on web. Please use iOS or Android for full functionality.');
        return;
      }

      try {
        await db.initialize();
        await refreshData();
        setInitialized(true);
      } catch (error) {
        console.error('Database initialization failed:', error);
        setInitialized(true); // Set to true anyway to prevent infinite loading
      }
    };
    init();
  }, [db, refreshData]);

  const logPrayer = useCallback(
    async (prayer: 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha') => {
      try {
        const today = new Date().toISOString().split('T')[0];
        const currentLog = await db.getDailyLog(today);
        const currentValue = currentLog?.[prayer] ?? false;

        // Get current stats before update
        const statsBefore = await db.getUserStats();
        const levelBefore = statsBefore.level;

        // Toggle prayer
        await db.upsertDailyLog(today, { [prayer]: !currentValue });

        // Add XP if logging (not unlogging)
        if (!currentValue) {
          await db.addXP(50);
          setShowXPAnimation(true);
        }

        // Check for level up
        const statsAfter = await db.getUserStats();
        if (statsAfter.level > levelBefore) {
          setShowLevelUp(statsAfter.level);
        }

        // Check for newly unlocked dimensions
        if (statsAfter.streak_count >= 7 && statsBefore.streak_count < 7) {
          const unlocked = await db.checkAndUnlockDimensions(statsAfter.streak_count);
          if (unlocked.length > 0) {
            setNewlyUnlockedDimensions(unlocked);
          }
        }

        // Refresh all data
        await refreshData();
      } catch (error) {
        console.error('Error logging prayer:', error);
      }
    },
    [db, refreshData]
  );

  const clearXPAnimation = useCallback(() => {
    setShowXPAnimation(false);
  }, []);

  const clearLevelUp = useCallback(() => {
    setShowLevelUp(null);
  }, []);

  const clearUnlockedDimensions = useCallback(() => {
    setNewlyUnlockedDimensions([]);
  }, []);

  const updateDailyLog = useCallback(
    async (updates: Partial<Pick<DailyLogRow, 'steps' | 'quran_pages'>>) => {
      try {
        const today = new Date().toISOString().split('T')[0];
        await db.upsertDailyLog(today, updates);
        await refreshData();
      } catch (error) {
        console.error('Error updating daily log:', error);
      }
    },
    [db, refreshData]
  );

  const value: StoreContextValue = {
    initialized,
    userStats,
    dimensions,
    dailyLog,
    refreshData,
    logPrayer,
    updateDailyLog,
    newlyUnlockedDimensions,
    clearUnlockedDimensions,
    showXPAnimation,
    showLevelUp,
    clearXPAnimation,
    clearLevelUp,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used within StoreProvider');
  return ctx;
}
