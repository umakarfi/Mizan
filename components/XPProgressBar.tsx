import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import type { UserStatsRow } from '../lib/schema';

interface XPProgressBarProps {
  userStats: UserStatsRow;
}

export function XPProgressBar({ userStats }: XPProgressBarProps) {
  const currentLevelXP = userStats.total_xp % 1000;
  const progress = currentLevelXP / 1000;
  const nextLevelXP = 1000 - currentLevelXP;

  return (
    <View style={styles.container}>
      <View style={styles.labelRow}>
        <Text style={styles.label}>Level {userStats.level}</Text>
        <Text style={styles.xpText}>{userStats.total_xp} XP</Text>
      </View>
      <View style={styles.progressBarContainer}>
        <View style={styles.progressBarBackground}>
          <View style={[styles.progressBarFill, { width: `${progress * 100}%` }]} />
        </View>
      </View>
      <Text style={styles.nextLevelText}>{nextLevelXP} XP to Level {userStats.level + 1}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    paddingHorizontal: 20,
    marginTop: 12,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#f8fafc',
  },
  xpText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#10b981',
  },
  progressBarContainer: {
    width: '100%',
    height: 8,
    marginBottom: 4,
  },
  progressBarBackground: {
    width: '100%',
    height: '100%',
    backgroundColor: '#1e293b',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: '#10b981',
    borderRadius: 4,
  },
  nextLevelText: {
    fontSize: 11,
    color: '#64748b',
    textAlign: 'center',
  },
});
