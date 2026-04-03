import { useEffect, useCallback, useState, useRef } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import Toast from 'react-native-toast-message';
import * as SplashScreen from 'expo-splash-screen';
import * as Notifications from 'expo-notifications';
import { View, StyleSheet, AppState } from 'react-native';

import { useThemeStore } from '@store/theme';
import { colors } from '@constants/theme';
import { toastConfig } from '@components/Toast';
import i18n from '@i18n/config';
import { I18nextProvider } from 'react-i18next';
import { notificationService, NotificationData } from '@services/notifications';
import { biometricService } from '@services/biometric';
import { useRouter } from 'expo-router';

SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 2,
      staleTime: 1000 * 60 * 5,
    },
  },
});

// Notification handler
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

export default function RootLayout() {
  const { isDarkMode } = useThemeStore();
  const theme = isDarkMode ? colors.dark : colors.light;
  const [appIsReady, setAppIsReady] = useState(false);
  const router = useRouter();
  const notificationListener = useRef<any>();
  const responseListener = useRef<any>();

  useEffect(() => {
    async function prepare() {
      try {
        // Initialize notifications
        await notificationService.registerForPushNotifications();

        // Listen for incoming notifications
        notificationListener.current = Notifications.addNotificationReceivedListener(
          (notification) => {
            const data = notification.request.content.data as NotificationData;
            handleNotification(data);
          }
        );

        // Listen for notification responses (when user taps notification)
        responseListener.current = Notifications.addNotificationResponseReceivedListener(
          (response) => {
            const data = response.notification.request.content.data as NotificationData;
            handleNotificationResponse(data);
          }
        );

        // Check biometric availability
        await biometricService.checkAvailability();

        // App state listener for biometric unlock
        const appStateListener = AppState.addEventListener('change', (nextAppState) => {
          if (nextAppState === 'background') {
            // App went to background
          } else if (nextAppState === 'active') {
            // App came to foreground - could trigger biometric auth here
          }
        });

        await new Promise((resolve) => setTimeout(resolve, 500));

        return () => {
          notificationListener.current?.remove();
          responseListener.current?.remove();
          appStateListener.remove();
        };
      } catch (e) {
        console.warn(e);
      } finally {
        setAppIsReady(true);
      }
    }

    prepare();
  }, []);

  const handleNotification = (data: NotificationData) => {
    switch (data.type) {
      case 'ORDER_UPDATE':
        // Show toast for order updates
        if (data.status) {
          Toast.show({
            type: 'success',
            text1: 'Order Update',
            text2: `Order #${data.orderId?.slice(-8)} is now ${data.status}`,
          });
        }
        break;
      case 'MIXING_UPDATE':
        Toast.show({
          type: 'info',
          text1: 'Mixing Update',
          text2: 'Your privacy mixing has progressed',
        });
        break;
      case 'PRICE_ALERT':
        Toast.show({
          type: 'info',
          text1: 'Price Alert',
          text2: data.body,
        });
        break;
    }
  };

  const handleNotificationResponse = (data: NotificationData) => {
    // Navigate based on notification type
    switch (data.type) {
      case 'ORDER_UPDATE':
      case 'MIXING_UPDATE':
        if (data.orderId) {
          router.push(`/order/${data.orderId}`);
        }
        break;
    }
  };

  const onLayoutRootView = useCallback(async () => {
    if (appIsReady) {
      await SplashScreen.hideAsync();
    }
  }, [appIsReady]);

  if (!appIsReady) {
    return null;
  }

  return (
    <View style={styles.container} onLayout={onLayoutRootView}>
      <GestureHandlerRootView style={styles.container}>
        <I18nextProvider i18n={i18n}>
          <QueryClientProvider client={queryClient}>
            <SafeAreaProvider>
              <Stack
                screenOptions={{
                  headerStyle: {
                    backgroundColor: isDarkMode ? colors.dark.background : colors.light.background,
                  },
                  headerTintColor: isDarkMode ? colors.dark.text : colors.light.text,
                  contentStyle: {
                    backgroundColor: isDarkMode ? colors.dark.background : colors.light.background,
                  },
                }}
              >
                <Stack.Screen name="index" options={{ headerShown: false }} />
                <Stack.Screen name="swap" options={{ title: 'Swap', presentation: 'modal' }} />
                <Stack.Screen name="privacy-swap" options={{ title: 'Privacy Swap', presentation: 'modal' }} />
                <Stack.Screen name="order/[id]" options={{ title: 'Order Details' }} />
                <Stack.Screen name="history" options={{ title: 'History' }} />
                <Stack.Screen name="settings" options={{ title: 'Settings' }} />
                <Stack.Screen name="scan" options={{ title: 'Scan QR Code', presentation: 'modal' }} />
                <Stack.Screen name="ai-agent" options={{ title: 'AI Assistant', presentation: 'modal' }} />
              </Stack>
              <StatusBar style={isDarkMode ? 'light' : 'dark'} />
              <Toast config={toastConfig} />
            </SafeAreaProvider>
          </QueryClientProvider>
        </I18nextProvider>
      </GestureHandlerRootView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
