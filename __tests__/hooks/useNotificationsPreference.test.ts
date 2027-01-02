import { act, renderHook, waitFor } from '@testing-library/react-native';
import { useNotificationsPreference } from '../../hooks/useNotificationsPreference';
import { savePreferences } from '../../lib/preferencesStorage';

jest.mock('expo-file-system/legacy', () => ({
  documentDirectory: 'file:///docs/',
  getInfoAsync: jest.fn().mockResolvedValue({ exists: false }),
  readAsStringAsync: jest.fn(),
  writeAsStringAsync: jest.fn(),
}));
jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn().mockResolvedValue(null),
}));

describe('useNotificationsPreference', () => {
  it('applies a preference saved elsewhere without remounting', async () => {
    const { result } = await renderHook(() => useNotificationsPreference());
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.notificationsEnabled).toBe(true);

    await act(async () => {
      await savePreferences({ notificationsEnabled: false });
    });

    expect(result.current.notificationsEnabled).toBe(false);
  });
});
