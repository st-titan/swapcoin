import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';

import { useThemeStore } from '@store/theme';
import { colors, spacing, borderRadius, typography } from '@constants/theme';
import { Quote } from '@types';

interface QuoteCardProps {
  quote: Quote;
  isLoading?: boolean;
}

export const QuoteCard: React.FC<QuoteCardProps> = ({ quote, isLoading = false }) => {
  const { t } = useTranslation();
  const { isDarkMode } = useThemeStore();
  const theme = isDarkMode ? colors.dark : colors.light;

  if (isLoading) {
    return (
      <Animated.View
        entering={FadeIn}
        exiting={FadeOut}
        style={[styles.container, { backgroundColor: theme.surface }]}
      >
        <Text style={[styles.loadingText, { color: theme.textMuted }]}>
          {t('swap.gettingQuote')}...
        </Text>
      </Animated.View>
    );
  }

  const formatTime = (timestamp: number) => {
    const date = new Date(timestamp * 1000);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <Animated.View
      entering={FadeIn}
      exiting={FadeOut}
      style={[styles.container, { backgroundColor: theme.surface }]}
    >
      {/* Rate */}
      <View style={styles.row}>
        <Text style={[styles.label, { color: theme.textSecondary }]}>
          {t('swap.rate')}
        </Text>
        <Text style={[styles.value, { color: theme.text }]}>
          1 {quote.fromCurrency} = {parseFloat(quote.exchangeRate).toFixed(6)} {quote.toCurrency}
        </Text>
      </View>

      {/* Service Fee */}
      <View style={styles.row}>
        <Text style={[styles.label, { color: theme.textSecondary }]}>
          {t('swap.serviceFee')}
        </Text>
        <Text style={[styles.value, { color: theme.text }]}>
          {quote.serviceFee} {quote.toCurrency}
        </Text>
      </View>

      {/* Network Fee */}
      <View style={styles.row}>
        <Text style={[styles.label, { color: theme.textSecondary }]}>
          {t('swap.networkFee')}
        </Text>
        <Text style={[styles.value, { color: theme.text }]}>
          {quote.networkFee} {quote.toCurrency}
        </Text>
      </View>

      {/* Divider */}
      <View style={[styles.divider, { backgroundColor: theme.border }]} />

      {/* You Receive */}
      <View style={styles.row}>
        <Text style={[styles.label, { color: theme.textSecondary }]}>
          {t('swap.youReceive')}
        </Text>
        <Text style={[styles.totalValue, { color: theme.success }]}>
          {parseFloat(quote.toAmount).toFixed(8)} {quote.toCurrency}
        </Text>
      </View>

      {/* Valid Until */}
      <View style={[styles.validUntil, { backgroundColor: theme.surfaceHighlight }]}>
        <Text style={[styles.validUntilText, { color: theme.textMuted }]}>
          {t('swap.validUntil')} {formatTime(quote.validUntil)}
        </Text>
        <Text style={[styles.timeEstimate, { color: theme.textMuted }]}>
          ⏱️ ~{quote.estimatedTimeMinutes} min
        </Text>
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: spacing.lg,
    borderRadius: borderRadius.lg,
    marginBottom: spacing.lg,
  },
  loadingText: {
    fontSize: typography.sizes.base,
    fontFamily: typography.fontFamily.medium,
    textAlign: 'center',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  label: {
    fontSize: typography.sizes.sm,
    fontFamily: typography.fontFamily.regular,
  },
  value: {
    fontSize: typography.sizes.sm,
    fontFamily: typography.fontFamily.medium,
  },
  totalValue: {
    fontSize: typography.sizes.lg,
    fontFamily: typography.fontFamily.semiBold,
  },
  divider: {
    height: 1,
    marginVertical: spacing.md,
  },
  validUntil: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: spacing.md,
    borderRadius: borderRadius.md,
    marginTop: spacing.md,
  },
  validUntilText: {
    fontSize: typography.sizes.sm,
    fontFamily: typography.fontFamily.regular,
  },
  timeEstimate: {
    fontSize: typography.sizes.sm,
    fontFamily: typography.fontFamily.medium,
  },
});
