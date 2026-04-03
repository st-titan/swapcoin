import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { useThemeStore } from '@store/theme';
import { colors, spacing, borderRadius, typography } from '@constants/theme';

export default function SettingsScreen() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const { isDarkMode, toggleTheme } = useThemeStore();
  const theme = isDarkMode ? colors.dark : colors.light;

  const toggleLanguage = () => {
    const newLang = i18n.language === 'en' ? 'zh' : 'en';
    i18n.changeLanguage(newLang);
  };

  const settingsItems = [
    {
      title: t('settings.appearance'),
      items: [
        {
          label: t('settings.darkMode'),
          value: isDarkMode,
          onValueChange: toggleTheme,
          type: 'switch',
        },
      ],
    },
    {
      title: t('settings.language'),
      items: [
        {
          label: t('settings.language'),
          value: i18n.language === 'zh' ? '中文' : 'English',
          onPress: toggleLanguage,
          type: 'action',
        },
      ],
    },
    {
      title: t('settings.privacy'),
      items: [
        {
          label: t('settings.biometricAuth'),
          value: false,
          onValueChange: () => {},
          type: 'switch',
        },
        {
          label: t('settings.hideBalance'),
          value: false,
          onValueChange: () => {},
          type: 'switch',
        },
      ],
    },
    {
      title: t('settings.notifications'),
      items: [
        {
          label: t('settings.orderUpdates'),
          value: true,
          onValueChange: () => {},
          type: 'switch',
        },
        {
          label: t('settings.priceAlerts'),
          value: false,
          onValueChange: () => {},
          type: 'switch',
        },
      ],
    },
    {
      title: t('settings.about'),
      items: [
        {
          label: t('settings.version'),
          value: '1.0.0',
          type: 'value',
        },
        {
          label: t('settings.terms'),
          onPress: () => {},
          type: 'action',
        },
        {
          label: t('settings.privacyPolicy'),
          onPress: () => {},
          type: 'action',
        },
      ],
    },
  ];

  const renderItem = (item: any) => {
    if (item.type === 'switch') {
      return (
        <View
          key={item.label}
          style={[
            styles.settingItem,
            { borderBottomColor: theme.border },
          ]}
        >
          <Text style={[styles.itemLabel, { color: theme.text }]}>
            {item.label}
          </Text>
          <Switch
            value={item.value}
            onValueChange={item.onValueChange}
            trackColor={{ false: theme.border, true: theme.primary }}
            thumbColor="#fff"
          />
        </View>
      );
    }

    if (item.type === 'action' || item.type === 'value') {
      return (
        <TouchableOpacity
          key={item.label}
          style={[
            styles.settingItem,
            { borderBottomColor: theme.border },
          ]}
          onPress={item.onPress}
          disabled={!item.onPress}
        >
          <Text style={[styles.itemLabel, { color: theme.text }]}>
            {item.label}
          </Text>
          <Text style={[styles.itemValue, { color: theme.textSecondary }]}>
            {item.value} {item.onPress && '›'}
          </Text>
        </TouchableOpacity>
      );
    }

    return null;
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.background }]}
    >
      {settingsItems.map((section) => (
        <View key={section.title} style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>
            {section.title}
          </Text>
          <View
            style={[
              styles.sectionContent,
              { backgroundColor: theme.surface },
            ]}
          >
            {section.items.map(renderItem)}
          </View>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  section: {
    marginTop: 24,
    paddingHorizontal: 16,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '600',
    textTransform: 'uppercase',
    marginBottom: 8,
    marginLeft: 16,
  },
  sectionContent: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
  },
  itemLabel: {
    fontSize: 16,
  },
  itemValue: {
    fontSize: 16,
  },
});
