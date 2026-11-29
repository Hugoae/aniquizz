import { describe, expect, it, vi } from 'vitest';

vi.mock('@aniquizz/database', () => ({ prisma: {} }));

import { franchiseSuggestionRank } from './franchiseSuggest';

describe('franchiseSuggestionRank', () => {
  it('prefers a name that starts with the query over one that only contains it', () => {
    expect(franchiseSuggestionRank('Naruto', 'nar')).toBe(0);
    expect(franchiseSuggestionRank('Boruto: Naruto Next Generations', 'nar')).toBe(1);
    expect(franchiseSuggestionRank('Xnaruto', 'nar')).toBe(2);
  });
});
