import { View, Text, StyleSheet, ActivityIndicator, Platform, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { useStore } from '../lib/StoreContext';
import { RadarChart } from '../components/RadarChart';
import { QuickLog } from '../components/QuickLog';
import { DailyWisdom } from '../components/DailyWisdom';
import { UnlockNotification } from '../components/UnlockNotification';
import { LevelUpCelebration } from '../components/LevelUpCelebration';
import { XPProgressBar } from '../components/XPProgressBar';

const isWeb = Platform.OS === 'web';

function showWorkingOfflineToast() {
  Alert.alert('Working Offline', 'You are working offline. All data is saved on your device.');
}

export default function HomeScreen() {
  const {
    initialized,
    userStats,
    dimensions,
    newlyUnlockedDimensions,
    clearUnlockedDimensions,
    showLevelUp,
    clearLevelUp,
  } = useStore();

  if (!initialized) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#10b981" />
        <Text style={styles.loadingText}>Initializing...</Text>
      </View>
    );
  }

  return (
    <View style={styles.fullContainer}>
      {/* Level-up celebration overlay */}
      {showLevelUp && (
        <LevelUpCelebration newLevel={showLevelUp} onComplete={clearLevelUp} />
      )}

      {/* Unlock notification */}
      <UnlockNotification
        unlockedDimensions={newlyUnlockedDimensions}
        onDismiss={clearUnlockedDimensions}
      />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.title}>Mizan</Text>
        <Text style={styles.subtitle}>Islamic Life Excellence</Text>

        {isWeb && (
          <View style={styles.webWarning}>
            <Text style={styles.warningTitle}>⚠️ Web Platform Detected</Text>
            <Text style={styles.warningText}>
              SQLite is not available on web.{'\n'}
              Please run this app on iOS or Android{'\n'}
              for full offline functionality.
            </Text>
          </View>
        )}

        {/* Daily Wisdom card – insights from local analytics */}
        <DailyWisdom />

        {/* Radar Chart centerpiece – data from local SQLite dimensions */}
        <View style={styles.radarWrapper}>
          <RadarChart dimensions={dimensions} />
        </View>

        {userStats && (
          <View style={styles.stats}>
            <XPProgressBar userStats={userStats} />
            {userStats.streak_count > 0 && (
              <Text style={styles.streakText}>🔥 {userStats.streak_count} day streak</Text>
            )}
            {!isWeb && <Text style={styles.offline}>Saved on device · Offline</Text>}
          </View>
        )}

        {/* Sync Placeholder – triggers "Working Offline" toast */}
        <TouchableOpacity style={styles.syncButton} onPress={showWorkingOfflineToast} activeOpacity={0.8}>
          <Text style={styles.syncButtonText}>Sync Placeholder</Text>
        </TouchableOpacity>
      </ScrollView>
      
      {/* QuickLog fixed at bottom */}
      <QuickLog />
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
    backgroundColor: '#0f172a',
  },
  scrollContent: {
    flexGrow: 1,
    alignItems: 'center',
    paddingVertical: 24,
    paddingBottom: 120, // Extra padding for fixed QuickLog at bottom
  },
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#0f172a',
  },
  title: {
    fontSize: 32,
    fontWeight: '700',
    color: '#f8fafc',
  },
  subtitle: {
    fontSize: 16,
    color: '#94a3b8',
    marginTop: 8,
  },
  radarWrapper: {
    marginTop: 20,
    marginBottom: 8,
  },
  stats: {
    marginTop: 16,
    alignItems: 'center',
  },
  statsText: {
    fontSize: 16,
    color: '#cbd5e1',
  },
  offline: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 8,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 14,
    color: '#94a3b8',
  },
  streakText: {
    fontSize: 14,
    color: '#fbbf24',
    marginTop: 4,
    fontWeight: '600',
  },
  dimensions: {
    marginTop: 32,
    alignItems: 'center',
  },
  dimensionsTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#f8fafc',
    marginBottom: 12,
  },
  dimensionItem: {
    fontSize: 14,
    color: '#cbd5e1',
    marginTop: 4,
  },
  syncButton: {
    marginTop: 28,
    paddingVertical: 14,
    paddingHorizontal: 28,
    backgroundColor: '#1e293b',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#334155',
  },
  syncButtonText: {
    color: '#94a3b8',
    fontSize: 16,
    fontWeight: '600',
  },
  webWarning: {
    marginTop: 24,
    padding: 16,
    backgroundColor: '#1e293b',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#fbbf24',
    maxWidth: '90%',
    alignItems: 'center',
  },
  warningTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fbbf24',
    marginBottom: 8,
  },
  warningText: {
    fontSize: 14,
    color: '#cbd5e1',
    textAlign: 'center',
    lineHeight: 20,
  },
  fullContainer: {
    flex: 1,
    backgroundColor: '#0f172a',
  },
});
