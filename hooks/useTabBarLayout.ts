import { useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  FLOATING_TAB_BAR_BOTTOM_OFFSET,
  FLOATING_TAB_BAR_HEIGHT,
  getTabBarSide,
  getTabHeaderLayout,
  type TabBarSide,
  type TabHeaderLayout,
} from '@/utils/tabBarLayout';

interface TabBarLayout {
  side: TabBarSide;
  // Height the tab bar covers above the bottom safe area
  bottomSpace: number;
  header: TabHeaderLayout;
}

export function useTabBarLayout(): TabBarLayout {
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  const side = getTabBarSide(insets);
  return {
    side,
    bottomSpace:
      side === 'bottom'
        ? FLOATING_TAB_BAR_HEIGHT + FLOATING_TAB_BAR_BOTTOM_OFFSET
        : 0,
    header: getTabHeaderLayout(insets, window),
  };
}
