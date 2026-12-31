import {
  act,
  fireEvent,
  render,
  renderHook,
} from '@testing-library/react-native';
import React from 'react';
import { Linking } from 'react-native';

import { useSocialLogin } from '@/hooks/useSocialLogin';
import { loginWithGoogle, loginWithMicrosoft } from '@/services/authService';
import { exchangeCodeAsync } from 'expo-auth-session';
import { router } from 'expo-router';
import Onboarding from '../../../app/auth/onboarding';

jest.mock('expo-web-browser', () => ({
  maybeCompleteAuthSession: jest.fn(),
}));

(globalThis as Record<string, unknown>).requestAnimationFrame = (
  cb: FrameRequestCallback,
) => {
  cb(0);
  return 0;
};

const mockPromptGoogle = jest.fn();
const mockPromptMicrosoft = jest.fn();
const mockStartAuthentication = jest.fn();
const mockFinishAuthentication = jest.fn();

let mockGoogleRequest: unknown = { codeVerifier: 'verifier123' };
let mockMicrosoftRequest: unknown = { codeVerifier: 'msVerifier123' };

jest.mock('expo-auth-session', () => ({
  ResponseType: { Code: 'code' },
  makeRedirectUri: jest.fn((_options?: unknown) => 'ag0ra://auth'),
  // Distinguish Google vs Microsoft by the discovery tokenEndpoint
  useAuthRequest: jest.fn(
    (_config: unknown, discovery: { tokenEndpoint?: string }) => {
      const isGoogle = discovery?.tokenEndpoint?.includes('googleapis');
      if (isGoogle) {
        return [mockGoogleRequest, null, mockPromptGoogle];
      }
      return [mockMicrosoftRequest, null, mockPromptMicrosoft];
    },
  ),
  exchangeCodeAsync: jest.fn(),
}));

jest.mock('expo-router', () => ({
  router: { replace: jest.fn() },
}));

const mockLogin = jest.fn();
jest.mock('@/context/AuthContext', () => ({
  useAuth: jest.fn(),
}));

jest.mock('@/services/authService', () => ({
  loginWithGoogle: jest.fn(),
  loginWithMicrosoft: jest.fn(),
}));

jest.mock('expo-image', () => ({
  Image: () => null,
}));

jest.mock('react-native-safe-area-context', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    useSafeAreaInsets: () => ({ bottom: 0, top: 0, left: 0, right: 0 }),
    SafeAreaView: ({ children, style, ...props }: any) => (
      <View style={style} {...props}>
        {children}
      </View>
    ),
  };
});

jest.mock('react-native-reanimated', () => ({
  useAnimatedReaction: jest.fn(),
  runOnJS: (fn: (...args: unknown[]) => unknown) => fn,
  useSharedValue: (val: unknown) => ({ value: val }),
}));

function renderOnboarding() {
  return render(<Onboarding />);
}

