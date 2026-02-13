import React, { useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Polygon, Line, G, Text as SvgText } from 'react-native-svg';
import type { Dimension } from '../lib/schema';

const SIZE = 280;
const CX = SIZE / 2;
const CY = SIZE / 2;
const MAX_R = (SIZE / 2) * 0.85; // leave margin for labels

function scoreToColor(score: number): string {
  if (score < 4) return '#ef4444'; // Red
  if (score < 8) return '#eab308'; // Yellow
  return '#22c55e'; // Green
}

interface RadarChartProps {
  dimensions: Dimension[];
}

export const RadarChart = React.memo(function RadarChart({ dimensions }: RadarChartProps) {
  const { polygons, dataPoints, gridLines, labels } = useMemo(() => {
    const n = dimensions.length;
    if (n === 0) {
      return { polygons: [], dataPoints: [], gridLines: [], labels: [] };
    }

    const angleStep = (2 * Math.PI) / n;
    const startAngle = -Math.PI / 2; // start from top

    const dataPoints: { x: number; y: number }[] = dimensions.map((dim, i) => {
      const angle = startAngle + i * angleStep;
      const r = (dim.current_score / 10) * MAX_R;
      return {
        x: CX + r * Math.cos(angle),
        y: CY + r * Math.sin(angle),
      };
    });

    const polygons: { points: string; fill: string }[] = dimensions.map((dim, i) => {
      const angle1 = startAngle + i * angleStep;
      const angle2 = startAngle + ((i + 1) % n) * angleStep;
      const r1 = (dim.current_score / 10) * MAX_R;
      const r2 = (dimensions[(i + 1) % n].current_score / 10) * MAX_R;
      const x1 = CX + r1 * Math.cos(angle1);
      const y1 = CY + r1 * Math.sin(angle1);
      const x2 = CX + r2 * Math.cos(angle2);
      const y2 = CY + r2 * Math.sin(angle2);
      const points = `${CX},${CY} ${x1},${y1} ${x2},${y2}`;
      const fill = scoreToColor(dim.current_score);
      return { points, fill };
    });

    const gridLevels = [3, 6, 10];
    const gridLines: { x1: number; y1: number; x2: number; y2: number }[] = [];
    gridLevels.forEach((level) => {
      const r = (level / 10) * MAX_R;
      dimensions.forEach((_, i) => {
        const angle = startAngle + i * angleStep;
        const nextAngle = startAngle + ((i + 1) % n) * angleStep;
        gridLines.push({
          x1: CX + r * Math.cos(angle),
          y1: CY + r * Math.sin(angle),
          x2: CX + r * Math.cos(nextAngle),
          y2: CY + r * Math.sin(nextAngle),
        });
      });
    });

    const labelsList = dimensions.map((dim, i) => {
      const angle = startAngle + i * angleStep;
      const labelR = MAX_R + 18;
      const x = CX + labelR * Math.cos(angle);
      const y = CY + labelR * Math.sin(angle);
      return {
        x,
        y,
        name: dim.name,
        score: dim.current_score,
      };
    });

    return { polygons, dataPoints, gridLines, labels: labelsList };
  }, [dimensions]);

  if (dimensions.length === 0) {
    return (
      <View style={styles.placeholder}>
        <Text style={styles.placeholderText}>No dimensions yet</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`}>
        {/* Grid arcs */}
        {gridLines.map((line, i) => (
          <Line
            key={`grid-${i}`}
            x1={line.x1}
            y1={line.y1}
            x2={line.x2}
            y2={line.y2}
            stroke="#334155"
            strokeWidth={0.5}
          />
        ))}
        {/* Axis lines from center */}
        {dimensions.map((_, i) => {
          const angle = -Math.PI / 2 + (i * 2 * Math.PI) / dimensions.length;
          const x = CX + MAX_R * Math.cos(angle);
          const y = CY + MAX_R * Math.sin(angle);
          return (
            <Line
              key={`axis-${i}`}
              x1={CX}
              y1={CY}
              x2={x}
              y2={y}
              stroke="#475569"
              strokeWidth={0.5}
            />
          );
        })}
        {/* Filled segments (0-4 red, 4-7 yellow, 8-10 green) */}
        {polygons.map((seg, i) => (
          <Polygon
            key={`seg-${i}`}
            points={seg.points}
            fill={seg.fill}
            fillOpacity={0.6}
            stroke={seg.fill}
            strokeWidth={1}
          />
        ))}
        {/* Data outline */}
        {dataPoints.length > 1 && (
          <Polygon
            points={dataPoints.map((p) => `${p.x},${p.y}`).join(' ')}
            fill="none"
            stroke="#f8fafc"
            strokeWidth={1.5}
          />
        )}
        {/* Labels */}
        {labels.map((lab, i) => (
          <G key={`label-${i}`}>
            <SvgText
              x={lab.x}
              y={lab.y}
              fill="#e2e8f0"
              fontSize={10}
              fontWeight="600"
              textAnchor="middle"
              alignmentBaseline="middle"
            >
              {lab.name}
            </SvgText>
            <SvgText
              x={lab.x}
              y={lab.y + 12}
              fill="#94a3b8"
              fontSize={9}
              textAnchor="middle"
              alignmentBaseline="middle"
            >
              {lab.score.toFixed(1)}
            </SvgText>
          </G>
        ))}
      </Svg>
      <View style={styles.legend}>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: '#ef4444' }]} />
          <Text style={styles.legendText}>0–4</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: '#eab308' }]} />
          <Text style={styles.legendText}>4–7</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: '#22c55e' }]} />
          <Text style={styles.legendText}>8–10</Text>
        </View>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholder: {
    width: SIZE,
    height: SIZE,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#1e293b',
    borderRadius: 12,
  },
  placeholderText: {
    color: '#64748b',
    fontSize: 14,
  },
  legend: {
    flexDirection: 'row',
    marginTop: 12,
    gap: 16,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  legendText: {
    color: '#94a3b8',
    fontSize: 12,
  },
});
