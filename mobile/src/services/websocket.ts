import { EventEmitter } from 'events';

import { SwapOrder, Notification } from '@types';

type WebSocketEvent = 
  | 'order.created'
  | 'order.deposit_detected'
  | 'order.swapping'
  | 'order.completed'
  | 'order.failed'
  | 'price.update'
  | 'mixing.progress'
  | 'mixing.completed'
  | 'notification';

interface WebSocketMessage {
  type: WebSocketEvent;
  data: any;
  timestamp: number;
}

class WebSocketService extends EventEmitter {
  private ws: WebSocket | null = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectDelay = 1000;
  private heartbeatInterval: NodeJS.Timeout | null = null;
  private url: string;

  constructor() {
    super();
    this.url = process.env.EXPO_PUBLIC_WS_URL || 'wss://api.swapcoin.io/ws';
  }

  connect(orderId?: string) {
    try {
      const url = orderId ? `${this.url}/orders/${orderId}` : this.url;
      this.ws = new WebSocket(url);

      this.ws.onopen = () => {
        console.log('WebSocket connected');
        this.reconnectAttempts = 0;
        this.startHeartbeat();
        this.emit('connected');
      };

      this.ws.onmessage = (event) => {
        try {
          const message: WebSocketMessage = JSON.parse(event.data);
          this.handleMessage(message);
        } catch (error) {
          console.error('WebSocket message parse error:', error);
        }
      };

      this.ws.onclose = () => {
        console.log('WebSocket disconnected');
        this.stopHeartbeat();
        this.emit('disconnected');
        this.reconnect(orderId);
      };

      this.ws.onerror = (error) => {
        console.error('WebSocket error:', error);
        this.emit('error', error);
      };
    } catch (error) {
      console.error('WebSocket connection error:', error);
      this.reconnect(orderId);
    }
  }

  private reconnect(orderId?: string) {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.error('Max reconnection attempts reached');
      this.emit('maxReconnectReached');
      return;
    }

    this.reconnectAttempts++;
    const delay = this.reconnectDelay * Math.pow(2, this.reconnectAttempts - 1);

    console.log(`Reconnecting in ${delay}ms (attempt ${this.reconnectAttempts})`);

    setTimeout(() => {
      this.connect(orderId);
    }, delay);
  }

  private startHeartbeat() {
    this.heartbeatInterval = setInterval(() => {
      if (this.ws?.readyState === WebSocket.OPEN) {
        this.ws.send(JSON.stringify({ type: 'ping' }));
      }
    }, 30000);
  }

  private stopHeartbeat() {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = null;
    }
  }

  private handleMessage(message: WebSocketMessage) {
    switch (message.type) {
      case 'order.created':
        this.emit('orderCreated', message.data as SwapOrder);
        break;
      case 'order.deposit_detected':
        this.emit('depositDetected', message.data);
        break;
      case 'order.swapping':
        this.emit('orderSwapping', message.data);
        break;
      case 'order.completed':
        this.emit('orderCompleted', message.data as SwapOrder);
        break;
      case 'order.failed':
        this.emit('orderFailed', message.data);
        break;
      case 'price.update':
        this.emit('priceUpdate', message.data);
        break;
      case 'mixing.progress':
        this.emit('mixingProgress', message.data);
        break;
      case 'mixing.completed':
        this.emit('mixingCompleted', message.data);
        break;
      case 'notification':
        this.emit('notification', message.data as Notification);
        break;
      default:
        this.emit('message', message);
    }
  }

  subscribeToOrder(orderId: string) {
    this.send({ type: 'subscribe', orderId });
  }

  unsubscribeFromOrder(orderId: string) {
    this.send({ type: 'unsubscribe', orderId });
  }

  send(data: any) {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(data));
    }
  }

  disconnect() {
    this.stopHeartbeat();
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }
}

export const websocket = new WebSocketService();
