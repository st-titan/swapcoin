import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { useThemeStore } from '@store/theme';
import { useOrderHistory } from '@hooks/useOrder';
import { colors, spacing, borderRadius, typography } from '@constants/theme';
import { SwapOrder, OrderStatus } from '@types';

const statusConfig: Record<OrderStatus, { icon: string; color: string }> = {
  CREATED: { icon: '🆕', color: '#8B5CF6' },
  PENDING_PAYMENT: { icon: '⏳', color: '#F59E0B' },
  DEPOSIT_CONFIRMED: { icon: '✅', color: '#22C55E' },
  SWAPPING: { icon: '🔄', color: '#3B82F6' },
  SENDING: { icon: '📤', color: '#3B82F6' },
  COMPLETED: { icon: '🎉', color: '#22C55E' },
  EXPIRED: { icon: '⏰', color: '#6B7280' },
  REFUNDED: { icon: '↩️', color: '#F59E0B' },
  FAILED: { icon: '❌', color: '#EF4444' },
};

export default function HistoryScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { isDarkMode } = useThemeStore();
  const theme = isDarkMode ? colors.dark : colors.light;

  const { data: orders = [], isLoading, refetch } = useOrderHistory();

  const renderOrderItem = ({ item }: { item: SwapOrder }) => {
    const status = statusConfig[item.status];

    return (
      <TouchableOpacity
        style={[styles.orderItem, { backgroundColor: theme.surface }]}
        onPress={() => router.push(`/order/${item.orderId}`)}
      >
        <View style={styles.orderHeader}>
          <View
            style={[
              styles.statusBadge,
              { backgroundColor: status.color + '20' },
            ]}
          >
            <Text style={styles.statusIcon}>{status.icon}</Text>
          </View>
          <View style={styles.orderInfo}>
            <Text style={[styles.orderPair, { color: theme.text }]}>
              {item.fromCurrency} → {item.toCurrency}
            </Text>
            <Text style={[styles.orderDate, { color: theme.textSecondary }]}>
              {new Date(item.createdAt).toLocaleDateString()}
            </Text>
          </View>
          <Text style={[styles.orderAmount, { color: theme.text }]}>
            {item.fromAmount} {item.fromCurrency}
          </Text>
        </View>

        <View style={styles.orderDetails}>
          <View style={styles.detailItem}>
            <Text style={[styles.detailLabel, { color: theme.textSecondary }]}>
              Status
            </Text>
            <Text style={[styles.detailValue, { color: status.color }]}>
              {item.status}
            </Text>
          </View>
          <View style={styles.detailItem}>
            <Text style={[styles.detailLabel, { color: theme.textSecondary }]}>
              Receive
            </Text>
            <Text style={[styles.detailValue, { color: theme.text }]}>
              {item.toAmount || '--'} {item.toCurrency}
            </Text>
          </View>
          <View style={styles.detailItem}>
            <Text style={[styles.detailLabel, { color: theme.textSecondary }]}>
              Order ID
            </Text>
            <Text
              style={[styles.detailValue, { color: theme.text }]}
              numberOfLines={1}
            >
              #{item.orderId.slice(-8)}
            </Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <Text style={styles.emptyIcon}>📋</Text>
      <Text style={[styles.emptyTitle, { color: theme.text }]}>
        No orders yet
      </Text>
      <Text style={[styles.emptyDescription, { color: theme.textSecondary }]}>
        Your swap history will appear here
      </Text>
    </View>
  );

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <FlatList
        data={orders}
        renderItem={renderOrderItem}
        keyExtractor={(item) => item.orderId}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl refreshing={isLoading} onRefresh={refetch} />
        }
        ListEmptyComponent={!isLoading ? renderEmptyState : null}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  listContent: {
    padding: 16,
  },
  orderItem: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
  },
  orderHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  statusBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusIcon: {
    fontSize: 20,
  },
  orderInfo: {
    flex: 1,
    marginLeft: 12,
  },
  orderPair: {
    fontSize: 16,
    fontWeight: '600',
  },
  orderDate: {
    fontSize: 13,
    marginTop: 2,
  },
  orderAmount: {
    fontSize: 16,
    fontWeight: '600',
  },
  orderDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.05)',
  },
  detailItem: {
    flex: 1,
  },
  detailLabel: {
    fontSize: 12,
    marginBottom: 4,
  },
  detailValue: {
    fontSize: 14,
    fontWeight: '500',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 100,
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '600',
    marginBottom: 8,
  },
  emptyDescription: {
    fontSize: 14,
    textAlign: 'center',
  },
});
