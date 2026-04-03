import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform } from 'react-native';
import Constants from 'expo-constants';

import { api } from './api';
import { OrderStatus } from '@types';

// Configure how notifications appear when app is in foreground
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

export interface NotificationData {
  type: 'ORDER_UPDATE' | 'PRICE_ALERT' | 'MIXING_UPDATE' | 'SYSTEM';
  orderId?: string;
  status?: OrderStatus;
  title?: string;
  body?: string;
}

class NotificationService {
  private pushToken: string | null = null;

  async registerForPushNotifications(): Promise<string | null> {
    if (!Device.isDevice) {
      console.log('Must use physical device for Push Notifications');
      return null;
    }

    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== 'granted') {
      console.log('Failed to get push token for push notification!');
      return null;
    }

    try {
      const token = await Notifications.getExpoPushTokenAsync({
        projectId: Constants.expoConfig?.extra?.eas?.projectId,
      });
      
      this.pushToken = token.data;
      console.log('Push Token:', token.data);

      // Register token with backend
      await this.registerTokenWithBackend(token.data);

      // Configure Android notification channel
      if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('default', {
          name: 'Default',
          importance: Notifications.AndroidImportance.MAX,
          vibrationPattern: [0, 250, 250, 250],
          lightColor: '#8B5CF6',
        });

        await Notifications.setNotificationChannelAsync('orders', {
          name: 'Order Updates',
          importance: Notifications.AndroidImportance.HIGH,
          vibrationPattern: [0, 250, 250, 250],
          lightColor: '#8B5CF6',
        });

        await Notifications.setNotificationChannelAsync('mixing', {
          name: 'Mixing Updates',
          importance: Notifications.AndroidImportance.DEFAULT,
          vibrationPattern: [0, 250, 250, 250],
          lightColor: '#10B981',
        });
      }

      return token.data;
    } catch (error) {
      console.error('Error getting push token:', error);
      return null;
    }
  }

  private async registerTokenWithBackend(token: string) {
    try {
      await api.registerPushToken(token);
    } catch (error) {
      console.error('Failed to register push token with backend:', error);
    }
  }

  async unregisterPushNotifications() {
    if (this.pushToken) {
      try {
        await api.unregisterPushToken(this.pushToken);
        this.pushToken = null;
      } catch (error) {
        console.error('Failed to unregister push token:', error);
      }
    }
  }

  // Local notifications for immediate feedback
  async scheduleLocalNotification(
    title: string,
    body: string,
    data?: NotificationData,
    delaySeconds: number = 0
  ) {
    await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        data,
        sound: 'default',
        badge: 1,
      },
      trigger: delaySeconds > 0 ? { seconds: delaySeconds } : null,
    });
  }

  // Schedule order status notification
  async scheduleOrderNotification(orderId: string, status: OrderStatus) {
    const notifications: Record<OrderStatus, { title: string; body: string }> = {
      CREATED: {
        title: 'Order Created 🎉',
        body: `Your order #${orderId.slice(-8)} has been created successfully.`,
      },
      PENDING_PAYMENT: {
        title: 'Awaiting Deposit ⏳',
        body: `Please send funds to complete order #${orderId.slice(-8)}.`,
      },
      DEPOSIT_CONFIRMED: {
        title: 'Deposit Confirmed ✅',
        body: `We've received your deposit for order #${orderId.slice(-8)}.`,
      },
      SWAPPING: {
        title: 'Swapping in Progress 🔄',
        body: `Your swap for order #${orderId.slice(-8)} is being processed.`,
      },
      SENDING: {
        title: 'Sending Funds 📤',
        body: `Your funds are being sent for order #${orderId.slice(-8)}.`,
      },
      COMPLETED: {
        title: 'Order Completed 🎊',
        body: `Order #${orderId.slice(-8)} has been completed successfully!`,
      },
      EXPIRED: {
        title: 'Order Expired ⏰',
        body: `Order #${orderId.slice(-8)} has expired.`,
      },
      REFUNDED: {
        title: 'Order Refunded ↩️',
        body: `Your funds for order #${orderId.slice(-8)} have been refunded.`,
      },
      FAILED: {
        title: 'Order Failed ❌',
        body: `Order #${orderId.slice(-8)} failed. Please contact support.`,
      },
    };

    const notification = notifications[status];
    if (notification) {
      await this.scheduleLocalNotification(
        notification.title,
        notification.body,
        { type: 'ORDER_UPDATE', orderId, status },
        0
      );
    }
  }

  // Schedule mixing progress notifications
  async scheduleMixingNotification(orderId: string, progress: number) {
    if (progress === 25) {
      await this.scheduleLocalNotification(
        'Mixing Started 🔒',
        `Privacy mixing has started for order #${orderId.slice(-8)}.`,
        { type: 'MIXING_UPDATE', orderId },
        0
      );
    } else if (progress === 50) {
      await this.scheduleLocalNotification(
        'Mixing 50% Complete 🔄',
        `Your privacy mixing is halfway done for order #${orderId.slice(-8)}.`,
        { type: 'MIXING_UPDATE', orderId },
        0
      );
    } else if (progress === 100) {
      await this.scheduleLocalNotification(
        'Mixing Completed ✅',
        `Privacy mixing has completed for order #${orderId.slice(-8)}.`,
        { type: 'MIXING_UPDATE', orderId },
        0
      );
    }
  }

  // Price alert notification
  async schedulePriceAlert(currency: string, targetPrice: number, currentPrice: number) {
    const isHigher = currentPrice >= targetPrice;
    await this.scheduleLocalNotification(
      `Price Alert 📈`,
      `${currency} is now $${currentPrice.toFixed(2)} (${isHigher ? 'above' : 'below'} your target of $${targetPrice.toFixed(2)})`,
      { type: 'PRICE_ALERT' },
      0
    );
  }

  // Cancel all notifications
  async cancelAllNotifications() {
    await Notifications.cancelAllScheduledNotificationsAsync();
  }

  // Cancel specific notification
  async cancelNotification(identifier: string) {
    await Notifications.cancelScheduledNotificationAsync(identifier);
  }

  // Get all scheduled notifications
  async getScheduledNotifications(): Promise<Notifications.NotificationRequest[]> {
    return await Notifications.getAllScheduledNotificationsAsync();
  }

  // Set badge count
  async setBadgeCount(count: number) {
    await Notifications.setBadgeCountAsync(count);
  }

  // Clear badge
  async clearBadge() {
    await Notifications.setBadgeCountAsync(0);
  }
}

export const notificationService = new NotificationService();
