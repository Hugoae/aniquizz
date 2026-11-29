import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Ban, Crown, Eye, Trash2, Trophy } from 'lucide-react';
import type { BracketSummary } from '@aniquizz/shared';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { formatAppDate } from '@/lib/i18n/format';
import { SectionHeader } from '@/features/hub/components/config/ConfigPrimitives';
import { TestMatchMark } from '@/features/hub/components/config/TestMatchOption';
import { cn } from '@/lib/utils';
import { bracketPlayPath } from '@/features/bracket/lib/bracketPaths';

const STATUS_CLASS = {
  IN_PROGRESS: 'bg-accent/15 text-accent',
  COMPLETED: 'bg-success/15 text-success',
  ABANDONED: 'bg-muted text-muted-foreground',
} as const;

interface BracketHistoryProps {
  brackets: BracketSummary[];
  abandoningId: string | null;
  deletingId: string | null;
  onAbandon: (bracket: BracketSummary) => void;
  onDelete: (bracket: BracketSummary) => void;
}

function IconAction({
  label,
  disabled,
  destructive = false,
  onClick,
  href,
  children,
}: {
  label: string;
  disabled?: boolean;
  destructive?: boolean;
  onClick?: () => void;
  href?: string;
  children: ReactNode;
}) {
  const className = cn('h-7 w-7', destructive && 'text-destructive hover:text-destructive');
  const button = href ? (
    <Button asChild variant="ghost" size="icon" className={className} aria-label={label}>
      <Link to={href}>{children}</Link>
    </Button>
  ) : (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className={className}
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
    >
      {children}
    </Button>
  );

  return (
    <Tooltip>
      <TooltipTrigger asChild>{button}</TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

export function BracketHistory({
  brackets,
  abandoningId,
  deletingId,
  onAbandon,
  onDelete,
}: BracketHistoryProps) {
  const { t } = useTranslation('bracket');

  return (
    <section className="space-y-2">
      <SectionHeader icon={Trophy} title={t('historyTitle')} />
      {brackets.length === 0 ? (
        <p className="rounded-xl border border-border/60 bg-card/40 px-3 py-2.5 text-sm text-muted-foreground">
          {t('historyEmpty')}
        </p>
      ) : (
        <ul className="flex gap-2 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible lg:pb-0">
          {brackets.map((bracket) => {
            const label = bracket.filters.label ?? t('catalogueLabel');
            const inProgress = bracket.status === 'IN_PROGRESS';
            const openLabel = inProgress ? t('resume') : t('view');
            return (
              <li
                key={bracket.id}
                className="w-72 shrink-0 rounded-xl border border-border/60 bg-card/40 px-3 py-2.5 lg:w-auto"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                    <span
                      className={cn(
                        'rounded-full px-2 py-0.5 text-[10px] font-semibold',
                        STATUS_CLASS[bracket.status],
                      )}
                    >
                      {t(
                        bracket.status === 'IN_PROGRESS'
                          ? 'statusInProgress'
                          : bracket.status === 'COMPLETED'
                            ? 'statusCompleted'
                            : 'statusAbandoned',
                      )}
                    </span>
                    <span className="rounded-full border border-border/70 px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">
                      {t('songCount', { count: bracket.frameSize })}
                    </span>
                    {bracket.testBracket ? <TestMatchMark /> : null}
                  </div>
                  <div className="flex shrink-0 items-center">
                    <IconAction label={openLabel} href={bracketPlayPath(bracket.id)}>
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    </IconAction>
                    {inProgress ? (
                      <IconAction
                        label={t('abandon')}
                        disabled={abandoningId === bracket.id}
                        onClick={() => onAbandon(bracket)}
                      >
                        <Ban className="h-3.5 w-3.5" aria-hidden="true" />
                      </IconAction>
                    ) : null}
                    <IconAction
                      label={t('delete')}
                      destructive
                      disabled={deletingId === bracket.id}
                      onClick={() => onDelete(bracket)}
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </IconAction>
                  </div>
                </div>
                <p className="mt-2 truncate text-sm font-semibold">{label}</p>
                {bracket.championTitle ? (
                  <p className="mt-1 flex min-w-0 items-center gap-1.5 text-xs text-foreground">
                    <Crown className="h-3.5 w-3.5 shrink-0 text-warning" aria-hidden="true" />
                    <span className="truncate">
                      <span className="text-muted-foreground">{t('champion')}</span>
                      <span className="mx-1 text-muted-foreground">·</span>
                      {bracket.championTitle}
                    </span>
                  </p>
                ) : null}
                {inProgress ? (
                  <div className="mt-2 h-1 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-accent"
                      style={{
                        width: `${bracket.realDuels === 0 ? 0 : Math.min(100, (bracket.completedDuels / bracket.realDuels) * 100)}%`,
                      }}
                    />
                  </div>
                ) : null}
                <p className="mt-1.5 text-[11px] text-muted-foreground">
                  {formatAppDate(new Date(bracket.createdAt), {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })}
                  {inProgress ? ` · ${bracket.completedDuels}/${bracket.realDuels}` : ''}
                </p>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
