// @vitest-environment jsdom
import { onlineManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { sessionKey } from './session';
import { useLogout } from './useLogout';

const { post } = vi.hoisted(() => ({ post: vi.fn() }));
vi.mock('@/shared/api/client', () => ({ api: { POST: post } }));

describe('useLogout', () => {
  afterEach(() => {
    onlineManager.setOnline(true);
    post.mockReset();
  });

  it('ferme la session côté front même hors connexion', async () => {
    post.mockRejectedValue(new TypeError('Failed to fetch'));
    onlineManager.setOnline(false);
    const queryClient = new QueryClient();
    queryClient.setQueryData(sessionKey, { user: { id: 'u1' } });
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
    const { result } = renderHook(() => useLogout(), { wrapper });

    act(() => {
      result.current.mutate('idle');
    });

    await waitFor(() => {
      expect(queryClient.getQueryData(sessionKey)).toEqual({ user: null, reason: 'idle' });
    });
  });
});
