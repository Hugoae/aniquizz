import type { ReactNode } from 'react';
import type {
  LibraryDifficulty,
  LibraryDiscoveredFilter,
  LibraryLikedFilter,
  LibrarySongType,
} from '@aniquizz/shared';
import { Button } from '@/components/ui/button';
import { DialogTitle } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { LIBRARY_COPY, LIBRARY_SONG_TYPE_OPTIONS } from '@/features/library/copy/libraryCopy';
import {
  libraryDifficultyFilterClass,
  libraryDifficultyLabel,
} from '@/features/library/lib/libraryStyles';

const DIFFICULTY_OPTIONS: LibraryDifficulty[] = ['EASY', 'MEDIUM', 'HARD'];

const DISCOVERED_OPTIONS: Array<{ value: LibraryDiscoveredFilter | ''; label: string }> = [
  {
    value: '',
    get label() {
      return LIBRARY_COPY.filterDiscoveredAll;
    },
  },
  {
    value: 'heard',
    get label() {
      return LIBRARY_COPY.filterDiscoveredHeard;
    },
  },
  {
    value: 'unheard',
    get label() {
      return LIBRARY_COPY.filterDiscoveredUnheard;
    },
  },
];

const LIKED_OPTIONS: Array<{ value: LibraryLikedFilter | ''; label: string }> = [
  {
    value: '',
    get label() {
      return LIBRARY_COPY.filterLikedAll;
    },
  },
  {
    value: 'liked',
    get label() {
      return LIBRARY_COPY.filterLikedOnly;
    },
  },
  {
    value: 'unliked',
    get label() {
      return LIBRARY_COPY.filterLikedExclude;
    },
  },
];

function FilterSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <h3 className="text-xs font-semibold text-foreground">{title}</h3>
      {children}
    </section>
  );
}

interface LibraryFiltersProps {
  songTypes: LibrarySongType[];
  onToggleSongType: (type: LibrarySongType) => void;
  difficulties: LibraryDifficulty[];
  onToggleDifficulty: (difficulty: LibraryDifficulty) => void;
  discovered: LibraryDiscoveredFilter | '';
  onDiscoveredChange: (filter: LibraryDiscoveredFilter | '') => void;
  liked: LibraryLikedFilter | '';
  onLikedChange: (filter: LibraryLikedFilter | '') => void;
  isAuthenticated: boolean;
  onClear: () => void;
  showHeading?: boolean;
  titleAsDialogTitle?: boolean;
}

export function LibraryFilters({
  songTypes,
  onToggleSongType,
  difficulties,
  onToggleDifficulty,
  discovered,
  onDiscoveredChange,
  liked,
  onLikedChange,
  isAuthenticated,
  onClear,
  showHeading = true,
  titleAsDialogTitle = false,
}: LibraryFiltersProps) {
  const hasActiveFilters =
    songTypes.length > 0 || difficulties.length > 0 || discovered !== '' || liked !== '';

  return (
    <section className="space-y-6" aria-label={LIBRARY_COPY.filtersAria}>
      {showHeading ? (
        <div className="flex items-center justify-between gap-3">
          {titleAsDialogTitle ? (
            <DialogTitle className="font-display text-lg font-bold tracking-tight">
              {LIBRARY_COPY.filterDialogTitle}
            </DialogTitle>
          ) : (
            <h2 className="font-display text-lg font-bold tracking-tight">
              {LIBRARY_COPY.filterDialogTitle}
            </h2>
          )}
          {hasActiveFilters ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onClear}
              className="h-8 px-2 text-xs"
            >
              {LIBRARY_COPY.filterClear}
            </Button>
          ) : null}
        </div>
      ) : null}

      <FilterSection title={LIBRARY_COPY.filterSectionTypes}>
        <div
          className="flex flex-wrap gap-2"
          role="group"
          aria-label={LIBRARY_COPY.filterSectionTypes}
        >
          {LIBRARY_SONG_TYPE_OPTIONS.map((option) => {
            const active = songTypes.includes(option.value);
            return (
              <Button
                key={option.value}
                type="button"
                size="sm"
                variant={active ? 'default' : 'outline'}
                className={cn('h-9 px-3 text-xs font-semibold', !active && 'bg-card/60')}
                aria-pressed={active}
                onClick={() => onToggleSongType(option.value)}
              >
                {option.label}
              </Button>
            );
          })}
        </div>
      </FilterSection>

      <FilterSection title={LIBRARY_COPY.filterSectionDifficulty}>
        <div
          className="flex flex-wrap gap-2"
          role="group"
          aria-label={LIBRARY_COPY.filterSectionDifficulty}
        >
          {DIFFICULTY_OPTIONS.map((difficulty) => {
            const active = difficulties.includes(difficulty);
            return (
              <button
                key={difficulty}
                type="button"
                aria-pressed={active}
                onClick={() => onToggleDifficulty(difficulty)}
                className={cn(
                  'h-9 rounded-lg border px-3 text-xs font-bold uppercase tracking-wide transition-colors',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
                  libraryDifficultyFilterClass(difficulty, active),
                )}
              >
                {libraryDifficultyLabel(difficulty)}
              </button>
            );
          })}
        </div>
      </FilterSection>

      {isAuthenticated ? (
        <>
          <FilterSection title={LIBRARY_COPY.filterSectionDiscovered}>
            <div
              className="flex flex-wrap gap-2"
              role="group"
              aria-label={LIBRARY_COPY.filterSectionDiscovered}
            >
              {DISCOVERED_OPTIONS.map((option) => {
                const active = discovered === option.value;
                return (
                  <Button
                    key={option.value || 'all'}
                    type="button"
                    size="sm"
                    variant={active ? 'secondary' : 'outline'}
                    className={cn('h-9 px-3 text-xs font-semibold', !active && 'bg-card/60')}
                    aria-pressed={active}
                    onClick={() => onDiscoveredChange(option.value)}
                  >
                    {option.label}
                  </Button>
                );
              })}
            </div>
          </FilterSection>

          <FilterSection title={LIBRARY_COPY.filterSectionLiked}>
            <div
              className="flex flex-wrap gap-2"
              role="group"
              aria-label={LIBRARY_COPY.filterSectionLiked}
            >
              {LIKED_OPTIONS.map((option) => {
                const active = liked === option.value;
                return (
                  <Button
                    key={option.value || 'liked-all'}
                    type="button"
                    size="sm"
                    variant={active ? 'secondary' : 'outline'}
                    className={cn('h-9 px-3 text-xs font-semibold', !active && 'bg-card/60')}
                    aria-pressed={active}
                    onClick={() => onLikedChange(option.value)}
                  >
                    {option.label}
                  </Button>
                );
              })}
            </div>
          </FilterSection>
        </>
      ) : (
        <div className="rounded-xl border border-border/60 bg-secondary/20 p-3 text-xs leading-relaxed text-muted-foreground">
          {LIBRARY_COPY.emptyPersonalHint}
        </div>
      )}
    </section>
  );
}
