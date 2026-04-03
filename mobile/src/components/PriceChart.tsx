import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  TouchableOpacity,
} from 'react-native';
import Svg, {
  Path,
  Line,
  Circle,
  Defs,
  LinearGradient,
  Stop,
} from 'react-native-svg';

import { useThemeStore } from '@store/theme';
import { colors, spacing, borderRadius, typography } from '@constants/theme';

const { width } = Dimensions.get('window');
const CHART_WIDTH = width - spacing.lg * 2;
const CHART_HEIGHT = 200;

type TimeRange = '1H' | '1D' | '1W' | '1M' | '1Y';

interface PricePoint {
  timestamp: number;
  price: number;
}

interface PriceChartProps {
  data: PricePoint[];
  currency: string;
  currentPrice: string;
  priceChange24h: string;
  onTimeRangeChange?: (range: TimeRange) => void;
}

export const PriceChart: React.FC<PriceChartProps> = ({
  data,
  currency,
  currentPrice,
  priceChange24h,
  onTimeRangeChange,
}) => {
  const { isDarkMode } = useThemeStore();
  const theme = isDarkMode ? colors.dark : colors.light;
  const [selectedRange, setSelectedRange] = React.useState<TimeRange>('1D');

  const isPositive = parseFloat(priceChange24h) >= 0;
  const chartColor = isPositive ? theme.success : theme.error;

  // Calculate chart path
  const calculatePath = () => {
    if (data.length < 2) return '';

    const minPrice = Math.min(...data.map((d) => d.price));
    const maxPrice = Math.max(...data.map((d) => d.price));
    const priceRange = maxPrice - minPrice || 1;

    const xScale = CHART_WIDTH / (data.length - 1);
    const yScale = CHART_HEIGHT / priceRange;

    let path = `M 0 ${CHART_HEIGHT - (data[0].price - minPrice) * yScale}`;

    for (let i = 1; i < data.length; i++) {
      const x = i * xScale;
      const y = CHART_HEIGHT - (data[i].price - minPrice) * yScale;
      path += ` L ${x} ${y}`;
    }

    return path;
  };

  // Calculate area path for gradient fill
  const calculateAreaPath = () => {
    if (data.length < 2) return '';

    const minPrice = Math.min(...data.map((d) => d.price));
    const maxPrice = Math.max(...data.map((d) => d.price));
    const priceRange = maxPrice - minPrice || 1;

    const xScale = CHART_WIDTH / (data.length - 1);
    const yScale = CHART_HEIGHT / priceRange;

    let path = `M 0 ${CHART_HEIGHT}`;
    path += ` L 0 ${CHART_HEIGHT - (data[0].price - minPrice) * yScale}`;

    for (let i = 1; i < data.length; i++) {
      const x = i * xScale;
      const y = CHART_HEIGHT - (data[i].price - minPrice) * yScale;
      path += ` L ${x} ${y}`;
    }

    path += ` L ${CHART_WIDTH} ${CHART_HEIGHT}`;
    path += ' Z';

    return path;
  };

  const timeRanges: TimeRange[] = ['1H', '1D', '1W', '1M', '1Y'];

  const handleRangeChange = (range: TimeRange) => {
    setSelectedRange(range);
    onTimeRangeChange?.(range);
  };

  // Generate sample data if no data provided
  const chartData =
    data.length > 0
      ? data
      : Array.from({ length: 24 }, (_, i) => ({
          timestamp: Date.now() - (23 - i) * 3600000,
          price: 100 + Math.sin(i * 0.5) * 10 + Math.random() * 5,
        }));

  return (
    <View style={[styles.container, { backgroundColor: theme.surface }]}>
      {/* Price Header */}
      <View style={styles.header}>
        <View>
          <Text style={[styles.price, { color: theme.text }]}>
            ${parseFloat(currentPrice).toLocaleString('en-US', {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}
          </Text>
          <View style={styles.changeContainer}>
            <Text
              style={[
                styles.change,
                { color: chartColor },
              ]}
            >
              {isPositive ? '+' : ''}
              {parseFloat(priceChange24h).toFixed(2)}%
            </Text>
            <Text style={[styles.changeLabel, { color: theme.textSecondary }]}>
              Past 24h
            </Text>
          </View>
        </View>
        <View style={[styles.currencyBadge, { backgroundColor: theme.surfaceHighlight }]}>
          <Text style={[styles.currencyText, { color: theme.text }]}>{currency}</Text>
        </View>
      </View>

      {/* Chart */}
      <View style={styles.chartContainer}>
        <Svg width={CHART_WIDTH} height={CHART_HEIGHT}>
          <Defs>
            <LinearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={chartColor} stopOpacity="0.3" />
              <Stop offset="1" stopColor={chartColor} stopOpacity="0" />
            </LinearGradient>
          </Defs>

          {/* Area fill */}
          <Path d={calculateAreaPath()} fill="url(#areaGradient)" />

          {/* Line */}
          <Path
            d={calculatePath()}
            fill="none"
            stroke={chartColor}
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Current price indicator */}
          {chartData.length > 0 && (
            <>
              <Line
                x1={0}
                y1={
                  CHART_HEIGHT -
                  ((chartData[chartData.length - 1].price -
                    Math.min(...chartData.map((d) => d.price))) /
                    (Math.max(...chartData.map((d) => d.price)) -
                      Math.min(...chartData.map((d) => d.price))))) *
                    CHART_HEIGHT
                }
                x2={CHART_WIDTH}
                y2={
                  CHART_HEIGHT -
                  ((chartData[chartData.length - 1].price -
                    Math.min(...chartData.map((d) => d.price))) /
                    (Math.max(...chartData.map((d) => d.price)) -
                      Math.min(...chartData.map((d) => d.price))))) *
                    CHART_HEIGHT
                }
                stroke={chartColor}
                strokeWidth={1}
                strokeDasharray="4 4"
                opacity={0.5}
              />
              <Circle
                cx={CHART_WIDTH}
                cy={
                  CHART_HEIGHT -
                  ((chartData[chartData.length - 1].price -
                    Math.min(...chartData.map((d) => d.price))) /
                    (Math.max(...chartData.map((d) => d.price)) -
                      Math.min(...chartData.map((d) => d.price))))) *
                    CHART_HEIGHT
                }
                r={6}
                fill={chartColor}
              />
            </>
          )}
        </Svg>
      </View>

      {/* Time Range Selector */}
      <View style={styles.timeRangeContainer}>
        {timeRanges.map((range) => (
          <TouchableOpacity
            key={range}
            style={[
              styles.timeRangeButton,
              selectedRange === range && {
                backgroundColor: theme.surfaceHighlight,
              },
            ]}
            onPress={() => handleRangeChange(range)}
          >
            <Text
              style={[
                styles.timeRangeText,
                {
                  color:
                    selectedRange === range ? theme.text : theme.textSecondary,
                },
              ]}
            >
              {range}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Stats */}
      <View style={styles.statsContainer}>
        <View style={styles.stat}>
          <Text style={[styles.statLabel, { color: theme.textSecondary }]}>
            High (24h)
          </Text>
          <Text style={[styles.statValue, { color: theme.text }]}>
            ${(parseFloat(currentPrice) * 1.05).toFixed(2)}
          </Text>
        </View>
        <View style={styles.stat}>
          <Text style={[styles.statLabel, { color: theme.textSecondary }]}>
            Low (24h)
          </Text>
          <Text style={[styles.statValue, { color: theme.text }]}>
            ${(parseFloat(currentPrice) * 0.95).toFixed(2)}
          </Text>
        </View>
        <View style={styles.stat}>
          <Text style={[styles.statLabel, { color: theme.textSecondary }]}>
            Volume (24h)
          </Text>
          <Text style={[styles.statValue, { color: theme.text }]}>
            $2.4B
          </Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: spacing.lg,
    borderRadius: borderRadius.lg,
    marginHorizontal: spacing.lg,
    marginBottom: spacing.lg,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.lg,
  },
  price: {
    fontSize: typography.sizes['3xl'],
    fontFamily: typography.fontFamily.bold,
  },
  changeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.xs,
  },
  change: {
    fontSize: typography.sizes.base,
    fontFamily: typography.fontFamily.semiBold,
  },
  changeLabel: {
    fontSize: typography.sizes.sm,
    fontFamily: typography.fontFamily.regular,
    marginLeft: spacing.sm,
  },
  currencyBadge: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.md,
  },
  currencyText: {
    fontSize: typography.sizes.base,
    fontFamily: typography.fontFamily.semiBold,
  },
  chartContainer: {
    alignItems: 'center',
    marginVertical: spacing.lg,
  },
  timeRangeContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.lg,
  },
  timeRangeButton: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.md,
  },
  timeRangeText: {
    fontSize: typography.sizes.sm,
    fontFamily: typography.fontFamily.medium,
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.05)',
  },
  stat: {
    alignItems: 'center',
  },
  statLabel: {
    fontSize: typography.sizes.xs,
    fontFamily: typography.fontFamily.regular,
    marginBottom: spacing.xs,
  },
  statValue: {
    fontSize: typography.sizes.base,
    fontFamily: typography.fontFamily.semiBold,
  },
});
