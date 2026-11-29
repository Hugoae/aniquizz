import type {
  BracketFilters,
  BracketFrameSize,
  BracketOffer,
  BracketPreview,
  BracketState,
  BracketSummary,
} from '@aniquizz/shared';
import { serverApiBase } from '@/lib/env';
import { supabase } from '@/lib/supabase';

const API_BASE = serverApiBase();

export class BracketApiError extends Error {
  status: number;
  bracket: BracketState | null;

  constructor(status: number, message: string, bracket: BracketState | null = null) {
    super(message);
    this.name = 'BracketApiError';
    this.status = status;
    this.bracket = bracket;
  }
}

async function authHeaders(): Promise<Record<string, string>> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(await authHeaders()),
    ...((init.headers as Record<string, string> | undefined) ?? {}),
  };
  const res = await fetch(`${API_BASE}${path}`, { ...init, headers });
  if (!res.ok) {
    let message = `Erreur ${res.status}`;
    let bracket: BracketState | null = null;
    try {
      const body = (await res.json()) as { error?: string; bracket?: BracketState | null };
      if (body.error) message = body.error;
      bracket = body.bracket ?? null;
    } catch {
      bracket = null;
    }
    throw new BracketApiError(res.status, message, bracket);
  }
  return (await res.json()) as T;
}

const json = (body: unknown): RequestInit => ({
  method: 'POST',
  body: JSON.stringify(body),
});

export interface BracketListResponse {
  brackets: BracketSummary[];
}

export const bracketApi = {
  preview: (filters: BracketFilters, requested: BracketFrameSize) =>
    request<BracketPreview>('/library/brackets/preview', json({ filters, requested })),
  create: (body: {
    filters: BracketFilters;
    requested: BracketFrameSize;
    offer: BracketOffer;
    variety: boolean;
    test?: boolean;
  }) => request<BracketState>('/library/brackets', json(body)),
  list: () => request<BracketListResponse>('/library/brackets'),
  remove: (id: string) =>
    request<{ deleted: true }>(`/library/brackets/${id}`, { method: 'DELETE' }),
  cancelLaunch: (id: string) =>
    request<{ cancelled: true }>(`/library/brackets/${id}/cancel-launch`, { method: 'POST' }),
  get: (id: string) => request<BracketState>(`/library/brackets/${id}`),
  finishTest: (id: string) =>
    request<BracketState>(`/library/brackets/${id}/finish-test`, { method: 'POST' }),
  choice: (id: string, songId: number, revision: number) =>
    request<BracketState>(`/library/brackets/${id}/choice`, json({ songId, revision })),
  undo: (id: string, revision: number) =>
    request<BracketState>(`/library/brackets/${id}/undo`, json({ revision })),
  abandon: (id: string, revision: number) =>
    request<BracketState>(`/library/brackets/${id}/abandon`, json({ revision })),
};
