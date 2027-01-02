import { fireEvent, render, waitFor } from '@testing-library/react-native';
import React from 'react';

import IaChatScreen from '@/app/chat/ia';
import { readPreferences, savePreferences } from '@/lib/preferencesStorage';

jest.mock('@/lib/preferencesStorage', () => ({
  readPreferences: jest.fn(),
  savePreferences: jest.fn(() => Promise.resolve()),
}));
jest.mock('@/context/AuthContext', () => {
  const auth = { token: 'token', user: { id: 7 } };
  return { useAuth: () => auth };
});
jest.mock('@/hooks/useChat', () => ({
  useChat: () => ({
    messages: [],
    input: '',
    setInput: jest.fn(),
    isLoading: false,
    isSlowRequest: false,
    chatError: null,
    handleSend: jest.fn(),
    handleSuggestedQuestion: jest.fn(),
    clearError: jest.fn(),
    clearMessages: jest.fn(),
    removeMessage: jest.fn(),
  }),
}));
jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn() }) }));
jest.mock('react-native-safe-area-context', () => {
  const { View } = require('react-native');
  return {
    SafeAreaView: View,
    useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
  };
});
jest.mock('react-native-reanimated', () => {
  const { View } = require('react-native');
  return {
    __esModule: true,
    default: { View },
    useAnimatedKeyboard: () => ({ height: { value: 0 } }),
    useAnimatedStyle: () => ({}),
  };
});
jest.mock('@/components/ScreenHeader', () => ({ ScreenHeader: () => null }));
jest.mock('@/components/SuccessBottomSheet', () => () => null);
jest.mock('@/components/contentSafety/MessageActionsSheet', () => () => null);
jest.mock('@/components/contentSafety/ReportContentSheet', () => () => null);
jest.mock('@/components/ia/WelcomeSection', () => ({
  WelcomeSection: () => null,
}));
jest.mock('@/components/ia/ChatBubble', () => ({ ChatBubble: () => null }));
jest.mock('@/components/ia/ChatInput', () => {
  const { Text } = require('react-native');
  return { ChatInput: () => <Text>chat-input</Text> };
});

const read = readPreferences as jest.Mock;

describe('Bufi AI consent', () => {
  beforeEach(() => jest.clearAllMocks());

  it('blocks the chat until the user accepts', async () => {
    read.mockResolvedValue({ onboardingSeen: true });
    const { findByText, getByText, queryByText } = await render(
      <IaChatScreen />,
    );

    await findByText('Antes de usar Bufi');
    expect(queryByText('chat-input')).toBeNull();

    await fireEvent.press(getByText('Aceptar y continuar'));

    await findByText('chat-input');
    await waitFor(() =>
      expect(savePreferences).toHaveBeenCalledWith({
        onboardingSeen: true,
        aiConsentUserIds: [7],
      }),
    );
  });

  it('does not ask again once accepted', async () => {
    read.mockResolvedValue({ aiConsentUserIds: [7] });
    const { findByText, queryByText } = await render(<IaChatScreen />);

    await findByText('chat-input');
    expect(queryByText('Antes de usar Bufi')).toBeNull();
  });
});
