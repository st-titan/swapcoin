import React, { useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { useThemeStore } from '@store/theme';
import { useSwapStore } from '@store/swap';
import { useCurrencies } from '@hooks/useCurrencies';
import { useQuote } from '@hooks/useQuote';
import { colors, spacing, borderRadius, typography } from '@constants/theme';
import { Button } from './Button';
import { CurrencySelect } from './CurrencySelect';
import { PrivacySelector } from './PrivacySelector';
import { QuoteCard } from './QuoteCard';

interface SwapFormProps {
  enablePrivacy?: boolean;
}

export const SwapForm: React.FC<SwapFormProps> = ({ enablePrivacy = false }) => {
  const { t } = useTranslation();
  const router = useRouter();
  const { isDarkMode } = useThemeStore();
  const theme = isDarkMode ? colors.dark : colors.light;

  const {
    fromCurrency,
    toCurrency,
    fromAmount,
    recipientAddress,
    privacyLevel,
    setFromCurrency,
    setToCurrency,
    setFromAmount,
    setRecipientAddress,
    setPrivacyLevel,
    swapCurrencies,
    quote,
    isLoadingQuote,
  } = useSwapStore();

  const { data: currencies = [], isLoading: isLoadingCurrencies } = useCurrencies();
  
  const { refetch: refetchQuote } = useQuote(
    {
      from: fromCurrency?.symbol || '',
      to: toCurrency?.symbol || '',
      amount: fromAmount,
    },
    {
      enabled: Boolean(fromCurrency && toCurrency && fromAmount),
    }
  );

  useEffect(() => {
    const timeout = setTimeout(() => {
      if (fromCurrency && toCurrency && fromAmount) {
        refetchQuote();
      }
    }, 500);

    return () => clearTimeout(timeout);
  }, [fromAmount, fromCurrency, toCurrency]);

  const handleSwap = useCallback(() => {
    if (enablePrivacy) {
      router.push('/privacy-swap');
    } else {
      router.push('/swap');
    }
  }, [enablePrivacy, router]);

  const isValid =
    fromCurrency &&
    toCurrency &&
    fromAmount &&
    parseFloat(fromAmount) > 0 &&
    recipientAddress;

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* From Currency */}
        <View style={styles.section}>
          <Text style={[styles.label, { color: theme.textSecondary }]}>
            {t('swap.youSend')}
          </Text>
          <View style={styles.inputRow}>
            <TextInput
              style={[
                styles.amountInput,
                {
                  backgroundColor: theme.surface,
                  color: theme.text,
                  borderColor: theme.border,
                },
              ]}
              placeholder="0.0"
              placeholderTextColor={theme.textMuted}
              value={fromAmount}
              onChangeText={setFromAmount}
              keyboardType="decimal-pad"
            />
            <CurrencySelect
              value={fromCurrency}
              onSelect={setFromCurrency}
              currencies={currencies}
              isLoading={isLoadingCurrencies}
            />
          </View>
          {fromCurrency && (
            <Text style={[styles.balanceText, { color: theme.textMuted }]}>
              {t('swap.balance')}: -- {fromCurrency.symbol}
            </Text>
          )}
        </View>

        {/* Swap Button */}
        <View style={styles.swapButtonContainer}>
          <TouchableOpacity
            style={[styles.swapButton, { backgroundColor: theme.surfaceHighlight }]}
            onPress={swapCurrencies}
          >
            <Text style={styles.swapIcon}>⇅</Text>
          </TouchableOpacity>
        </View>

        {/* To Currency */}
        <View style={styles.section}>
          <Text style={[styles.label, { color: theme.textSecondary }]}>
            {t('swap.youGet')}
          </Text>
          <View style={styles.inputRow}>
            <TextInput
              style={[
                styles.amountInput,
                {
                  backgroundColor: theme.surface,
                  color: theme.text,
                  borderColor: theme.border,
                },
              ]}
              placeholder="0.0"
              placeholderTextColor={theme.textMuted}
              value={quote?.toAmount || ''}
              editable={false}
            />
            <CurrencySelect
              value={toCurrency}
              onSelect={setToCurrency}
              currencies={currencies}
              isLoading={isLoadingCurrencies}
            />
          </View>
        </View>

        {/* Quote Card */}
        {quote && <QuoteCard quote={quote} isLoading={isLoadingQuote} />}

        {/* Privacy Selector */}
        {enablePrivacy && (
          <PrivacySelector value={privacyLevel} onChange={setPrivacyLevel} />
        )}

        {/* Recipient Address */}
        <View style={styles.section}>
          <Text style={[styles.label, { color: theme.textSecondary }]}>
            {t('swap.recipientAddress')}
          </Text>
          <View style={styles.addressInputContainer}>
            <TextInput
              style={[
                styles.addressInput,
                {
                  backgroundColor: theme.surface,
                  color: theme.text,
                  borderColor: theme.border,
                },
              ]}
              placeholder={t('swap.enterAddress')}
              placeholderTextColor={theme.textMuted}
              value={recipientAddress}
              onChangeText={setRecipientAddress}
              multiline
              numberOfLines={2}
            />
            <TouchableOpacity
              style={[styles.scanButton, { backgroundColor: theme.surfaceHighlight }]}
              onPress={() => router.push('/scan')}
            >
              <Text style={styles.scanIcon}>📷</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Submit Button */}
        <Button
          title={enablePrivacy ? t('privacy.createPrivateSwap') : t('swap.swapNow')}
          onPress={handleSwap}
          disabled={!isValid || isLoadingQuote}
          isLoading={isLoadingQuote}
          fullWidth
          size="lg"
          style={styles.submitButton}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    padding: spacing.lg,
  },
  section: {
    marginBottom: spacing.lg,
  },
  label: {
    fontSize: typography.sizes.sm,
    fontFamily: typography.fontFamily.medium,
    marginBottom: spacing.sm,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  amountInput: {
    flex: 1,
    height: 56,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    fontSize: typography.sizes['2xl'],
    fontFamily: typography.fontFamily.semiBold,
  },
  balanceText: {
    fontSize: typography.sizes.sm,
    fontFamily: typography.fontFamily.regular,
    marginTop: spacing.sm,
  },
  swapButtonContainer: {
    alignItems: 'center',
    marginVertical: spacing.sm,
  },
  swapButton: {
    width: 48,
    height: 48,
    borderRadius: borderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  swapIcon: {
    fontSize: 24,
  },
  addressInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  addressInput: {
    flex: 1,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    fontSize: typography.sizes.sm,
    fontFamily: typography.fontFamily.regular,
    minHeight: 64,
  },
  scanButton: {
    width: 48,
    height: 48,
    borderRadius: borderRadius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scanIcon: {
    fontSize: 20,
  },
  submitButton: {
    marginTop: spacing.xl,
  },
});
