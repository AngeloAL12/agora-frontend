import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';

import { FloatingTabBar } from '@/components/FloatingTabBar';

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}));

jest.mock('expo-blur', () => {
  const ReactNative = require('react-native');
  return {
    BlurView: ({ children }: { children: React.ReactNode }) => (
      <ReactNative.View>{children}</ReactNative.View>
    ),
  };
});

jest.mock('expo-image', () => {
  const ReactNative = require('react-native');
  return {
    Image: ({ accessibilityLabel }: { accessibilityLabel?: string }) => (
      <ReactNative.View accessibilityLabel={accessibilityLabel} />
    ),
  };
});

type MockRoute = {
  key: string;
  name: string;
};

function createProps(routeNames: string[]): BottomTabBarProps {
  const routes: MockRoute[] = routeNames.map((name) => ({
    key: `${name}-key`,
    name,
  }));

  const emit = jest.fn(({ type, target }) => ({
    type,
    target,
    defaultPrevented: false,
    preventDefault: jest.fn(),
  }));
  const navigateToTab = jest.fn();

  return {
    state: {
      index: 0,
      routes,
    },
    descriptors: Object.fromEntries(
      routes.map((route) => [
        route.key,
        {
          key: route.key,
          options: {
            title:
              route.name === 'map'
                ? 'Mapa'
                : route.name === 'ia'
                  ? 'IA'
                  : route.name === 'clubs'
                    ? 'Clubs'
                    : route.name === 'complaints'
                      ? 'Quejas'
                      : route.name === 'profile'
                        ? 'Perfil'
                        : route.name,
          },
          route,
          navigation: {},
          render: jest.fn(),
        },
      ]),
    ) as unknown as BottomTabBarProps['descriptors'],
    emitter: { emit: emit as BottomTabBarProps['emitter']['emit'] },
    navigateToTab,
    insets: { top: 0, right: 0, bottom: 0, left: 0 },
  };
}

describe('FloatingTabBar', () => {
  it('navigates when a tab is pressed', async () => {
    const props = createProps(['map', 'complaints', 'ia', 'clubs', 'profile']);
    const { getByRole } = await render(<FloatingTabBar {...props} />);

    await fireEvent.press(getByRole('tab', { name: 'Quejas' }));

    expect(props.emitter.emit).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'tabPress', target: 'complaints-key' }),
    );
    expect(props.navigateToTab).toHaveBeenCalledWith('complaints-key');
  });

  it('uses friendly accessibility labels and selected state', async () => {
    const props = createProps(['map', 'complaints', 'ia', 'clubs', 'profile']);
    const { getByRole } = await render(<FloatingTabBar {...props} />);

    const mapTab = getByRole('tab', { name: 'Mapa' });
    const profileTab = getByRole('tab', { name: 'Perfil' });

    expect(mapTab).toBeTruthy();
    expect(profileTab).toBeTruthy();
    expect(mapTab.props.accessibilityState).toEqual({ selected: true });
  });

  it('renders even if a route icon is not mapped', async () => {
    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const props = createProps([
      'map',
      'complaints',
      'ia',
      'clubs',
      'profile',
      'extra',
    ]);

    const { getByRole } = await render(<FloatingTabBar {...props} />);

    expect(getByRole('tab', { name: 'extra' })).toBeTruthy();
    warnSpy.mockRestore();
  });

  it('becomes a side bar when the system reserves a strip there', async () => {
    const props = createProps(['map', 'complaints']);
    props.insets = { top: 0, right: 84, bottom: 34, left: 0 };
    const { getByRole, toJSON } = await render(<FloatingTabBar {...props} />);

    expect(toJSON()).toHaveStyle({ right: 21, width: 54 });
    await fireEvent.press(getByRole('tab', { name: 'Quejas' }));
    expect(props.navigateToTab).toHaveBeenCalledWith('complaints-key');
  });
});
