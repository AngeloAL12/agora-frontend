import { act, renderHook } from '@testing-library/react-native';
import { Alert } from 'react-native';
import { useCreateComplaintForm } from '../../hooks/useCreateComplaintForm';
import { refreshNotifications } from '../../hooks/useNotifications';
import { createComplaint } from '../../services/complaintService';

jest.mock('expo-image-picker', () => ({}));
jest.mock('../../context/AuthContext', () => ({
  useAuth: () => ({ token: 'test-token' }),
}));
jest.mock('../../services/complaintService', () => ({
  createComplaint: jest.fn(),
}));
jest.mock('../../hooks/useNotifications', () => ({
  refreshNotifications: jest.fn(),
}));

const mockCreateComplaint = createComplaint as jest.Mock;

async function submit() {
  const onSuccess = jest.fn();
  const { result } = await renderHook(() => useCreateComplaintForm());
  await act(async () => {
    result.current.setTitle('Lámpara rota');
    result.current.setDescription('No enciende');
  });

  const timeoutSpy = jest.spyOn(global, 'setTimeout');
  await act(async () => {
    await result.current.handleSubmit({ type: 'report', onSuccess });
  });
  // Run the delayed refresh now instead of leaving its timer open
  timeoutSpy.mock.calls.forEach(([callback], i) => {
    if (callback !== refreshNotifications) return;
    clearTimeout(timeoutSpy.mock.results[i].value);
    callback();
  });
  timeoutSpy.mockRestore();
  return onSuccess;
}

describe('useCreateComplaintForm', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('refreshes notifications after creating a report', async () => {
    mockCreateComplaint.mockResolvedValueOnce({ id: 7 });

    const onSuccess = await submit();

    expect(onSuccess).toHaveBeenCalledWith(7);
    expect(refreshNotifications).toHaveBeenCalled();
  });

  it('does not refresh notifications when creation fails', async () => {
    mockCreateComplaint.mockRejectedValueOnce(new Error('fail'));
    jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    jest.spyOn(console, 'log').mockImplementation(() => {});

    const onSuccess = await submit();

    expect(onSuccess).not.toHaveBeenCalled();
    expect(refreshNotifications).not.toHaveBeenCalled();
  });
});
