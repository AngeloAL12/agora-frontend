import { getTabBarSide, getTabHeaderLayout } from '@/utils/tabBarLayout';

describe('getTabBarSide', () => {
  it('stays at the bottom without a side strip', () => {
    expect(getTabBarSide({ left: 0, right: 0 })).toBe('bottom');
  });

  it('stays at the bottom when the strip is too narrow', () => {
    expect(getTabBarSide({ left: 48, right: 48 })).toBe('bottom');
  });

  it('goes to the side that has the strip', () => {
    expect(getTabBarSide({ left: 0, right: 84 })).toBe('right');
    expect(getTabBarSide({ left: 84, right: 0 })).toBe('left');
  });
});

describe('getTabHeaderLayout', () => {
  it('goes below the status bar when the bar is at the bottom', () => {
    const insets = { top: 62, left: 0, right: 0 };
    expect(getTabHeaderLayout(insets, { width: 402, height: 874 })).toEqual({
      height: 130,
      coversClock: true,
    });
  });

  it('covers the clock of the side strip only in a wide window', () => {
    const insets = { top: 0, left: 0, right: 84 };
    expect(
      getTabHeaderLayout(insets, { width: 466, height: 678 }).coversClock,
    ).toBe(false);
    expect(
      getTabHeaderLayout(insets, { width: 951, height: 669 }).coversClock,
    ).toBe(true);
  });
});