describe('Onboarding Screen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockGoogleRequest = { codeVerifier: 'verifier123' };
    mockMicrosoftRequest = { codeVerifier: 'msVerifier123' };
    mockPromptGoogle
      .mockReset()
      .mockImplementation(() => new Promise(() => {}));
    mockPromptMicrosoft
      .mockReset()
      .mockImplementation(() => new Promise(() => {}));
    mockLogin.mockResolvedValue(undefined);
    const { useAuth } = jest.requireMock('@/context/AuthContext');
    (useAuth as jest.Mock).mockImplementation(function useMockAuth() {
      const [authError, setAuthError] = React.useState<string | null>(null);
      return {
        login: mockLogin,
        authError,
        startAuthentication: () => {
          mockStartAuthentication();
          setAuthError(null);
        },
        finishAuthentication: mockFinishAuthentication,
        setAuthError,
      };
    });
  });

  it('renders Google and Microsoft buttons', async () => {
    const { getByText } = await renderOnboarding();
    expect(getByText('Continuar con Google')).toBeTruthy();
    expect(getByText('Continuar con Microsoft')).toBeTruthy();
  });

  it('opens support, terms, and privacy links', async () => {
    const openURLSpy = jest
      .spyOn(Linking, 'openURL')
      .mockResolvedValue(true as never);
    const { getByText } = await renderOnboarding();

    await fireEvent.press(getByText('¿Problemas para iniciar sesión?'));
    await fireEvent.press(getByText('Términos de Servicio'));
    await fireEvent.press(getByText('Privacidad'));

    expect(openURLSpy).toHaveBeenNthCalledWith(1, 'https://ag0ra.pro/soporte');
    expect(openURLSpy).toHaveBeenNthCalledWith(2, 'https://ag0ra.pro/terminos');
    expect(openURLSpy).toHaveBeenNthCalledWith(
      3,
      'https://ag0ra.pro/privacidad',
    );

    openURLSpy.mockRestore();
  });

  it('pressing Google button calls promptGoogle and shows loading only on Google button', async () => {
    const { getByText, queryByText } = await renderOnboarding();
    await fireEvent.press(getByText('Continuar con Google'));
    expect(mockPromptGoogle).toHaveBeenCalledTimes(1);
    expect(getByText('Cargando...')).toBeTruthy();
    expect(queryByText('Continuar con Google')).toBeNull();
    expect(getByText('Continuar con Microsoft')).toBeTruthy();
  });

  it('pressing Microsoft button calls promptMicrosoft', async () => {
    const { getByText } = await renderOnboarding();
    await fireEvent.press(getByText('Continuar con Microsoft'));
    expect(mockPromptMicrosoft).toHaveBeenCalledTimes(1);
  });

  it('clears loading when Google is cancelled and allows a retry', async () => {
    mockPromptGoogle.mockResolvedValueOnce({ type: 'cancel' });
    const { getByText } = await renderOnboarding();

    await fireEvent.press(getByText('Continuar con Google'));

    expect(mockFinishAuthentication).toHaveBeenCalledTimes(1);
    await fireEvent.press(getByText('Continuar con Google'));
    expect(mockPromptGoogle).toHaveBeenCalledTimes(2);
  });

  it('clears loading when Microsoft is dismissed', async () => {
    mockPromptMicrosoft.mockResolvedValueOnce({ type: 'dismiss' });
    const { getByText } = await renderOnboarding();

    await fireEvent.press(getByText('Continuar con Microsoft'));

    expect(getByText('Continuar con Microsoft')).toBeTruthy();
    expect(mockFinishAuthentication).toHaveBeenCalledTimes(1);
  });

  it('blocks a second provider before the loading state is rendered', async () => {
    const { result } = await renderHook(() => useSocialLogin());

    await act(async () => {
      result.current.handleMicrosoftPress();
      result.current.handleGooglePress();
    });

    expect(mockPromptMicrosoft).toHaveBeenCalledTimes(1);
    expect(mockPromptGoogle).not.toHaveBeenCalled();
    expect(mockStartAuthentication).toHaveBeenCalledTimes(1);
  });

  it('clears loading when the browser fails to open', async () => {
    mockPromptMicrosoft.mockRejectedValueOnce(new Error('Browser unavailable'));
    const { getByText, queryByText } = await renderOnboarding();

    await fireEvent.press(getByText('Continuar con Microsoft'));

    expect(getByText('Browser unavailable')).toBeTruthy();
    expect(queryByText('Cargando...')).toBeNull();
    expect(mockFinishAuthentication).toHaveBeenCalledTimes(1);
  });

  it('googleResponse success with valid code exchanges token and navigates map', async () => {
    (exchangeCodeAsync as jest.Mock).mockResolvedValue({
      idToken: 'google-id-token',
    });
    (loginWithGoogle as jest.Mock).mockResolvedValue({
      access_token: 'jwt',
      token_type: 'bearer',
      user: { id: 1, email: 'a@itmexicali.edu.mx', name: 'A' },
    });

    mockPromptGoogle.mockResolvedValueOnce({
      type: 'success',
      params: { code: 'auth-code' },
    });

    const { getByText } = await renderOnboarding();
    await fireEvent.press(getByText('Continuar con Google'));

    expect(exchangeCodeAsync).toHaveBeenCalled();

    expect(loginWithGoogle).toHaveBeenCalledWith('google-id-token');
    expect(router.replace).toHaveBeenCalledWith('/(tabs)/map');
  });

  it('googleResponse success without code sets error', async () => {
    mockPromptGoogle.mockResolvedValueOnce({ type: 'success', params: {} });

    const { getByText } = await renderOnboarding();
    await fireEvent.press(getByText('Continuar con Google'));

    expect(getByText('No se pudo obtener el token de Google.')).toBeTruthy();
  });

  it('googleResponse success without codeVerifier sets error', async () => {
    mockGoogleRequest = {};
    mockPromptGoogle.mockResolvedValueOnce({
      type: 'success',
      params: { code: 'auth-code' },
    });

    const { getByText } = await renderOnboarding();
    await fireEvent.press(getByText('Continuar con Google'));

    expect(getByText('No se pudo obtener el token de Google.')).toBeTruthy();
  });

  it('googleResponse type error sets error message', async () => {
    mockPromptGoogle.mockResolvedValueOnce({ type: 'error' });

    const { getByText } = await renderOnboarding();
    await fireEvent.press(getByText('Continuar con Google'));

    expect(
      getByText('Error al iniciar sesión con Google. Inténtalo de nuevo.'),
    ).toBeTruthy();
  });

  it('microsoftResponse success with valid code exchanges token and navigates', async () => {
    (exchangeCodeAsync as jest.Mock).mockResolvedValue({
      idToken: 'ms-id-token',
    });
    (loginWithMicrosoft as jest.Mock).mockResolvedValue({
      access_token: 'jwt',
      token_type: 'bearer',
      user: { id: 2, email: 'b@mexicali.tecnm.mx', name: 'B' },
    });

    mockPromptMicrosoft.mockResolvedValueOnce({
      type: 'success',
      params: { code: 'ms-auth-code' },
    });

    const { getByText } = await renderOnboarding();
    await fireEvent.press(getByText('Continuar con Microsoft'));
    expect(exchangeCodeAsync).toHaveBeenCalled();

    expect(loginWithMicrosoft).toHaveBeenCalledWith('ms-id-token');
    expect(router.replace).toHaveBeenCalledWith('/(tabs)/map');
  });

  it('microsoftResponse success without code sets error', async () => {
    mockPromptMicrosoft.mockResolvedValueOnce({ type: 'success', params: {} });

    const { getByText } = await renderOnboarding();
    await fireEvent.press(getByText('Continuar con Microsoft'));

    expect(getByText('No se pudo obtener el token de Microsoft.')).toBeTruthy();
  });

  it('microsoftResponse success without codeVerifier sets error', async () => {
    mockMicrosoftRequest = {};
    mockPromptMicrosoft.mockResolvedValueOnce({
      type: 'success',
      params: { code: 'ms-auth-code' },
    });

    const { getByText } = await renderOnboarding();
    await fireEvent.press(getByText('Continuar con Microsoft'));

    expect(getByText('No se pudo obtener el token de Microsoft.')).toBeTruthy();
  });

  it('microsoftResponse exchangeCodeAsync failure sets error', async () => {
    const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    (exchangeCodeAsync as jest.Mock).mockRejectedValue(
      new Error('exchange failed'),
    );
    mockPromptMicrosoft.mockResolvedValueOnce({
      type: 'success',
      params: { code: 'ms-auth-code' },
    });

    const { getByText } = await renderOnboarding();
    await fireEvent.press(getByText('Continuar con Microsoft'));

    expect(
      getByText(
        'Error al intercambiar el token de Microsoft. Detalle: exchange failed',
      ),
    ).toBeTruthy();
    errorSpy.mockRestore();
  });

  it('microsoftResponse success without idToken in exchange result sets error', async () => {
    (exchangeCodeAsync as jest.Mock).mockResolvedValue({ idToken: null });
    mockPromptMicrosoft.mockResolvedValueOnce({
      type: 'success',
      params: { code: 'ms-auth-code' },
    });

    const { getByText } = await renderOnboarding();
    await fireEvent.press(getByText('Continuar con Microsoft'));

    expect(
      getByText('No se pudo obtener el id_token de Microsoft.'),
    ).toBeTruthy();
  });

  it('handles a Microsoft error once and clears it on the next attempt', async () => {
    mockPromptMicrosoft.mockResolvedValueOnce({ type: 'error' });

    const { getByText, queryByText } = await renderOnboarding();
    await fireEvent.press(getByText('Continuar con Microsoft'));

    expect(
      getByText('Error al iniciar sesión con Microsoft. Inténtalo de nuevo.'),
    ).toBeTruthy();
    expect(mockFinishAuthentication).toHaveBeenCalledTimes(1);

    await fireEvent.press(getByText('Continuar con Microsoft'));

    expect(mockPromptMicrosoft).toHaveBeenCalledTimes(2);
    expect(
      queryByText('Error al iniciar sesión con Microsoft. Inténtalo de nuevo.'),
    ).toBeNull();
    expect(getByText('Cargando...')).toBeTruthy();
  });

  it('network error in handleLoginResponse shows connection error', async () => {
    const networkError = new TypeError('Network request failed');
    (exchangeCodeAsync as jest.Mock).mockResolvedValue({
      idToken: 'google-id-token',
    });
    (loginWithGoogle as jest.Mock).mockRejectedValue(networkError);

    mockPromptGoogle.mockResolvedValueOnce({
      type: 'success',
      params: { code: 'auth-code' },
    });

    const { getByText } = await renderOnboarding();
    await fireEvent.press(getByText('Continuar con Google'));

    expect(
      getByText('No se pudo conectar al servidor. Verifica tu conexión.'),
    ).toBeTruthy();
  });

  it('googleResponse exchangeCodeAsync failure sets error', async () => {
    const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    (exchangeCodeAsync as jest.Mock).mockRejectedValue(
      new Error('exchange failed'),
    );

    mockPromptGoogle.mockResolvedValueOnce({
      type: 'success',
      params: { code: 'auth-code' },
    });

    const { getByText } = await renderOnboarding();
    await fireEvent.press(getByText('Continuar con Google'));

    expect(getByText('Error al intercambiar el token de Google.')).toBeTruthy();
    errorSpy.mockRestore();
  });

  it('googleResponse success without idToken in exchange result sets error', async () => {
    (exchangeCodeAsync as jest.Mock).mockResolvedValue({ idToken: null });

    mockPromptGoogle.mockResolvedValueOnce({
      type: 'success',
      params: { code: 'auth-code' },
    });

    const { getByText } = await renderOnboarding();
    await fireEvent.press(getByText('Continuar con Google'));

    expect(getByText('No se pudo obtener el id_token de Google.')).toBeTruthy();
  });
});
