import { AuthProvider, useAuth } from '@/context/AuthContext';
import { LikesProvider } from '@/context/LikesContext';
import { NotificationsProvider } from '@/context/NotificationsContext';
import { useAppFonts } from '@/hooks/useFonts';
import { useNotificationsPreference } from '@/hooks/useNotificationsPreference';
import { usePushNotifications } from '@/hooks/usePushNotifications';
import { deletePushToken, savePushToken } from '@/services/authService';
import { NoInternetModal } from '@/components/NoInternetModal';
import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

SplashScreen.preventAutoHideAsync();

function AppContent() {
  const { token, refreshToken, setTokens, logout } = useAuth();
  const { notificationsEnabled, isLoading } = useNotificationsPreference();
  // Wait for the stored preference so a disabled user is never registered
  const pushEnabled = !isLoading && notificationsEnabled;
  const { expoPushToken } = usePushNotifications(pushEnabled);

  useEffect(() => {
    if (!token || isLoading) return;
    if (notificationsEnabled && !expoPushToken) return;

    const options = {
      refreshToken: refreshToken ?? undefined,
      onTokenRefreshed: (newAccess: string, newRefresh: string) => {
        setTokens(newAccess, newRefresh).catch(() => {});
      },
      onRefreshFailed: () => {
        logout().catch(() => {});
      },
    };
    const request =
      notificationsEnabled && expoPushToken
        ? savePushToken(expoPushToken, token, options)
        : deletePushToken(token, options);

    request.catch(() => {
      // silent — push token registration is non-critical
    });
  }, [
    token,
    expoPushToken,
    refreshToken,
    setTokens,
    logout,
    notificationsEnabled,
    isLoading,
  ]);

  return (
    <LikesProvider>
      <NotificationsProvider>
        <BottomSheetModalProvider>
          <Stack screenOptions={{ headerShown: false }} />
        </BottomSheetModalProvider>
      </NotificationsProvider>
    </LikesProvider>
  );
}

export default function RootLayout() {
  const [fontsLoaded] = useAppFonts();

  useEffect(() => {
    if (fontsLoaded) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded]);

  if (!fontsLoaded) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <View style={{ flex: 1 }}>
        <NoInternetModal />
        <AuthProvider>
          <AppContent />
        </AuthProvider>
      </View>
    </GestureHandlerRootView>
  );
}
