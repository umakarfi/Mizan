import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { getInsightsService, type Insight } from '../lib/InsightsService';

export function DailyWisdom() {
  const [insight, setInsight] = useState<Insight | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadInsight = async () => {
      try {
        const service = getInsightsService();
        const wisdom = await service.getDailyWisdom();
        setInsight(wisdom);
      } catch (error) {
        console.error('Error loading daily wisdom:', error);
      } finally {
        setLoading(false);
      }
    };

    loadInsight();
  }, []);

  if (loading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="small" color="#10b981" />
      </View>
    );
  }

  if (!insight) {
    return null;
  }

  const getIcon = () => {
    switch (insight.type) {
      case 'positive':
        return '✨';
      case 'suggestion':
        return '💡';
      default:
        return '📊';
    }
  };

  const getBorderColor = () => {
    switch (insight.type) {
      case 'positive':
        return '#22c55e'; // Green
      case 'suggestion':
        return '#eab308'; // Yellow
      default:
        return '#64748b'; // Gray
    }
  };

  return (
    <View style={[styles.container, { borderColor: getBorderColor() }]}>
      <View style={styles.header}>
        <Text style={styles.icon}>{getIcon()}</Text>
        <Text style={styles.title}>Daily Wisdom</Text>
      </View>
      <Text style={styles.message}>{insight.message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: 20,
    marginHorizontal: 20,
    padding: 16,
    backgroundColor: '#1e293b',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#334155',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  icon: {
    fontSize: 20,
    marginRight: 8,
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    color: '#f8fafc',
  },
  message: {
    fontSize: 14,
    color: '#cbd5e1',
    lineHeight: 20,
  },
});
