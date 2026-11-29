import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { Eye, ListMusic, X } from 'lucide-react';
import { visibleBracketOffers, type BracketOffer, type BracketPreview } from '@aniquizz/shared';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { formatAppNumber } from '@/lib/i18n/format';
import { cn } from '@/lib/utils';
import { FOCUS_RING } from '@/features/hub/components/config/ConfigPrimitives';
import type { FranchisePick } from '@/features/bracket/lib/bracketSetupDraft';

const SUGGESTION_LIST_ID = 'bracket-scope-suggestions';

export function ScopeSearch({
  picks,
  query,
  results,
  onQuery,
  onPick,
  onRemovePick,
  onClearPicks,
}: {
  picks: FranchisePick[];
  query: string;
  results: FranchisePick[];
  onQuery: (value: string) => void;
  onPick: (item: FranchisePick) => void;
  onRemovePick: (id: number) => void;
  onClearPicks: () => void;
}) {
  const { t } = useTranslation('bracket');
  const [activeIndex, setActiveIndex] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);
  const label = t('searchFranchise');
  const open = query.trim().length >= 2;

  useEffect(() => {
    setActiveIndex(0);
  }, [query, results]);

  useEffect(() => {
    listRef.current
      ?.querySelector<HTMLElement>(`[data-index="${activeIndex}"]`)
      ?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex, results]);

  const pickActive = (): void => {
    const item = results[activeIndex];
    if (item) onPick(item);
  };

  const showList = open && results.length > 0;

  return (
    <div>
      <Label htmlFor="bracket-scope-search" className="sr-only">
        {label}
      </Label>
      <Input
        id="bracket-scope-search"
        role="combobox"
        aria-expanded={showList}
        aria-controls={SUGGESTION_LIST_ID}
        aria-autocomplete="list"
        aria-activedescendant={
          showList && results[activeIndex]
            ? `bracket-suggestion-${results[activeIndex].id}`
            : undefined
        }
        autoComplete="off"
        value={query}
        onChange={(event) => onQuery(event.target.value)}
        placeholder={label}
        className={cn(
          'focus-visible:border-primary focus-visible:ring-0 focus-visible:ring-offset-0',
          showList && 'rounded-b-none border-primary',
        )}
        onKeyDown={(event) => {
          if (!showList) return;
          if (event.key === 'ArrowDown') {
            event.preventDefault();
            setActiveIndex((index) => Math.min(index + 1, results.length - 1));
          } else if (event.key === 'ArrowUp') {
            event.preventDefault();
            setActiveIndex((index) => Math.max(index - 1, 0));
          } else if (event.key === 'Enter') {
            event.preventDefault();
            pickActive();
          } else if (event.key === 'Escape') {
            event.preventDefault();
            onQuery('');
          }
        }}
      />
      {showList ? (
        <div
          ref={listRef}
          id={SUGGESTION_LIST_ID}
          role="listbox"
          aria-label={label}
          className="-mt-px overflow-hidden rounded-b-lg border border-t-0 border-primary bg-card"
        >
          {results.map((result, index) => (
            <button
              key={result.id}
              id={`bracket-suggestion-${result.id}`}
              type="button"
              role="option"
              data-index={index}
              aria-selected={index === activeIndex}
              className={cn(
                'flex w-full items-center justify-between border-b border-border/50 px-3 py-2 text-left text-sm font-medium last:border-0',
                index === activeIndex
                  ? 'border-l-4 border-l-primary bg-primary/20 text-primary'
                  : 'hover:bg-primary/20 hover:text-primary',
                FOCUS_RING,
              )}
              onMouseEnter={() => setActiveIndex(index)}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => onPick(result)}
            >
              <span className="truncate">{result.name}</span>
              {index === activeIndex ? (
                <span className="ml-2 shrink-0 rounded-sm border border-current px-1 font-mono text-[10px] opacity-60">
                  {t('searchEnter')}
                </span>
              ) : null}
            </button>
          ))}
        </div>
      ) : null}
      {open && results.length === 0 ? (
        <p className="mt-2 text-sm text-muted-foreground">{t('searchEmpty')}</p>
      ) : null}
      {!open && picks.length === 0 ? (
        <p className="mt-2 text-[11px] text-muted-foreground">{t('searchHint')}</p>
      ) : null}
      {picks.length > 0 ? (
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          {picks.map((pick) => (
            <span
              key={pick.id}
              className="inline-flex max-w-full items-center gap-1 rounded-full border border-primary/40 bg-primary/10 py-0.5 pl-2.5 pr-1 text-xs font-medium text-foreground"
            >
              <span className="max-w-[14rem] truncate">{pick.name}</span>
              <button
                type="button"
                className={cn(
                  'rounded-full p-0.5 text-muted-foreground hover:text-foreground',
                  FOCUS_RING,
                )}
                aria-label={t('clearPick', { name: pick.name })}
                onClick={() => onRemovePick(pick.id)}
              >
                <X className="h-3 w-3" aria-hidden="true" />
              </button>
            </span>
          ))}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-7 px-2 text-xs"
            onClick={onClearPicks}
          >
            {t('clearAll')}
          </Button>
        </div>
      ) : null}
    </div>
  );
}

