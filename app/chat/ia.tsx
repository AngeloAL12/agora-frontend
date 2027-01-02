import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Platform,
  Pressable,
  ScrollView,
  type ScrollViewInstance,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Animated, {
  useAnimatedKeyboard,
  useAnimatedStyle,
} from 'react-native-reanimated';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';

import { ScreenHeader } from '@/components/ScreenHeader';
import SuccessBottomSheet from '@/components/SuccessBottomSheet';
import MessageActionsSheet from '@/components/contentSafety/MessageActionsSheet';
import ReportContentSheet from '@/components/contentSafety/ReportContentSheet';
import { AiConsentCard } from '@/components/ia/AiConsentCard';
import { ChatBubble } from '@/components/ia/ChatBubble';
import { ChatInput } from '@/components/ia/ChatInput';
import { SuggestedQuestionsSection } from '@/components/ia/SuggestedQuestionsSection';
import { TypingIndicator } from '@/components/ia/TypingIndicator';
import { WelcomeSection } from '@/components/ia/WelcomeSection';
import { colors, palette, typography } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useAiConsent } from '@/hooks/useAiConsent';
import { Message, useChat } from '@/hooks/useChat';
import { Ionicons } from '@expo/vector-icons';
import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';

const SUGGESTED_QUESTIONS = [
  { id: '1', text: '¿Cómo encuentro el edificio E?' },
  { id: '2', text: 'Ayudame a redactar una descripción para mi queja' },
];

const WELCOME_MESSAGE =
  '¡Hola! Soy el asistente virtual del ITM Mexicali. Estoy aquí para ayudarte con información sobre tu institución. ¿En qué puedo ayudarte hoy?';

