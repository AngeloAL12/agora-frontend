import { act, renderHook } from '@testing-library/react-native';

import { useClubs } from '@/hooks/useClubs';
import { useComplaints } from '@/hooks/useComplaints';
import { useMyChats } from '@/hooks/useMyChats';
import { useStaffComplaints } from '@/hooks/useStaffComplaints';
import { getAllClubs, getMyClubs } from '@/services/clubService';
import { getAllComplaints } from '@/services/complaintService';

// Focus effects are collected and only run when the test focuses the tab
const mockFocusEffects: (() => void)[] = [];
const mockRequest = jest.fn(() => Promise.resolve([]));
const mockAuth = { token: 'token', user: { id: 1 } };

jest.mock('expo-router', () => ({
  useFocusEffect: (effect: () => void) => mockFocusEffects.push(effect),
}));
jest.mock('@/context/AuthContext', () => ({ useAuth: () => mockAuth }));
jest.mock('@/hooks/useAuthRequest', () => ({
  useAuthRequest: () => mockRequest,
}));
jest.mock('@/services/clubService', () => ({
  getAllClubs: jest.fn(() => Promise.resolve([])),
  getMyClubs: jest.fn(() => Promise.resolve([])),
}));
jest.mock('@/services/complaintService', () => ({
  getAllComplaints: jest.fn(() => Promise.resolve({ items: [], total: 0 })),
}));
jest.mock('@/services/clubChatManager', () => ({
  clubChatManager: { init: jest.fn() },
}));

describe('tab data hooks', () => {
  it('request nothing until their tab is focused', async () => {
    await renderHook(() => {
      useClubs();
      useComplaints();
      useMyChats();
      useStaffComplaints();
    });

    expect(getAllClubs).not.toHaveBeenCalled();
    expect(getMyClubs).not.toHaveBeenCalled();
    expect(getAllComplaints).not.toHaveBeenCalled();
    expect(mockRequest).not.toHaveBeenCalled();

    // The effects of the last render, one per hook
    await act(async () => mockFocusEffects.slice(-4).forEach((run) => run()));

    expect(getAllClubs).toHaveBeenCalledTimes(1);
    expect(getMyClubs).toHaveBeenCalledTimes(1);
    expect(getAllComplaints).toHaveBeenCalledTimes(1);
    // /complaints/me and /clubs/me
    expect(mockRequest).toHaveBeenCalledTimes(2);
  });
});
