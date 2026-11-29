import { describe, expect, it } from 'vitest';
import { readNavBracketSetup, resolveSessionDraft } from './bracketSetupDraft';

const draft = {
  scope: 'franchise' as const,
  picks: [{ id: 7, name: 'Naruto' }],
  songTypes: ['OP' as const],
  difficulties: ['EASY' as const, 'MEDIUM' as const, 'HARD' as const],
  watched: true,
  variety: true,
  requested: 64 as const,
  testRun: false,
};

describe('bracket setup draft', () => {
  it('keeps a refresh only when the server process is the same', () => {
    const raw = JSON.stringify({ bootId: 'boot-a', draft });
    expect(resolveSessionDraft(raw, 'boot-a').draft?.requested).toBe(64);
    expect(resolveSessionDraft(raw, 'boot-a').clear).toBe(false);
  });

  it('drops the draft when the server process changed', () => {
    const raw = JSON.stringify({ bootId: 'boot-a', draft });
    expect(resolveSessionDraft(raw, 'boot-b')).toEqual({ draft: null, clear: true });
  });

  it('drops a draft saved before the boot id existed', () => {
    expect(resolveSessionDraft(JSON.stringify(draft), 'boot-a')).toEqual({
      draft: null,
      clear: true,
    });
  });

  it('leaves storage alone when the server cannot be identified', () => {
    const raw = JSON.stringify({ bootId: 'boot-a', draft });
    expect(resolveSessionDraft(raw, null)).toEqual({ draft: null, clear: false });
    expect(resolveSessionDraft(null, 'boot-a')).toEqual({ draft: null, clear: false });
  });

  it('reads the draft carried by the in-app return', () => {
    expect(readNavBracketSetup({ bracketSetup: draft })?.picks).toEqual([
      { id: 7, name: 'Naruto' },
    ]);
    expect(readNavBracketSetup(null)).toBeNull();
  });
});
