import {
  ResponseType,
  exchangeCodeAsync,
  useAuthRequest,
} from 'expo-auth-session';
import Constants from 'expo-constants';
import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useRef, useState } from 'react';
import { Platform } from 'react-native';

import {
  GOOGLE_IOS_CLIENT_ID,
  GOOGLE_IOS_REDIRECT_URI,
  MICROSOFT_CLIENT_ID,
  googleDiscovery,
  microsoftDiscovery,
} from '@/constants/oauthConfig';
import { useAuth } from '@/context/AuthContext';
import type { ApiError } from '@/services/api';
import { loginWithGoogle, loginWithMicrosoft } from '@/services/authService';

WebBrowser.maybeCompleteAuthSession();

export type Provider = 'google' | 'microsoft';

export type UseSocialLoginReturn = {
  loadingProvider: Provider | null;
  error: string | null;
  handleGooglePress: () => void;
  handleMicrosoftPress: () => void;
  handleDismissError: () => void;
  googleReady: boolean;
  microsoftReady: boolean;
};

const microsoftRedirectUri = 'ag0ra://auth';

export function useSocialLogin(): UseSocialLoginReturn {
  const {
    authError,
    finishAuthentication,
    login,
    setAuthError,
    startAuthentication,
  } = useAuth();
  const [loadingProvider, setLoadingProvider] = useState<Provider | null>(null);
  const attemptInProgress = useRef(false);

  const [googleRequest, , promptGoogle] = useAuthRequest(
    {
      clientId: GOOGLE_IOS_CLIENT_ID,
      responseType: ResponseType.Code,
      scopes: ['openid', 'profile', 'email'],
      redirectUri: GOOGLE_IOS_REDIRECT_URI,
      usePKCE: true,
    },
    googleDiscovery,
  );

  const [microsoftRequest, , promptMicrosoft] = useAuthRequest(
    {
      clientId: MICROSOFT_CLIENT_ID,
      responseType: ResponseType.Code,
      scopes: ['openid', 'profile', 'email'],
      redirectUri: microsoftRedirectUri,
      usePKCE: true,
    },
    microsoftDiscovery,
  );

  async function signIn(provider: Provider) {
    const isGoogle = provider === 'google';
    const request = isGoogle ? googleRequest : microsoftRequest;
    if (attemptInProgress.current || !request) return;

    const name = isGoogle ? 'Google' : 'Microsoft';
    if (
      Platform.OS === 'android' &&
      Constants.executionEnvironment === 'storeClient'
    ) {
      setAuthError(
        isGoogle
          ? 'Google Sign-In no funciona en Expo Go para Android. Usa una development build.'
          : 'El login social no funciona en Expo Go para Android. Usa una development build.',
      );
      return;
    }

    attemptInProgress.current = true;
    startAuthentication();
    setLoadingProvider(provider);

    try {
      const prompt = isGoogle ? promptGoogle : promptMicrosoft;
      const response = await prompt();
      if (response.type === 'cancel' || response.type === 'dismiss') return;
      if (response.type !== 'success') {
        throw new Error(
          `Error al iniciar sesión con ${name}. Inténtalo de nuevo.`,
        );
      }

      const code = response.params?.code;
      if (!code || !request.codeVerifier) {
        throw new Error(`No se pudo obtener el token de ${name}.`);
      }

      const tokenResponse = await exchangeCodeAsync(
        {
          clientId: isGoogle ? GOOGLE_IOS_CLIENT_ID : MICROSOFT_CLIENT_ID,
          code,
          redirectUri: isGoogle
            ? GOOGLE_IOS_REDIRECT_URI
            : microsoftRedirectUri,
          extraParams: { code_verifier: request.codeVerifier },
        },
        isGoogle ? googleDiscovery : microsoftDiscovery,
      ).catch((error: unknown) => {
        const message = `Error al intercambiar el token de ${name}.`;
        if (isGoogle) throw new Error(message);
        const detail = error instanceof Error ? error.message : String(error);
        throw new Error(`${message} Detalle: ${detail}`);
      });

      if (!tokenResponse.idToken) {
        throw new Error(`No se pudo obtener el id_token de ${name}.`);
      }

      try {
        const loginWithProvider = isGoogle
          ? loginWithGoogle
          : loginWithMicrosoft;
        await login(await loginWithProvider(tokenResponse.idToken));
        requestAnimationFrame(() => {
          router.replace('/(tabs)/map');
        });
      } catch (error) {
        const message =
          error instanceof TypeError &&
          error.message === 'Network request failed'
            ? 'No se pudo conectar al servidor. Verifica tu conexión.'
            : ((error as ApiError)?.detail ??
              'Ocurrió un error inesperado. Inténtalo de nuevo.');
        setAuthError(message);
      }
    } catch (error) {
      setAuthError(
        error instanceof Error
          ? error.message
          : `Error al iniciar sesión con ${name}. Inténtalo de nuevo.`,
      );
    } finally {
      finishAuthentication();
      setLoadingProvider(null);
      attemptInProgress.current = false;
    }
  }

  return {
    loadingProvider,
    error: authError,
    handleGooglePress: () => void signIn('google'),
    handleMicrosoftPress: () => void signIn('microsoft'),
    handleDismissError: () => setAuthError(null),
    googleReady: !!googleRequest,
    microsoftReady: !!microsoftRequest,
  };
}
