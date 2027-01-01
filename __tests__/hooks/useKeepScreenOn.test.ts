import { act, renderHook } from '@testing-library/react-native';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';

import { useKeepScreenOn } from '@/hooks/useKeepScreenOn';

jest.mock('expo-keep-awake', () => ({
  activateKeepAwakeAsync: jest.fn(() => Promise.resolve()),
  deactivateKeepAwake: jest.fn(() => Promise.resolve()),
}));

describe('useKeepScreenOn', () => {
  beforeEach(() => jest.clearAllMocks());

  it('keeps the screen on only while active', async () => {
    const { rerender } = await renderHook(
      ({ active }: { active: boolean }) => useKeepScreenOn(active, 'route'),
      { initialProps: { active: false } },
    );
    expect(activateKeepAwakeAsync).not.toHaveBeenCalled();

    await rerender({ active: true });
    expect(activateKeepAwakeAsync).toHaveBeenCalledWith('route');
    expect(deactivateKeepAwake).not.toHaveBeenCalled();

    await rerender({ active: false });
    await act(async () => {});
    expect(deactivateKeepAwake).toHaveBeenCalledWith('route');
  });

  it('releases the screen when leaving', async () => {
    const { unmount } = await renderHook(() => useKeepScreenOn(true, 'route'));
    await unmount();
    await act(async () => {});
    expect(deactivateKeepAwake).toHaveBeenCalledTimes(1);
  });
});
