import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { useThemeStore } from '@store/theme';
import { useOrder } from '@hooks/useOrder';
import { colors, spacing, borderRadius, typography } from '@constants/theme';
import { PrivacySwapOrder } from '@types';

const statusConfig: Record<string, { icon: string; color: string; label: string }> = {
  CREATED: { icon: '🆕', color: '#8B5CF6', label: 'Created' },
  PENDING_PAYMENT: { icon: '⏳', color: '#F59E0B', label: 'Awaiting Deposit' },
  DEPOSIT_CONFIRMED: { icon: '✅', color: '#22C55E', label: 'Deposit Confirmed' },
  SWAPPING: { icon: '🔄', color: '#3B82F6', label: 'Swapping' },
  SENDING: { icon: '📤', color: '#3B82F6', label: 'Sending' },
  COMPLETED: { icon: '🎉', color: '#22C55E', label: 'Completed' },
  EXPIRED: { icon: '⏰', color: '#6B7280', label: 'Expired' },
  REFUNDED: { icon: '↩️', color: '#F59E0B', label: 'Refunded' },
  FAILED: { icon: '❌', color: '#EF4444', label: 'Failed' },
};

const statusSteps = [
  { key: 'CREATED', label: 'Order Created' },
  { key: 'PENDING_PAYMENT', label: 'Awaiting Deposit' },
  { key: 'DEPOSIT_CONFIRMED', label: 'Deposit Confirmed' },
  { key: 'SWAPPING', label: 'Swapping' },
  { key: 'SENDING', label: 'Sending' },
  { key: 'COMPLETED', label: 'Completed' },
];

export default function OrderDetailScreen() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { isDarkMode } = useThemeStore();
  const theme = isDarkMode ? colors.dark : colors.light;

  const { data: order, isLoading, refetch } = useOrder(id);
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  };

  if (isLoading || !order) {
    return (
      <View style={[styles.container, { backgroundColor: theme.background }]}>
        <Text style={[styles.loadingText, { color: theme.textMuted }]}>Loading...</Text>
      </View>
    );
  }

  const isPrivacyOrder = 'privacyLevel' in order;
  const privacyOrder = order as PrivacySwapOrder;

  const renderStatusTimeline = () => {
    const currentStep = statusSteps.findIndex((s) => s.key === order.status);

    return (
      <View style={styles.timeline}>
        {statusSteps.map((step, index) => {
          const isActive = index <= currentStep;
          return (
            <View key={step.key} style={styles.timelineStep}>
              <View
                style={[
                  styles.timelineDot,
                  {
                    backgroundColor: isActive ? theme.success : theme.border,
                  },
                ]}
              />
              {index < statusSteps.length - 1 && (
                <View
                  style={[
                    styles.timelineLine,
                    {
                      backgroundColor: index < currentStep ? theme.success : theme.border,
                    },
                  ]}
                />
              )}
              <Text style={[styles.timelineLabel, { color: isActive ? theme.text : theme.textMuted }]}>
                {step.label}
              </Text>
            </View>
          );
        })}
      </View>
    );
  };

  const status = statusConfig[order.status] || statusConfig.CREATED;

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.background }]}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      {/* Order Header */}
      <View style={[styles.header, { backgroundColor: theme.surface }]}>
        <View style={[styles.statusIcon, { backgroundColor: status.color + '20' }]}>
          <Text style={styles.statusIconText}>{status.icon}</Text>
        </View>
        <Text style={[styles.statusText, { color: status.color }]}>{status.label}</Text>
        <Text style={[styles.orderId, { color: theme.textMuted }]}>Order #{order.orderId}</Text>
      </View>

      {/* Timeline */}
      <View style={[styles.section, { backgroundColor: theme.surface }]}>
        <Text style={[styles.sectionTitle, { color: theme.text }]}>Progress</Text>
        {renderStatusTimeline()}
      </View>

      {/* Mixing Status */}
      {isPrivacyOrder && (
        <View style={[styles.mixingCard, { backgroundColor: theme.surface }]}>
          <Text style={styles.mixingIcon}>🔒</Text>
          <Text style={[styles.mixingTitle, { color: theme.text }]}>Privacy Mixing</Text>
          <Text style={[styles.anonymityScore, { color: theme.success }]}>
            Anonymity Score: {privacyOrder.anonymityScore}/100
          </Text>
        </View>
      )}

      {/* Details */}
      <View style={[styles.section, { backgroundColor: theme.surface }]}>
        <Text style={[styles.sectionTitle, { color: theme.text }]}>Order Details</Text>
        <View style={styles.detailRow}>
          <Text style={[styles.detailLabel, { color: theme.textSecondary }]}>You Send</Text>
          <Text style={[styles.detailValue, { color: theme.text }]}>
            {order.fromAmount} {order.fromCurrency}
          </Text>
        </View>
        <View style={styles.detailRow}>
          <Text style={[styles.detailLabel, { color: theme.textSecondary }]}>You Get</Text>
          <Text style={[styles.detailValue, { color: theme.text }]}>
            {order.toAmount} {order.toCurrency}
          </Text>
        </View>
        {isPrivacyOrder && (
          <View style={styles.detailRow}>
            <Text style={[styles.detailLabel, { color: theme.textSecondary }]}>Privacy Level</Text>
            <Text style={[styles.detailValue, { color: theme.primary }]}>
              {privacyOrder.privacyLevel}
            </Text>
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingText: {
    fontSize: 16,
    textAlign: 'center',
    marginTop: 50,
  },
  header: {
    alignItems: 'center',
    padding: 32,
    marginBottom: 16,
  },
  statusIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  statusIconText: {
    fontSize: 40,
  },
  statusText: {
    fontSize: 20,
    fontWeight: '600',
    marginBottom: 4,
  },
  orderId: {
    fontSize: 14,
  },
  section: {
    marginHorizontal: 16,
    marginBottom: 16,
    padding: 16,
    borderRadius: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 16,
  },
  timeline: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    position: 'relative',
  },
  timelineStep: {
    alignItems: 'center',
    flex: 1,
  },
  timelineDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
  },
  timelineLine: {
    position: 'absolute',
    top: 7,
    left: '50%',
    right: '-50%',
    height: 2,
  },
  timelineLabel: {
    fontSize: 10,
    marginTop: 8,
    textAlign: 'center',
  },
  mixingCard: {
    marginHorizontal: 16,
    marginBottom: 16,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  mixingIcon: {
    fontSize: 32,
    marginBottom: 8,
  },
  mixingTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  anonymityScore: {
    fontSize: 14,
    fontWeight: '500',
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  detailLabel: {
    fontSize: 14,
  },
  detailValue: {
    fontSize: 14,
    fontWeight: '500',
  },
});
