import { useTranslation } from 'react-i18next';
import {
  Disc,
  Eye,
  LayoutGrid,
  Library,
  Music2,
  Shuffle,
  SlidersHorizontal,
  Target,
  Ungroup,
} from 'lucide-react';
import {
  BRACKET_FRAME_SIZES,
  type BracketFilters,
  type BracketFrameSize,
  type BracketOffer,
  type BracketPreview,
  type LibraryDifficulty,
  type LibrarySongType,
} from '@aniquizz/shared';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import { OptionButton, SectionHeader } from '@/features/hub/components/config/ConfigPrimitives';
import {
  BracketOfferFooter,
  ScopeSearch,
  ToggleRow,
} from '@/features/bracket/components/BracketSetupParts';
import type { FranchisePick } from '@/features/bracket/lib/bracketSetupDraft';

const TYPE_ICONS = { OP: Music2, ED: Disc } as const;

const TYPES: Array<{ id: keyof typeof TYPE_ICONS; labelKey: 'typeOp' | 'typeEd' }> = [
  { id: 'OP', labelKey: 'typeOp' },
  { id: 'ED', labelKey: 'typeEd' },
];

const DIFFICULTIES: Array<{
  id: LibraryDifficulty;
  labelKey: 'diffEasy' | 'diffMedium' | 'diffHard';
  activeClassName: string;
}> = [
  {
    id: 'EASY',
    labelKey: 'diffEasy',
    activeClassName: 'border-success bg-success/15 text-success',
  },
  {
    id: 'MEDIUM',
    labelKey: 'diffMedium',
    activeClassName: 'border-warning bg-warning/15 text-warning',
  },
  {
    id: 'HARD',
    labelKey: 'diffHard',
    activeClassName: 'border-destructive bg-destructive/15 text-destructive',
  },
];

const SCOPES = [
  { id: 'catalogue', title: 'scopeCatalogue', hint: 'scopeCatalogueHint', icon: Library },
  { id: 'franchise', title: 'scopeFranchise', hint: 'scopeFranchiseHint', icon: Ungroup },
] as const;

export interface BracketSetupFormProps {
  scope: 'catalogue' | 'franchise';
  onScope: (scope: 'catalogue' | 'franchise') => void;
  picks: FranchisePick[];
  onRemovePick: (id: number) => void;
  onClearPicks: () => void;
  query: string;
  onQuery: (value: string) => void;
  results: Array<{ id: number; name: string }>;
  onPick: (item: { id: number; name: string }) => void;
  songTypes: LibrarySongType[];
  onToggleType: (type: LibrarySongType) => void;
  difficulties: LibraryDifficulty[];
  onToggleDifficulty: (difficulty: LibraryDifficulty) => void;
  watched: boolean;
  onWatched: (value: boolean) => void;
  variety: boolean;
  onVariety: (value: boolean) => void;
  requested: BracketFrameSize;
  onRequested: (size: BracketFrameSize) => void;
  preview: BracketPreview | null;
  counting: boolean;
  creating: boolean;
  filtersReady: boolean;
  showTest: boolean;
  testActive: boolean;
  onToggleTest: () => void;
  onCreate: (offer: BracketOffer) => void;
}

export function BracketSetupForm(props: BracketSetupFormProps) {
  const { t } = useTranslation('bracket');

  return (
    <div className="glass-card flex flex-col px-5 pb-4 pt-4 md:px-6 md:pb-5 lg:px-8 [@media(min-height:920px)]:min-h-0 [@media(min-height:920px)]:flex-1">
      <div className="space-y-3 [@media(min-height:920px)]:custom-scrollbar [@media(min-height:920px)]:min-h-0 [@media(min-height:920px)]:flex-1 [@media(min-height:920px)]:overflow-y-auto [@media(min-height:920px)]:pr-1">
        <section className="space-y-3">
          <SectionHeader icon={Target} title={t('scopeLabel')} />
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {SCOPES.map(({ id, title, hint, icon: Icon }) => (
              <OptionButton
                key={id}
                active={props.scope === id}
                onClick={() => props.onScope(id)}
                className="p-2.5 text-left"
              >
                <div className="flex items-center gap-2 text-xs font-bold">
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  {t(title)}
                </div>
                <div className="mt-0.5 text-[10px] text-muted-foreground">{t(hint)}</div>
              </OptionButton>
            ))}
          </div>
          {props.scope !== 'catalogue' ? (
            <ScopeSearch
              picks={props.picks}
              query={props.query}
              results={props.results}
              onQuery={props.onQuery}
              onPick={props.onPick}
              onRemovePick={props.onRemovePick}
              onClearPicks={props.onClearPicks}
            />
          ) : null}
        </section>

        <section className="space-y-3 rounded-xl border border-border/60 bg-secondary/10 p-3 shadow-inner">
          <SectionHeader icon={SlidersHorizontal} title={t('filtersLabel')} />
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 md:gap-8">
            <div className="space-y-2">
              <Label className="text-xs font-bold uppercase text-muted-foreground">
                {t('typesLabel')}
              </Label>
              <div className="flex flex-wrap gap-2">
                {TYPES.map(({ id, labelKey }) => {
                  const Icon = TYPE_ICONS[id];
                  return (
                    <OptionButton
                      key={id}
                      active={props.songTypes.includes(id)}
                      activeClassName="border-primary bg-primary text-primary-foreground"
                      onClick={() => props.onToggleType(id)}
                      className="flex items-center gap-2 px-3 py-1.5 text-[11px] font-bold"
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                      {t(labelKey)}
                    </OptionButton>
                  );
                })}
              </div>
            </div>
            <div className="space-y-2">
              <Label className="text-xs font-bold uppercase text-muted-foreground">
                {t('difficultiesLabel')}
              </Label>
              <div className="flex flex-wrap gap-2">
                {DIFFICULTIES.map(({ id, labelKey, activeClassName }) => (
                  <OptionButton
                    key={id}
                    active={props.difficulties.includes(id)}
                    activeClassName={cn(activeClassName, 'shadow-sm')}
                    onClick={() => props.onToggleDifficulty(id)}
                    className="px-3 py-1.5 text-[11px] font-bold uppercase"
                  >
                    {t(labelKey)}
                  </OptionButton>
                ))}
              </div>
            </div>
          </div>
        </section>

        <div className="grid gap-2">
          <ToggleRow
            id="bracket-watched"
            icon={Eye}
            title={t('watchedLabel')}
            hint={t('watchedHint')}
            checked={props.watched}
            onCheckedChange={props.onWatched}
          />
          <ToggleRow
            id="bracket-variety"
            icon={Shuffle}
            title={t('varietyLabel')}
            hint={t('varietyHint')}
            checked={props.variety}
            onCheckedChange={props.onVariety}
          />
        </div>

        <section className="space-y-2">
          <SectionHeader icon={LayoutGrid} title={t('sizeLabel')} />
          <div className="flex flex-wrap gap-2" role="group" aria-label={t('sizeLabel')}>
            {BRACKET_FRAME_SIZES.map((size) => (
              <OptionButton
                key={size}
                active={props.requested === size}
                onClick={() => props.onRequested(size)}
                className="flex-1 py-2 text-sm font-bold tabular-nums"
              >
                {size}
              </OptionButton>
            ))}
          </div>
        </section>
      </div>

      <BracketOfferFooter
        preview={props.preview}
        counting={props.counting}
        creating={props.creating}
        ready={props.filtersReady}
        showTest={props.showTest}
        testActive={props.testActive}
        onToggleTest={props.onToggleTest}
        onCreate={props.onCreate}
      />
    </div>
  );
}
