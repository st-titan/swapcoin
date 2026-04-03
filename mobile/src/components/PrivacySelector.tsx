import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { useTranslation } from 'react-i18next';

import { useThemeStore } from '@store/theme';
import { colors, spacing, borderRadius, typography } from '@constants/theme';
import { PrivacyLevel } from '@types';

interface PrivacySelectorProps {
  value: PrivacyLevel;
  onChange: (level: PrivacyLevel) => void;
}

interface PrivacyOption {
  level: PrivacyLevel;
  title: string;
  description: string;
  icon: string;
  estimatedTime: string;
  fee: string;
}

export const PrivacySelector: React.FC<PrivacySelectorProps> = ({
  value,
  onChange,
}) => {
  const { t } = useTranslation();
  const { isDarkMode } = useThemeStore();
  const theme = isDarkMode ? colors.dark : colors.light;

  const options: PrivacyOption[] = [
    {
      level: 'STANDARD',
      title: t('privacy.standard.title'),
      description: t('privacy.standard.description'),
      icon: '🔓',
      estimatedTime: '~5 min',
      fee: '0.5%',
    },
    {
      level: 'ENHANCED',
      title: t('privacy.enhanced.title'),
      description: t('privacy.enhanced.description'),
      icon: '🔒',
      estimatedTime: '15-30 min',
      fee: '0.6%',
    },
    {
      level: 'MAXIMUM',
      title: t('privacy.maximum.title'),
      description: t('privacy.maximum.description'),
      icon: '🛡️',
      estimatedTime: '30-120 min',
      fee: '1.5%',
    },
  ];

  return (
    <View style={styles.container}>
      <Text style={[styles.label, { color: theme.textSecondary }]}>
        {t('privacy.selectLevel')}
      </Text>

      {options.map((option) => (
        <TouchableOpacity
          key={option.level}
          style={[
            styles.option,
            {
              backgroundColor: theme.surface,
              borderColor: value === option.level ? theme.primary : theme.border,
            },
          ]}
          onPress={() => onChange(option.level)}
          activeOpacity={0.7}
        >
          <View style={styles.header}>
            <Text style={styles.icon}>{option.icon}</Text>
            <View style={styles.titleContainer}>
              <Text style={[styles.title, { color: theme.text }]}>
                {option.title}
              </Text>
              <View style={styles.badgeContainer}>
                <View
                  style={[
                    styles.badge,
                    { backgroundColor: theme.surfaceHighlight },
                  ]}
                >
                  <Text style={[styles.badgeText, { color: theme.textSecondary }]}>
                    {option.estimatedTime}
                  </Text>
                </View>
                <View
                  style={[
                    styles.badge,
                    { backgroundColor: theme.surfaceHighlight },
                  ]}
                >
                  <Text style={[styles.badgeText, { color: theme.textSecondary }]}>
                    {option.fee}
                  </Text>
                </View>
              </View>
            </View>
            <View
              style={[
                styles.radio,
                {
                  borderColor: value === option.level ? theme.primary : theme.border,
                  backgroundColor:
                    value === option.level ? theme.primary : 'transparent',
                },
              ]}
            >
              {value === option.level && (
                <View style={styles.radioInner} />
              )}
            </View>
          </View>

          <Text style={[styles.description, { color: theme.textSecondary }]}>
            {option.description}
          </Text>

          {option.level === 'ENHANCED' && (
            <View style={[styles.protocols, { backgroundColor: theme.surfaceHighlight }]}>
              <Text style={[styles.protocolsText, { color: theme.textMuted }]}>
                {t('privacy.protocols.tornado')} • {t('privacy.protocols.coinjoin')} • {t('privacy.protocols.internal')}
              </Text>
            </View>
          )}

          {option.level === 'MAXIMUM' && (
            <View style={[styles.protocols, { backgroundColor: theme.surfaceHighlight }]}>
              <Text style={[styles.protocolsText, { color: theme.textMuted }]}>
                {t('privacy.protocols.coinparty')} • {t('privacy.protocols.bothSides')}
              </Text>
            </View>
          )}
        </TouchableOpacity>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: spacing.md,
  },
  label: {
    fontSize: typography.sizes.sm,
    fontFamily: typography.fontFamily.medium,
    marginBottom: spacing.md,
  },
  option: {
    padding: spacing.lg,
    borderRadius: borderRadius.lg,
    borderWidth: 2,
    marginBottom: spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  icon: {
    fontSize: 24,
    marginRight: spacing.md,
  },
  titleContainer: {
    flex: 1,
  },
  title: {
    fontSize: typography.sizes.lg,
    fontFamily: typography.fontFamily.semiBold,
  },
  badgeContainer: {
    flexDirection: 'row',
    marginTop: spacing.xs,
  },
  badge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.md,
    marginRight: spacing.sm,
  },
  badgeText: {
    fontSize: typography.sizes.xs,
    fontFamily: typography.fontFamily.medium,
  },
  radio: {
    width: 24,
    height: 24,
    borderRadius: borderRadius.full,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: borderRadius.full,
    backgroundColor: '#fff',
  },
  description: {
    fontSize: typography.sizes.sm,
    fontFamily: typography.fontFamily.regular,
    lineHeight: 20,
  },
  protocols: {
    marginTop: spacing.md,
    padding: spacing.sm,
    borderRadius: borderRadius.md,
  },
  protocolsText: {
    fontSize: typography.sizes.xs,
    fontFamily: typography.fontFamily.medium,
  },
});
