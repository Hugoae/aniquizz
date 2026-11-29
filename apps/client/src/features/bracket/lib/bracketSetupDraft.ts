import {
  bracketFranchiseIds,
  isBracketFrameSize,
  type BracketFrameSize,
  type BracketState,
  type LibraryDifficulty,
  type LibrarySongType,
} from '@aniquizz/shared';
import { serverApiBase } from '@/lib/env';

const SETUP_KEY = 'aniquizz.bracket.setup';

const SONG_TYPES = ['OP', 'ED'] as const satisfies readonly LibrarySongType[];
const DIFFICULTIES = ['EASY', 'MEDIUM', 'HARD'] as const satisfies readonly LibraryDifficulty[];

export interface FranchisePick {
  id: number;
  name: string;
}

/** What the setup form can show again after the player leaves a bracket. */
export interface BracketSetupDraft {
  scope: 'catalogue' | 'franchise';
  picks: FranchisePick[];
  songTypes: LibrarySongType[];
  difficulties: LibraryDifficulty[];
  watched: boolean;
  variety: boolean;
  requested: BracketFrameSize;
  testRun: boolean;
}

const asList = <T extends string>(value: unknown, allowed: readonly T[]): T[] => {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is T => typeof item === 'string' && allowed.includes(item as T));
};

const parseDraft = (value: unknown): BracketSetupDraft | null => {
  if (!value || typeof value !== 'object') return null;
  const raw = value as Record<string, unknown>;
  const songTypes = asList(raw.songTypes, SONG_TYPES);
  const difficulties = asList(raw.difficulties, DIFFICULTIES);
  if (songTypes.length === 0 || difficulties.length === 0) return null;
  if (typeof raw.requested !== 'number' || !isBracketFrameSize(raw.requested)) return null;
  if (raw.scope !== 'catalogue' && raw.scope !== 'franchise') return null;

  const picks = readPicks(raw);
  if (raw.scope === 'franchise' && picks.length === 0) return null;

  return {
    scope: raw.scope,
    picks,
    songTypes,
    difficulties,
    watched: raw.watched === true,
    variety: raw.variety !== false,
    requested: raw.requested,
    testRun: raw.testRun === true,
  };
};

const asPick = (value: unknown): FranchisePick | null => {
  if (!value || typeof value !== 'object') return null;
  const id = (value as { id?: unknown }).id;
  const name = (value as { name?: unknown }).name;
  if (typeof id !== 'number' || typeof name !== 'string' || name.trim().length === 0) return null;
  return { id, name: name.trim() };
};

/** Accepts the current list and the older single-franchise draft. */
const readPicks = (raw: Record<string, unknown>): FranchisePick[] => {
  const source = Array.isArray(raw.picks) ? raw.picks : raw.picked != null ? [raw.picked] : [];
  const picks: FranchisePick[] = [];
  for (const item of source) {
    const pick = asPick(item);
    if (pick && !picks.some((kept) => kept.id === pick.id)) picks.push(pick);
  }
  return picks;
};

/** Stored filters, mapped onto the fields the setup form still edits. */
export function draftFromBracket(state: BracketState): BracketSetupDraft {
  const filters = state.filters;
  const songTypes = asList(filters?.songTypes, SONG_TYPES);
  const difficulties = asList(filters?.difficulties, DIFFICULTIES);
  const ids = filters?.scope === 'franchise' ? bracketFranchiseIds(filters) : [];
  const labels = filters?.franchiseLabels ?? [];
  const picks: FranchisePick[] = ids.flatMap((id, index) => {
    const named = labels[index];
    if (named) return [{ id, name: named }];
    if (ids.length === 1 && filters?.label) return [{ id, name: filters.label }];
    return [];
  });

  return {
    scope: picks.length > 0 ? 'franchise' : 'catalogue',
    picks,
    songTypes: songTypes.length > 0 ? songTypes : ['OP', 'ED'],
    difficulties: difficulties.length > 0 ? difficulties : ['EASY', 'MEDIUM', 'HARD'],
    watched: filters?.watched === true,
    variety: state.variety,
    requested: isBracketFrameSize(state.frameSize) ? state.frameSize : 16,
    testRun: state.testBracket,
  };
}

/** In-app return from a bracket. A full reload has no navigation state. */
export function readNavBracketSetup(navState: unknown): BracketSetupDraft | null {
  if (!navState || typeof navState !== 'object' || !('bracketSetup' in navState)) return null;
  return parseDraft((navState as { bracketSetup?: unknown }).bracketSetup);
}

/**
 * A refresh may restore the draft only when `bootId` is the process that saved it.
 * A missing id, an old draft, or a different process asks the caller to drop the key.
 * A failed boot check leaves the key alone.
 */
export function resolveSessionDraft(
  raw: string | null,
  bootId: string | null,
): { draft: BracketSetupDraft | null; clear: boolean } {
  if (!raw) return { draft: null, clear: false };
  if (!bootId) return { draft: null, clear: false };
  try {
    const stored = JSON.parse(raw) as unknown;
    if (!stored || typeof stored !== 'object') return { draft: null, clear: true };
    const savedBoot = (stored as { bootId?: unknown }).bootId;
    const draft = parseDraft((stored as { draft?: unknown }).draft);
    if (typeof savedBoot !== 'string' || !draft || savedBoot !== bootId) {
      return { draft: null, clear: true };
    }
    return { draft, clear: false };
  } catch {
    return { draft: null, clear: true };
  }
}

export async function fetchServerBoot(): Promise<string | null> {
  try {
    const res = await fetch(`${serverApiBase()}/health`, { cache: 'no-store' });
    if (!res.ok) return null;
    const body: unknown = await res.json();
    if (!body || typeof body !== 'object' || !('bootId' in body)) return null;
    const bootId = (body as { bootId: unknown }).bootId;
    return typeof bootId === 'string' && bootId.length > 0 ? bootId : null;
  } catch {
    return null;
  }
}

export async function saveBracketSetupDraft(draft: BracketSetupDraft): Promise<void> {
  const bootId = await fetchServerBoot();
  if (!bootId) return;
  try {
    sessionStorage.setItem(SETUP_KEY, JSON.stringify({ bootId, draft }));
  } catch {
    // Private mode can reject storage. The navigation state still carries the draft.
  }
}

export function readStoredBracketSetupRaw(): string | null {
  try {
    return sessionStorage.getItem(SETUP_KEY);
  } catch {
    return null;
  }
}

export function clearStoredBracketSetup(): void {
  try {
    sessionStorage.removeItem(SETUP_KEY);
  } catch {
    // Ignore a storage that is already unavailable.
  }
}
