import { fireEvent, render, screen } from '@testing-library/react-native';
import { Platform } from 'react-native';

import CreateEventScreen from '@/app/club/create-event';
import { createClubEvent } from '@/services/clubService';

jest.mock('@expo/ui/community/datetime-picker', () => {
  const { View } = jest.requireActual('react-native');
  return {
    DateTimePicker: ({ mode, ...props }: { mode: string }) => (
      <View testID={mode} {...props} />
    ),
  };
});

jest.mock('expo-image', () => ({ Image: () => null }));
jest.mock('expo-router', () => ({
  useLocalSearchParams: () => ({ id: '42' }),
  useRouter: () => ({ back: jest.fn() }),
}));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}));
jest.mock('@/components/ScreenHeader', () => ({ ScreenHeader: () => null }));
jest.mock('@/components/SuccessBottomSheet', () => () => null);
jest.mock('@/context/AuthContext', () => ({
  useAuth: () => ({ token: 'access-token' }),
}));
jest.mock('@/services/clubService', () => ({
  createClubEvent: jest.fn(),
}));

afterEach(() => {
  jest.restoreAllMocks();
});

it('muestra ruedas para elegir el día y la hora en iOS', async () => {
  jest.replaceProperty(Platform, 'OS', 'ios');
  await render(<CreateEventScreen />);

  await fireEvent.press(screen.getByText('20 may 2026'));
  expect(screen.getByTestId('date')).toHaveProp('display', 'spinner');

  await fireEvent.press(screen.getByText('Confirmar'));
  expect(screen.getByTestId('time')).toHaveProp('display', 'spinner');
});

it('confirma día y hora en Android y conserva el inicio si se cancela una edición', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  const day = new Date(new Date().getFullYear() + 1, 5, 10, 12);
  const start = new Date(day.getFullYear(), 5, 10, 15, 30);

  await render(<CreateEventScreen />);

  await fireEvent.press(screen.getByText('20 may 2026'));
  await fireEvent(screen.getByTestId('date'), 'valueChange', {}, day);
  expect(screen.getByTestId('time')).toHaveProp('value', day);
  await fireEvent(screen.getByTestId('time'), 'valueChange', {}, start);
  expect(screen.queryByTestId('time')).toBeNull();

  await fireEvent.press(
    screen.getByText(
      start.toLocaleString('es', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }),
    ),
  );
  const otherDay = new Date(day.getFullYear(), 5, 11, 12);
  await fireEvent(screen.getByTestId('date'), 'valueChange', {}, otherDay);
  await fireEvent(screen.getByTestId('time'), 'dismiss');
  expect(screen.queryByTestId('time')).toBeNull();

  await fireEvent.changeText(
    screen.getByPlaceholderText('Ej. Conferencias sobre IA'),
    'Conferencia',
  );
  await fireEvent.changeText(
    screen.getByPlaceholderText(
      'Describe las actividades que realizarán en tu evento',
    ),
    'Charlas del club',
  );
  await fireEvent.press(screen.getByText('Crear'));

  expect(createClubEvent).toHaveBeenCalledWith(
    42,
    expect.objectContaining({ date: start.toISOString() }),
    'access-token',
  );
});