export default function IaChatScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const scrollViewRef = useRef<ScrollViewInstance>(null);
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const [isAtBottom, setIsAtBottom] = useState(true);
  const [chatInputHeight, setChatInputHeight] = useState(58);
  const comingSoonSheetRef = useRef<BottomSheetModal>(null);

  const {
    messages,
    input,
    setInput,
    isLoading,
    isSlowRequest,
    chatError,
    handleSend,
    handleSuggestedQuestion,
    clearError,
    clearMessages,
    removeMessage,
  } = useChat();
  const { token } = useAuth();
  const { status: consent, accept: acceptConsent } = useAiConsent();
  const hasConsent = consent === 'granted';
  const messageActionsSheetRef = useRef<BottomSheetModal>(null);
  const reportSheetRef = useRef<BottomSheetModal>(null);
  const reportSuccessSheetRef = useRef<BottomSheetModal>(null);
  const [actionMessage, setActionMessage] = useState<Message | null>(null);
  const [selectedMessage, setSelectedMessage] = useState<Message | null>(null);

  const openMessageActions = useCallback((message: Message) => {
    setActionMessage(message);
    void Haptics.selectionAsync();
    requestAnimationFrame(() => messageActionsSheetRef.current?.present());
  }, []);

  const startMessageReport = useCallback(() => {
    if (!actionMessage) return;
    setSelectedMessage(actionMessage);
    messageActionsSheetRef.current?.dismiss();
    setTimeout(() => reportSheetRef.current?.present(), 250);
  }, [actionMessage]);

  const handleMessageReported = useCallback(() => {
    if (!selectedMessage) return;
    removeMessage(selectedMessage.id);
    setTimeout(() => reportSuccessSheetRef.current?.present(), 250);
  }, [removeMessage, selectedMessage]);

  const scrollToEnd = useCallback(() => {
    setTimeout(
      () => scrollViewRef.current?.scrollToEnd({ animated: true }),
      100,
    );
  }, []);

  useEffect(() => {
    const showEvent =
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent =
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const showSub = Keyboard.addListener(showEvent, () => {
      setKeyboardVisible(true);
      if (isAtBottom) scrollToEnd();
    });
    const hideSub = Keyboard.addListener(hideEvent, () =>
      setKeyboardVisible(false),
    );

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, [isAtBottom, scrollToEnd]);

  useEffect(() => {
    if (isAtBottom) scrollToEnd();
  }, [messages.length, isLoading, isAtBottom, scrollToEnd]);

  const keyboard = useAnimatedKeyboard();

  const animatedKeyboardStyle = useAnimatedStyle(() => {
    return {
      paddingBottom: Math.max(keyboard.height.value + 16, insets.bottom + 16),
    };
  });

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { layoutMeasurement, contentOffset, contentSize } = event.nativeEvent;
    const isCloseToBottom =
      layoutMeasurement.height + contentOffset.y >= contentSize.height - 50;
    if (isCloseToBottom !== isAtBottom) setIsAtBottom(isCloseToBottom);
  };

  const inputBottomPadding = keyboardVisible ? 16 : insets.bottom + 16;

  const backAction = (
    <Pressable
      onPress={() => router.push('/(tabs)/messages')}
      style={styles.backButton}
      accessibilityRole="button"
      accessibilityLabel="Volver a Mensajes"
    >
      <Ionicons name="arrow-back" size={24} color={colors.white} />
    </Pressable>
  );

  const moreAction = (
    <Pressable style={styles.moreButton} accessibilityRole="button">
      <Ionicons name="ellipsis-vertical" size={22} color={colors.white} />
    </Pressable>
  );

  const renderContent = (paddingBottom: number) => (
    <View style={{ flex: 1 }}>
      <ScrollView
        ref={scrollViewRef}
        style={styles.scroll}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: chatInputHeight + paddingBottom + 12 },
        ]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        onScroll={handleScroll}
        scrollEventThrottle={16}
      >
        <View style={styles.welcomeContainer}>
          <WelcomeSection />
        </View>

        <View style={styles.springSpacer} />

        <SuggestedQuestionsSection
          questions={SUGGESTED_QUESTIONS}
          onQuestionPress={handleSuggestedQuestion}
          visible={hasConsent && messages.length === 0}
        />

        <View style={styles.chatSection}>
          <ChatBubble sender="assistant" message={WELCOME_MESSAGE} />

          {consent === 'needed' ? (
            <AiConsentCard
              onAccept={() => void acceptConsent()}
              onDecline={() => router.push('/(tabs)/messages')}
            />
          ) : null}

          {token && messages.some((msg) => msg.sender === 'assistant') ? (
            <View style={styles.gestureHint}>
              <Ionicons
                name="hand-left-outline"
                size={14}
                color={colors.activityGray}
              />
              <Text style={styles.gestureHintText}>
                Mantén presionada una respuesta para reportarla
              </Text>
            </View>
          ) : null}

          {messages.map((msg) => (
            <ChatBubble
              key={msg.id}
              sender={msg.sender}
              message={msg.text}
              timestamp={msg.timestamp}
              onMessageLongPress={
                token && msg.sender === 'assistant'
                  ? () => openMessageActions(msg)
                  : undefined
              }
            />
          ))}

          {isLoading && <TypingIndicator />}

          {isLoading && isSlowRequest && (
            <Text style={styles.slowRequestText}>
              Esto está tardando más de lo esperado...
            </Text>
          )}

          {chatError && (
            <View style={styles.errorContainer}>
              <Text style={styles.errorText}>⚠️ {chatError}</Text>
              <Pressable
                onPress={clearError}
                style={({ pressed }) => [
                  styles.errorDismiss,
                  pressed && { opacity: 0.7 },
                ]}
                accessibilityRole="button"
                accessibilityLabel="Cerrar error"
              >
                <Text style={styles.errorDismissText}>Cerrar</Text>
              </Pressable>
            </View>
          )}
        </View>
      </ScrollView>

      {hasConsent ? (
        <View
          style={[
            styles.inputContainer,
            { position: 'absolute', bottom: paddingBottom, left: 0, right: 0 },
          ]}
          onLayout={(e) => setChatInputHeight(e.nativeEvent.layout.height)}
        >
          <ChatInput
            value={input}
            onChangeText={setInput}
            onSend={() => handleSend()}
            onAttach={clearMessages}
          />
        </View>
      ) : null}
    </View>
  );

  return (
    <SafeAreaView style={styles.container} edges={['left', 'right']}>
      <StatusBar style="light" />

      <ScreenHeader
        title="Bufi"
        align="center"
        leftAction={backAction}
        rightAction={moreAction}
        titleStyle={{ fontSize: 24 }}
      />

      {Platform.OS === 'ios' ? (
        <KeyboardAvoidingView
          style={styles.keyboardAvoiding}
          behavior="padding"
          keyboardVerticalOffset={0}
        >
          {renderContent(inputBottomPadding)}
        </KeyboardAvoidingView>
      ) : (
        <Animated.View style={[styles.keyboardAvoiding, animatedKeyboardStyle]}>
          {renderContent(0)}
        </Animated.View>
      )}

      {actionMessage ? (
        <MessageActionsSheet
          ref={messageActionsSheetRef}
          authorName="Bufi"
          onReport={startMessageReport}
          onCancel={() => messageActionsSheetRef.current?.dismiss()}
          onDismiss={() => setActionMessage(null)}
        />
      ) : null}

      {selectedMessage ? (
        <ReportContentSheet
          ref={reportSheetRef}
          targetType="AI_MESSAGE"
          content={selectedMessage.text}
          authorName="Bufi"
          token={token ?? ''}
          onSubmitted={handleMessageReported}
          onDismiss={() => setSelectedMessage(null)}
        />
      ) : null}

      <SuccessBottomSheet
        ref={reportSuccessSheetRef}
        title="Gracias por avisarnos"
        message="La respuesta fue reportada y ya no aparecerá para ti."
        primaryLabel="Entendido"
        secondaryLabel=""
        onPrimaryPress={() => reportSuccessSheetRef.current?.dismiss()}
      />

      <SuccessBottomSheet
        ref={comingSoonSheetRef}
        title="Próximamente"
        message="La función de adjuntar archivos estará disponible pronto."
        variant="success"
        primaryLabel="Entendido"
        secondaryLabel=""
        onPrimaryPress={() => comingSoonSheetRef.current?.dismiss()}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  gestureHint: {
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 20,
    paddingHorizontal: 11,
    paddingVertical: 6,
    marginBottom: 4,
    backgroundColor: colors.gray100,
  },
  gestureHintText: {
    fontSize: 10,
    color: colors.activityGray,
    fontFamily: typography.fontFamily.interMedium,
  },
  container: {
    flex: 1,
    backgroundColor: colors.whiteSoft,
  },
  keyboardAvoiding: {
    flex: 1,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'flex-end',
    paddingHorizontal: 16,
    paddingTop: 24,
  },
  welcomeContainer: {
    marginTop: 0,
  },
  springSpacer: {
    flex: 1,
    minHeight: 40,
  },
  chatSection: {
    paddingVertical: 8,
    gap: 8,
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(211, 47, 47, 0.08)',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(211, 47, 47, 0.2)',
    paddingVertical: 10,
    paddingHorizontal: 14,
    marginTop: 4,
    gap: 8,
  },
  errorText: {
    flex: 1,
    fontSize: 13,
    fontFamily: typography.fontFamily.interMedium,
    color: colors.error,
    lineHeight: 18,
  },
  errorDismiss: {
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  errorDismissText: {
    fontSize: 12,
    fontFamily: typography.fontFamily.interSemiBold,
    color: colors.error,
  },
  slowRequestText: {
    fontSize: 12,
    fontFamily: typography.fontFamily.interRegular,
    color: palette.textSecondary,
    textAlign: 'center',
    paddingVertical: 4,
  },
  inputContainer: {
    zIndex: 10,
  },
  backButton: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  moreButton: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
