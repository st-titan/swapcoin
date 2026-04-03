import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StatusBar } from 'expo-status-bar';

import { useThemeStore } from '@store/theme';
import { colors, spacing, borderRadius, typography } from '@constants/theme';
import { SwapForm } from '@components/SwapForm';
import { PriceChart } from '@components/PriceChart';
import { useCurrencies } from '@hooks/useCurrencies';
import { useSwapStore } from '@store/swap';

export default function HomeScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { isDarkMode } = useThemeStore();
  const theme = isDarkMode ? colors.dark : colors.light;
  const { fromCurrency } = useSwapStore();

  const [activeTab, setActiveTab] = useState<'standard' | 'privacy'>('standard');
  const [chartRange, setChartRange] = useState<'1H' | '1D' | '1W' | '1M' | '1Y'>('1D');
  const { data: currencies } = useCurrencies();

  const selectedCurrency = currencies?.find((c) => c.symbol === fromCurrency?.symbol);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
      <StatusBar style={isDarkMode ? 'light' : 'dark'} />

      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={[styles.greeting, { color: theme.textSecondary }]}>
            {t('home.greeting')}
          </Text>
          <Text style={[styles.title, { color: theme.text }]}>{t('home.title')}</Text>
        </View>
        <View style={styles.headerButtons}>
          {/* AI Agent Button */}
          <TouchableOpacity
            style={[styles.aiButton, { backgroundColor: theme.surface }]}
            onPress={() => router.push('/ai-agent')}
          >
            <Text style={styles.aiIcon}>🤖</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.settingsButton, { backgroundColor: theme.surface }]}
            onPress={() => router.push('/settings')}
          >
            <Text style={styles.settingsIcon}>⚙️</Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Price Chart */}
        {selectedCurrency && (
          <PriceChart
            currency={selectedCurrency.symbol}
            currentPrice={selectedCurrency.priceUsd}
            priceChange24h={selectedCurrency.change24h}
            data={[]} // Will be fetched from API
            onTimeRangeChange={(range) => setChartRange(range)}
          />
        )}

        {/* Tab Switcher */}
        <View style={[styles.tabContainer, { backgroundColor: theme.surface }]}>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'standard' && { backgroundColor: theme.primary }]}
            onPress={() => setActiveTab('standard')}
          >
            <Text
              style={[
                styles.tabText,
                { color: activeTab === 'standard' ? '#fff' : theme.textSecondary },
              ]}
            >
              {t('home.standard')}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'privacy' && { backgroundColor: theme.primary }]}
            onPress={() => setActiveTab('privacy')}
          >
            <Text
              style={[
                styles.tabText,
                { color: activeTab === 'privacy' ? '#fff' : theme.textSecondary },
              ]}
            >
              🔒 {t('home.privacy')}
            </Text>
          </TouchableOpacity>
        </View>

        {activeTab === 'privacy' && (
          <View style={[styles.privacyBanner, { backgroundColor: theme.surfaceHighlight }]}>
            <Text style={styles.privacyIcon}>🛡️</Text>
            <View style={styles.privacyTextContainer}>
              <Text style={[styles.privacyTitle, { color: theme.text }]}>
                {t('privacy.banner.title')}
              </Text>
              <Text style={[styles.privacyDescription, { color: theme.textSecondary }]}>
                {t('privacy.banner.description')}
              </Text>
            </View>
          </View>
        )}

        <SwapForm enablePrivacy={activeTab === 'privacy'} />

        {/* Quick Actions */}
        <View style={styles.quickActions}>
          <TouchableOpacity
            style={[styles.actionCard, { backgroundColor: theme.surface }]}
            onPress={() => router.push('/history')}
          >
            <Text style={styles.actionIcon}>📋</Text>
            <Text style={[styles.actionText, { color: theme.text }]}>
              {t('nav.history')}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionCard, { backgroundColor: theme.surface }]}
            onPress={() => router.push('/ai-agent')}
          >
            <Text style={styles.actionIcon}>🤖</Text>
            <Text style={[styles.actionText, { color: theme.text }]}>
              AI Assistant
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Bottom Navigation */}
      <View style={[styles.bottomNav, { backgroundColor: theme.surface, borderTopColor: theme.border }]}>
        <TouchableOpacity style={styles.navItem}>
          <Text style={[styles.navIcon, { color: theme.primary }]}>🏠</Text>
          <Text style={[styles.navLabel, { color: theme.primary }]}>{t('nav.swap')}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.navItem} onPress={() => router.push('/history')}>
          <Text style={[styles.navIcon, { color: theme.textMuted }]}>📋</Text>
          <Text style={[styles.navLabel, { color: theme.textMuted }]}>{t('nav.history')}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.navItem} onPress={() => router.push('/ai-agent')}>
          <Text style={[styles.navIcon, { color: theme.textMuted }]}>🤖</Text>
          <Text style={[styles.navLabel, { color: theme.textMuted }]}>AI</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.lg,
    paddingTop: spacing.xl,
  },
  greeting: {
    fontSize: typography.sizes.sm,
    fontFamily: typography.fontFamily.regular,
  },
  title: {
    fontSize: typography.sizes['2xl'],
    fontFamily: typography.fontFamily.bold,
    marginTop: spacing.xs,
  },
  headerButtons: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  aiButton: {
    width: 44,
    height: 44,
    borderRadius: borderRadius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  aiIcon: {
    fontSize: 22,
  },
  settingsButton: {
    width: 44,
    height: 44,
    borderRadius: borderRadius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingsIcon: {
    fontSize: 20,
  },
  scrollContent: {
    padding: spacing.lg,
    paddingBottom: spacing['5xl'],
  },
  tabContainer: {
    flexDirection: 'row',
    marginHorizontal: spacing.lg,
    marginBottom: spacing.lg,
    padding: spacing.xs,
    borderRadius: borderRadius.lg,
  },
  tab: {
    flex: 1,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.md,
    alignItems: 'center',
  },
  tabText: {
    fontSize: typography.sizes.base,
    fontFamily: typography.fontFamily.medium,
  },
  privacyBanner: {
    flexDirection: 'row',
    padding: spacing.lg,
    borderRadius: borderRadius.lg,
    marginBottom: spacing.lg,
  },
  privacyIcon: {
    fontSize: 24,
    marginRight: spacing.md,
  },
  privacyTextContainer: {
    flex: 1,
  },
  privacyTitle: {
    fontSize: typography.sizes.base,
    fontFamily: typography.fontFamily.semiBold,
  },
  privacyDescription: {
    fontSize: typography.sizes.sm,
    fontFamily: typography.fontFamily.regular,
    marginTop: spacing.xs,
  },
  quickActions: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.xl,
  },
  actionCard: {
    flex: 1,
    padding: spacing.lg,
    borderRadius: borderRadius.lg,
    alignItems: 'center',
  },
  actionIcon: {
    fontSize: 28,
    marginBottom: spacing.sm,
  },
  actionText: {
    fontSize: typography.sizes.sm,
    fontFamily: typography.fontFamily.medium,
  },
  bottomNav: {
    flexDirection: 'row',
    paddingVertical: spacing.md,
    borderTopWidth: 1,
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
  },
  navItem: {
    flex: 1,
    alignItems: 'center',
  },
  navIcon: {
    fontSize: 24,
  },
  navLabel: {
    fontSize: typography.sizes.xs,
    fontFamily: typography.fontFamily.medium,
    marginTop: spacing.xs,
  },
});
