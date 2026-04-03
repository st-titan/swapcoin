import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  FlatList,
  TextInput,
  Image,
  Dimensions,
} from 'react-native';
import { useTranslation } from 'react-i18next';

import { useThemeStore } from '@store/theme';
import { colors, spacing, borderRadius, typography } from '@constants/theme';
import { Currency } from '@types';

const { height } = Dimensions.get('window');

interface CurrencySelectProps {
  value: Currency | null;
  onSelect: (currency: Currency) => void;
  label?: string;
  currencies: Currency[];
  isLoading?: boolean;
}

export const CurrencySelect: React.FC<CurrencySelectProps> = ({
  value,
  onSelect,
  label,
  currencies,
  isLoading = false,
}) => {
  const { t } = useTranslation();
  const { isDarkMode } = useThemeStore();
  const theme = isDarkMode ? colors.dark : colors.light;
  
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const filteredCurrencies = currencies.filter((currency) =>
    currency.symbol.toLowerCase().includes(searchQuery.toLowerCase()) ||
    currency.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleSelect = useCallback((currency: Currency) => {
    onSelect(currency);
    setIsModalVisible(false);
    setSearchQuery('');
  }, [onSelect]);

  const renderCurrencyItem = ({ item }: { item: Currency }) => (
    <TouchableOpacity
      style={[
        styles.currencyItem,
        { borderBottomColor: theme.border },
        value?.symbol === item.symbol && { backgroundColor: theme.surfaceHighlight },
      ]}
      onPress={() => handleSelect(item)}
    >
      <Image
        source={{ uri: item.iconUrl }}
        style={styles.currencyIcon}
        defaultSource={require('@assets/icons/default-coin.png')}
      />
      <View style={styles.currencyInfo}>
        <Text style={[styles.currencySymbol, { color: theme.text }]}>
          {item.symbol}
        </Text>
        <Text style={[styles.currencyName, { color: theme.textSecondary }]}>
          {item.name}
        </Text>
      </View>
      <Text style={[styles.currencyPrice, { color: theme.textSecondary }]}>
        ${parseFloat(item.priceUsd).toFixed(2)}
      </Text>
    </TouchableOpacity>
  );

  return (
    <>
      {label && (
        <Text style={[styles.label, { color: theme.textSecondary }]}>
          {label}
        </Text>
      )}
      
      <TouchableOpacity
        style={[
          styles.selector,
          { backgroundColor: theme.surface, borderColor: theme.border },
        ]}
        onPress={() => setIsModalVisible(true)}
      >
        {value ? (
          <View style={styles.selectedCurrency}>
            <Image
              source={{ uri: value.iconUrl }}
              style={styles.selectedIcon}
              defaultSource={require('@assets/icons/default-coin.png')}
            />
            <View>
              <Text style={[styles.selectedSymbol, { color: theme.text }]}>
                {value.symbol}
              </Text>
              <Text style={[styles.selectedName, { color: theme.textSecondary }]}>
                {value.name}
              </Text>
            </View>
          </View>
        ) : (
          <Text style={[styles.placeholder, { color: theme.textMuted }]}>
            {t('swap.selectCurrency')}
          </Text>
        )}
        <Text style={[styles.chevron, { color: theme.textMuted }]}>▼</Text>
      </TouchableOpacity>

      <Modal
        visible={isModalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setIsModalVisible(false)}
      >
        <View style={[styles.modalContainer, { backgroundColor: theme.background }]}>
          <View style={[styles.modalHeader, { borderBottomColor: theme.border }]}>
            <Text style={[styles.modalTitle, { color: theme.text }]}>
              {t('swap.selectCurrency')}
            </Text>
            <TouchableOpacity onPress={() => setIsModalVisible(false)}>
              <Text style={[styles.closeButton, { color: theme.primary }]}>
                {t('common.close')}
              </Text>
            </TouchableOpacity>
          </View>

          <View style={[styles.searchContainer, { backgroundColor: theme.surface }]}>
            <TextInput
              style={[styles.searchInput, { color: theme.text }]}
              placeholder={t('swap.searchCurrency')}
              placeholderTextColor={theme.textMuted}
              value={searchQuery}
              onChangeText={setSearchQuery}
              autoCapitalize="none"
            />
          </View>

          <FlatList
            data={filteredCurrencies}
            renderItem={renderCurrencyItem}
            keyExtractor={(item) => item.symbol}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.listContent}
          />
        </View>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  label: {
    fontSize: typography.sizes.sm,
    fontFamily: typography.fontFamily.medium,
    marginBottom: spacing.sm,
  },
  selector: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.md,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
  },
  selectedCurrency: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  selectedIcon: {
    width: 40,
    height: 40,
    borderRadius: borderRadius.full,
    marginRight: spacing.md,
  },
  selectedSymbol: {
    fontSize: typography.sizes.lg,
    fontFamily: typography.fontFamily.semiBold,
  },
  selectedName: {
    fontSize: typography.sizes.sm,
    fontFamily: typography.fontFamily.regular,
  },
  placeholder: {
    fontSize: typography.sizes.base,
    fontFamily: typography.fontFamily.regular,
  },
  chevron: {
    fontSize: typography.sizes.sm,
  },
  modalContainer: {
    flex: 1,
    marginTop: height * 0.1,
    borderTopLeftRadius: borderRadius['2xl'],
    borderTopRightRadius: borderRadius['2xl'],
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.lg,
    borderBottomWidth: 1,
  },
  modalTitle: {
    fontSize: typography.sizes.xl,
    fontFamily: typography.fontFamily.semiBold,
  },
  closeButton: {
    fontSize: typography.sizes.base,
    fontFamily: typography.fontFamily.medium,
  },
  searchContainer: {
    margin: spacing.lg,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.lg,
  },
  searchInput: {
    height: 44,
    fontSize: typography.sizes.base,
    fontFamily: typography.fontFamily.regular,
  },
  listContent: {
    paddingBottom: spacing.xl,
  },
  currencyItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.lg,
    borderBottomWidth: 1,
  },
  currencyIcon: {
    width: 44,
    height: 44,
    borderRadius: borderRadius.full,
    marginRight: spacing.md,
  },
  currencyInfo: {
    flex: 1,
  },
  currencySymbol: {
    fontSize: typography.sizes.lg,
    fontFamily: typography.fontFamily.semiBold,
  },
  currencyName: {
    fontSize: typography.sizes.sm,
    fontFamily: typography.fontFamily.regular,
    marginTop: 2,
  },
  currencyPrice: {
    fontSize: typography.sizes.base,
    fontFamily: typography.fontFamily.medium,
  },
});