export function ToggleRow({
  id,
  icon: Icon,
  title,
  hint,
  checked,
  disabled = false,
  onCheckedChange,
}: {
  id: string;
  icon: typeof Eye;
  title: string;
  hint: string;
  checked: boolean;
  disabled?: boolean;
  onCheckedChange: (value: boolean) => void;
}) {
  return (
    <div className="flex items-start justify-between gap-3 rounded-xl border border-border/60 bg-card/40 px-3 py-2.5">
      <div className="min-w-0 space-y-0.5">
        <div className="flex items-center gap-1.5">
          <Icon className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
          <Label htmlFor={id} className="text-xs font-bold uppercase tracking-wide">
            {title}
          </Label>
        </div>
        <p id={`${id}-help`} className="text-[11px] leading-snug text-muted-foreground">
          {hint}
        </p>
      </div>
      <Switch
        id={id}
        checked={checked}
        disabled={disabled}
        onCheckedChange={onCheckedChange}
        aria-describedby={`${id}-help`}
      />
    </div>
  );
}

export function BracketOfferFooter({
  preview,
  counting,
  creating,
  ready,
  showTest,
  testActive,
  onToggleTest,
  onCreate,
}: {
  preview: BracketPreview | null;
  counting: boolean;
  creating: boolean;
  ready: boolean;
  showTest: boolean;
  testActive: boolean;
  onToggleTest: () => void;
  onCreate: (offer: BracketOffer) => void;
}) {
  const { t } = useTranslation('bracket');
  const offers = preview ? visibleBracketOffers(preview) : null;
  const byeForSize =
    offers?.byes &&
    preview != null &&
    preview.requested > preview.eligible &&
    offers.byes.frameSize === preview.requested
      ? offers.byes
      : null;
  const primary = offers?.draw ?? byeForSize ?? offers?.expand ?? null;
  const byeNote = primary?.kind === 'byes';

  return (
    <div className="mt-3 flex shrink-0 flex-col gap-2 border-t border-border/60 pt-3">
      <PoolLine preview={preview} counting={counting} ready={ready} />
      {primary ? (
        <div className="flex items-stretch gap-2">
          <Button
            type="button"
            variant="glow"
            className="min-w-0 flex-1 rounded-lg text-base font-bold"
            disabled={creating || counting}
            onClick={() => onCreate(primary)}
          >
            {offerTitle(primary, preview, t)}
          </Button>
          {showTest ? (
            <button
              type="button"
              aria-pressed={testActive}
              onClick={onToggleTest}
              className={cn(
                'shrink-0 rounded-lg border px-3 text-sm font-medium transition-colors',
                FOCUS_RING,
                testActive
                  ? 'border-destructive bg-destructive text-destructive-foreground shadow-sm'
                  : 'border-border/60 bg-card/40 text-muted-foreground hover:border-border hover:bg-card/80 hover:text-foreground',
              )}
            >
              {t('testLabel')}
            </button>
          ) : null}
        </div>
      ) : null}
      {byeNote ? <OfferNote offer={primary} t={t} /> : null}
      {primary?.kind === 'expand' ? <OfferNote offer={primary} t={t} /> : null}
      {creating ? (
        <p className="text-center text-sm text-muted-foreground">{t('creating')}</p>
      ) : null}
    </div>
  );
}

function PoolLine({
  preview,
  counting,
  ready,
}: {
  preview: BracketPreview | null;
  counting: boolean;
  ready: boolean;
}) {
  const { t } = useTranslation('bracket');
  if (!ready)
    return <p className="text-center text-sm text-muted-foreground">{t('pickRequired')}</p>;
  const count = preview?.eligible ?? 0;
  return (
    <div className="rounded-xl border border-border/60 bg-card/40 px-3 py-2.5">
      <p className="mb-2 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
        <ListMusic className="h-3 w-3 text-primary" aria-hidden="true" />
        {t('poolLabel')}
      </p>
      <p className="text-lg font-bold tabular-nums leading-none">
        {counting ? '…' : formatAppNumber(count)}
        <span className="ml-1.5 text-xs font-medium text-muted-foreground">
          {count > 1 ? t('poolUnitMany') : t('poolUnitOne')}
        </span>
      </p>
      {preview?.listError === 'no_list' ? (
        <p className="mt-2 text-[11px] leading-snug text-warning">{t('noList')}</p>
      ) : null}
      {preview?.listError === 'anilist_blocked' ? (
        <p className="mt-2 text-[11px] leading-snug text-warning">{t('listBlocked')}</p>
      ) : null}
      {preview?.belowMin ? (
        <p className="mt-2 text-[11px] leading-snug text-muted-foreground">{t('belowMin')}</p>
      ) : null}
    </div>
  );
}

function offerTitle(
  offer: BracketOffer,
  preview: BracketPreview | null,
  t: TFunction<'bracket'>,
): string {
  if (offer.kind === 'draw') {
    return t(preview?.eligible === offer.frameSize ? 'offerDrawAll' : 'offerDraw', {
      size: offer.frameSize,
    });
  }
  if (offer.kind === 'byes') {
    return t('offerDraw', { size: offer.frameSize });
  }
  if (offer.insideCount === 0) return t('offerExpandEmpty', { size: offer.frameSize });
  return t('offerExpand', { outside: formatAppNumber(offer.outsideCount) });
}

function OfferNote({ offer, t }: { offer: BracketOffer | null; t: TFunction<'bracket'> }) {
  if (!offer) return null;
  const hint = offerHint(offer, t);
  if (!hint) return null;
  return (
    <p className="text-center text-xs leading-relaxed text-muted-foreground text-pretty">{hint}</p>
  );
}

function offerHint(offer: BracketOffer, t: TFunction<'bracket'>): string {
  if (offer.kind === 'draw') return '';
  if (offer.kind === 'byes') {
    return t('offerByesHint', {
      count: offer.byeCount,
      byes: formatAppNumber(offer.byeCount),
    });
  }
  return t('offerExpandHint', {
    inside: formatAppNumber(offer.insideCount),
    outside: formatAppNumber(offer.outsideCount),
  });
}
