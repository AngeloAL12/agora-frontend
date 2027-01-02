import { FloatingTabBar } from '@/components/FloatingTabBar';
import { useAuth } from '@/context/AuthContext';
import { useTabBarLayout } from '@/hooks/useTabBarLayout';
import { Redirect, Tabs, usePathname } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

// Tabs with a light background below the header
const LIGHT_PATHS = ['/complaints', '/messages', '/clubs'];

export default function TabsLayout() {
  const pathname = usePathname();
  const { header } = useTabBarLayout();
  const { token, user, isLoading } = useAuth();

  if (isLoading) return null;

  if (!token) return <Redirect href="/auth/onboarding" />;

  if (user?.id_career == null) return <Redirect href="/setup/name" />;

  return (
    <>
      <StatusBar
        style={
          !header.coversClock && LIGHT_PATHS.includes(pathname)
            ? 'dark'
            : 'light'
        }
      />
      <Tabs
        screenOptions={{ headerShown: false }}
        tabBar={(props) => <FloatingTabBar {...props} />}
      >
        <Tabs.Screen name="map" options={{ title: 'Mapa' }} />
        <Tabs.Screen name="complaints" options={{ title: 'Quejas' }} />
        <Tabs.Screen name="messages" options={{ title: 'Mensajes' }} />
        <Tabs.Screen name="clubs" options={{ title: 'Clubs' }} />
        <Tabs.Screen name="profile" options={{ title: 'Perfil' }} />
      </Tabs>
    </>
  );
}
