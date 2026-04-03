import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import * as Speech from 'expo-speech';
import * as Haptics from 'expo-haptics';

import { useThemeStore } from '@store/theme';
import { colors, spacing, borderRadius, typography } from '@constants/theme';
import { aiAgentService, AgentMessage, AgentIntent } from '@services/aiAgent';

interface ChatMessage extends AgentMessage {
  id: string;
  timestamp: number;
}

export default function AIAgentScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { isDarkMode } = useThemeStore();
  const theme = isDarkMode ? colors.dark : colors.light;

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content: t('aiAgent.welcome'),
      timestamp: Date.now(),
    },
  ]);
  const [inputText, setInputText] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const flatListRef = useRef<FlatList>(null);

  useEffect(() => {
    // Scroll to bottom when messages change
    flatListRef.current?.scrollToEnd({ animated: true });
  }, [messages]);

  const sendMessage = async () => {
    if (!inputText.trim() || isProcessing) return;

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: inputText.trim(),
      timestamp: Date.now(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInputText('');
    setIsProcessing(true);

    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

      // Process message with AI Agent
      const response = await aiAgentService.processMessage(userMessage.content);

      const assistantMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: response.content,
        intent: response.intent,
        data: response.data,
        timestamp: Date.now(),
      };

      setMessages((prev) => [...prev, assistantMessage]);

      // Speak response if enabled
      if (response.speak) {
        Speech.speak(response.content, {
          language: 'en',
          rate: 0.9,
        });
      }

      // Handle actions
      if (response.action) {
        handleAgentAction(response.action, response.data);
      }
    } catch (error) {
      console.error('AI Agent error:', error);
      
      const errorMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: t('aiAgent.error'),
        timestamp: Date.now(),
      };

      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleAgentAction = (action: string, data?: any) => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

    switch (action) {
      case 'CREATE_SWAP':
        router.push({
          pathname: '/swap',
          params: {
            from: data?.from,
            to: data?.to,
            amount: data?.amount,
          },
        });
        break;
      case 'CREATE_PRIVACY_SWAP':
        router.push({
          pathname: '/privacy-swap',
          params: {
            from: data?.from,
            to: data?.to,
            amount: data?.amount,
            privacyLevel: data?.privacyLevel,
          },
        });
        break;
      case 'VIEW_ORDER':
        router.push(`/order/${data?.orderId}`);
        break;
      case 'VIEW_HISTORY':
        router.push('/history');
        break;
      default:
        break;
    }
  };

  const startVoiceInput = async () => {
    // In a real implementation, this would use expo-speech-recognition
    // For now, we'll simulate it
    setIsListening(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    // Simulate voice recognition delay
    setTimeout(() => {
      setIsListening(false);
      setInputText('Swap 1 ETH to BTC with enhanced privacy');
    }, 2000);
  };

  const renderMessage = ({ item }: { item: ChatMessage }) => {
    const isUser = item.role === 'user';

    return (
      <View
        style={[
          styles.messageContainer,
          isUser ? styles.userMessage : styles.assistantMessage,
        ]}
      >
        <View
          style={[
            styles.messageBubble,
            {
              backgroundColor: isUser ? theme.primary : theme.surfaceHighlight,
              borderBottomLeftRadius: isUser ? borderRadius.lg : spacing.xs,
              borderBottomRightRadius: isUser ? spacing.xs : borderRadius.lg,
            },
          ]}
        >
          <Text
            style={[
              styles.messageText,
              { color: isUser ? '#fff' : theme.text },
            ]}
          >
            {item.content}
          </Text>

          {/* Show intent chips for assistant messages */}
          {!isUser && item.intent && (
            <View style={styles.intentChip}>
              <Text style={[styles.intentText, { color: theme.primary }]}>
                {item.intent}
              </Text>
            </View>
          )}

          {/* Show quick actions */}
          {!isUser && item.data?.actions && (
            <View style={styles.quickActions}>
              {item.data.actions.map((action: any) => (
                <TouchableOpacity
                  key={action.id}
                  style={[
                    styles.actionButton,
                    { backgroundColor: theme.primary + '20' },
                  ]}
                  onPress={() => handleAgentAction(action.type, action.data)}
                >
                  <Text style={[styles.actionText, { color: theme.primary }]}>
                    {action.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>
        <Text style={[styles.timestamp, { color: theme.textMuted }]}>
          {new Date(item.timestamp).toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          })}
        </Text>
      </View>
    );
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: theme.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={90}
    >
      {/* Header */}
      <View style={[styles.header, { borderBottomColor: theme.border }]}>
        <View style={styles.agentInfo}>
          <View style={[styles.agentAvatar, { backgroundColor: theme.primary }]}>
            <Text style={styles.agentIcon}>🤖</Text>
          </View>
          <View>
            <Text style={[styles.agentName, { color: theme.text }]}>
              {t('aiAgent.name')}
            </Text>
            <Text style={[styles.agentStatus, { color: theme.success }]}>
              ● {t('aiAgent.online')}
            </Text>
          </View>
        </View>
        <TouchableOpacity
          style={[styles.clearButton, { backgroundColor: theme.surface }]}
          onPress={() => setMessages([messages[0]])}
        >
          <Text style={[styles.clearText, { color: theme.textSecondary }]}>
            {t('common.clear')}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Messages */}
      <FlatList
        ref={flatListRef}
        data={messages}
        renderItem={renderMessage}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.messagesList}
        showsVerticalScrollIndicator={false}
      />

      {/* Input Area */}
      <View style={[styles.inputContainer, { backgroundColor: theme.surface, borderTopColor: theme.border }]}>
        {/* Suggested Commands */}
        {messages.length <= 2 && (
          <View style={styles.suggestions}>
            {['Swap 1 ETH to BTC', 'Check my order', 'Enhanced privacy swap'].map((suggestion) => (
              <TouchableOpacity
                key={suggestion}
                style={[styles.suggestionChip, { backgroundColor: theme.surfaceHighlight }]}
                onPress={() => {
                  setInputText(suggestion);
                }}
              >
                <Text style={[styles.suggestionText, { color: theme.textSecondary }]}>
                  {suggestion}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        <View style={styles.inputRow}>
          {/* Voice Input Button */}
          <TouchableOpacity
            style={[
              styles.voiceButton,
              { backgroundColor: isListening ? theme.error : theme.surfaceHighlight },
            ]}
            onPress={startVoiceInput}
            disabled={isListening}
          >
            {isListening ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <Text style={styles.voiceIcon}>🎤</Text>
            )}
          </TouchableOpacity>

          {/* Text Input */}
          <TextInput
            style={[
              styles.input,
              {
                backgroundColor: theme.surfaceHighlight,
                color: theme.text,
              },
            ]}
            placeholder={t('aiAgent.inputPlaceholder')}
            placeholderTextColor={theme.textMuted}
            value={inputText}
            onChangeText={setInputText}
            onSubmitEditing={sendMessage}
            multiline
            maxLength={500}
          />

          {/* Send Button */}
          <TouchableOpacity
            style={[
              styles.sendButton,
              {
                backgroundColor: inputText.trim() ? theme.primary : theme.surfaceHighlight,
              },
            ]}
            onPress={sendMessage}
            disabled={!inputText.trim() || isProcessing}
          >
            {isProcessing ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <Text style={styles.sendIcon}>➤</Text>
            )}
          </TouchableOpacity>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.lg,
    borderBottomWidth: 1,
  },
  agentInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  agentAvatar: {
    width: 44,
    height: 44,
    borderRadius: borderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  agentIcon: {
    fontSize: 24,
  },
  agentName: {
    fontSize: typography.sizes.base,
    fontFamily: typography.fontFamily.semiBold,
  },
  agentStatus: {
    fontSize: typography.sizes.sm,
    fontFamily: typography.fontFamily.regular,
    marginTop: 2,
  },
  clearButton: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.md,
  },
  clearText: {
    fontSize: typography.sizes.sm,
    fontFamily: typography.fontFamily.medium,
  },
  messagesList: {
    padding: spacing.lg,
  },
  messageContainer: {
    marginBottom: spacing.lg,
    maxWidth: '85%',
  },
  userMessage: {
    alignSelf: 'flex-end',
  },
  assistantMessage: {
    alignSelf: 'flex-start',
  },
  messageBubble: {
    padding: spacing.md,
    borderRadius: borderRadius.lg,
  },
  messageText: {
    fontSize: typography.sizes.base,
    fontFamily: typography.fontFamily.regular,
    lineHeight: 22,
  },
  timestamp: {
    fontSize: typography.sizes.xs,
    fontFamily: typography.fontFamily.regular,
    marginTop: spacing.xs,
    alignSelf: 'flex-end',
  },
  intentChip: {
    marginTop: spacing.sm,
    alignSelf: 'flex-start',
  },
  intentText: {
    fontSize: typography.sizes.xs,
    fontFamily: typography.fontFamily.medium,
  },
  quickActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: spacing.md,
    gap: spacing.sm,
  },
  actionButton: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.md,
  },
  actionText: {
    fontSize: typography.sizes.sm,
    fontFamily: typography.fontFamily.medium,
  },
  inputContainer: {
    padding: spacing.md,
    borderTopWidth: 1,
  },
  suggestions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: spacing.md,
    gap: spacing.sm,
  },
  suggestionChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.full,
  },
  suggestionText: {
    fontSize: typography.sizes.sm,
    fontFamily: typography.fontFamily.medium,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.sm,
  },
  voiceButton: {
    width: 44,
    height: 44,
    borderRadius: borderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  voiceIcon: {
    fontSize: 20,
  },
  input: {
    flex: 1,
    minHeight: 44,
    maxHeight: 100,
    borderRadius: borderRadius.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    fontSize: typography.sizes.base,
    fontFamily: typography.fontFamily.regular,
  },
  sendButton: {
    width: 44,
    height: 44,
    borderRadius: borderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendIcon: {
    fontSize: 18,
    color: '#fff',
    marginLeft: 2,
  },
});
