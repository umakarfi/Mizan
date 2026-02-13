import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useStore } from '../lib/StoreContext';
import { XPAnimation } from './XPAnimation';

const isWeb = Platform.OS === 'web';

const PRAYERS = [
  { key: 'fajr' as const, label: 'Fajr', emoji: '🌅' },
  { key: 'dhuhr' as const, label: 'Dhuhr', emoji: '☀️' },
  { key: 'asr' as const, label: 'Asr', emoji: '🌤️' },
  { key: 'maghrib' as const, label: 'Maghrib', emoji: '🌆' },
  { key: 'isha' as const, label: 'Isha', emoji: '🌙' },
];

export function QuickLog() {
  const { logPrayer, dailyLog, showXPAnimation, clearXPAnimation } = useStore();
  const [xpAnimationPosition, setXPAnimationPosition] = useState<{ x: number; y: number } | null>(null);

  const handlePrayerPress = async (
    prayer: 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha',
    event: any
  ) => {
    const currentValue = dailyLog?.[prayer] ?? false;
    const isLogging = !currentValue; // true if we're logging (not unlogging)

    // Get button position for XP animation
    if (isLogging && event?.nativeEvent) {
      const { pageX, pageY } = event.nativeEvent;
      setXPAnimationPosition({ x: pageX, y: pageY });
    }

    // Trigger haptic feedback when XP is gained (logging, not unlogging)
    if (isLogging && !isWeb) {
      try {
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      } catch (error) {
        // Haptics not available (web or unsupported device)
      }
    }

    await logPrayer(prayer);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Quick Log</Text>
      <View style={styles.buttonsRow}>
        {PRAYERS.map((prayer) => {
          const isLogged = dailyLog?.[prayer.key] ?? false;
          return (
            <TouchableOpacity
              key={prayer.key}
              style={[styles.button, isLogged && styles.buttonActive]}
              onPress={(e) => handlePrayerPress(prayer.key, e)}
              activeOpacity={0.7}
            >
              <Text style={styles.emoji}>{prayer.emoji}</Text>
              <Text style={[styles.buttonLabel, isLogged && styles.buttonLabelActive]}>
                {prayer.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
      {showXPAnimation && xpAnimationPosition && (
        <View
          style={[
            styles.xpAnimationContainer,
            { left: xpAnimationPosition.x - 30, top: xpAnimationPosition.y - 20 },
          ]}
          pointerEvents="none"
        >
          <XPAnimation amount={50} onComplete={clearXPAnimation} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#1e293b',
    borderTopWidth: 1,
    borderTopColor: '#334155',
  },
  title: {
    fontSize: 14,
    fontWeight: '600',
    color: '#94a3b8',
    marginBottom: 12,
    textAlign: 'center',
  },
  buttonsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  button: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 8,
    backgroundColor: '#0f172a',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#334155',
    minHeight: 70,
  },
  buttonActive: {
    backgroundColor: '#065f46',
    borderColor: '#10b981',
  },
  emoji: {
    fontSize: 24,
    marginBottom: 4,
  },
  buttonLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#94a3b8',
    textAlign: 'center',
  },
  buttonLabelActive: {
    color: '#10b981',
  },
  xpAnimationContainer: {
    position: 'absolute',
    width: 60,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
