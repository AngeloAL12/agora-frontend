import type { EdgeInsets } from 'react-native-safe-area-context';

export const FLOATING_TAB_BAR_HEIGHT = 70;
export const FLOATING_TAB_BAR_BOTTOM_OFFSET = 8;

// Same width and distance to the edge as the system status pill on iPhone Duo,
// so that both line up.
export const SIDE_TAB_BAR_WIDTH = 54;
export const SIDE_TAB_BAR_EDGE_OFFSET = 21;

export type TabBarSide = 'bottom' | 'left' | 'right';

// The bar goes to the side when the system reserves a strip there where it
// fits. Only the insets tell: the strip can be on either side.
export function getTabBarSide(
  insets: Pick<EdgeInsets, 'left' | 'right'>,
): TabBarSide {
  const needed = SIDE_TAB_BAR_WIDTH + SIDE_TAB_BAR_EDGE_OFFSET;
  if (insets.right >= needed) return 'right';
  if (insets.left >= needed) return 'left';
  return 'bottom';
}

// Header content of every tab, below the top safe area.
const HEADER_CONTENT_HEIGHT = 68;

// With a side strip there is no top inset and the system clock is in the strip.
// In the tall window it sits just below this height, so it stays on the light
// background; in the wide one it is at the top, and the header covers it whole.
const SIDE_HEADER_HEIGHT = 80;
const SIDE_HEADER_HEIGHT_WIDE = 104;

export interface TabHeaderLayout {
  height: number;
  // Whether the system clock is over the header
  coversClock: boolean;
}

export function getTabHeaderLayout(
  insets: Pick<EdgeInsets, 'top' | 'left' | 'right'>,
  window: { width: number; height: number },
): TabHeaderLayout {
  if (getTabBarSide(insets) === 'bottom') {
    return { height: insets.top + HEADER_CONTENT_HEIGHT, coversClock: true };
  }
  const isWide = window.width > window.height;
  return {
    height:
      insets.top + (isWide ? SIDE_HEADER_HEIGHT_WIDE : SIDE_HEADER_HEIGHT),
    coversClock: isWide,
  };
}
