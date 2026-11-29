import { Music2 } from 'lucide-react';
import type { LibraryMetaResponse } from '@aniquizz/shared';
import { LIBRARY_COPY } from '@/features/library/copy/libraryCopy';
import { formatAppNumber } from '@/lib/i18n/format';

interface LibraryHeroProps {
  meta: LibraryMetaResponse | null;
}

export function LibraryHero({ meta }: LibraryHeroProps) {
  return (
    <section className="relative overflow-hidden rounded-3xl border border-border/60 bg-card/35 p-5 sm:p-7 md:p-9">
      <div
        className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-primary/15 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-20 -left-10 h-48 w-48 rounded-full bg-aqua/10 blur-3xl"
        aria-hidden="true"
      />

      <div className="relative z-10 grid gap-7 xl:grid-cols-[minmax(0,1fr)_auto] xl:items-end">
        <div className="max-w-3xl space-y-4">
          <div className="inline-flex items-center gap-2 rounded-full border border-border/70 bg-secondary/50 px-3 py-1 text-xs font-semibold text-muted-foreground">
            <span className="eq h-3 text-aqua" aria-hidden="true">
              <i />
              <i />
              <i />
              <i />
            </span>
            {LIBRARY_COPY.heroEyebrow}
          </div>
          <h1 className="font-display text-4xl font-extrabold tracking-[-0.04em] md:text-5xl gradient-text">
            {LIBRARY_COPY.heroTitle}
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground md:text-base text-pretty">
            {LIBRARY_COPY.heroSubtitle}
          </p>
        </div>

        {meta && (
          <div className="grid grid-cols-3 gap-2 sm:gap-3 xl:shrink-0">
            <StatPill
              value={meta.totalSongs}
              label={LIBRARY_COPY.statSongs}
              accent="text-primary"
            />
            <StatPill value={meta.totalAnimes} label={LIBRARY_COPY.statAnimes} accent="text-aqua" />
            <StatPill
              value={meta.totalFranchises}
              label={LIBRARY_COPY.statFranchises}
              accent="text-accent"
            />
            {meta.likedCount != null && (
              <div className="col-span-3">
                <p className="text-center text-xs font-semibold text-muted-foreground">
                  {LIBRARY_COPY.statLiked(meta.likedCount)}
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      <Music2
        className="pointer-events-none absolute bottom-4 right-4 hidden h-24 w-24 text-primary/5 md:block md:h-32 md:w-32"
        aria-hidden="true"
      />
    </section>
  );
}

function StatPill({ value, label, accent }: { value: number; label: string; accent: string }) {
  return (
    <div className="glass-card min-w-0 px-2 py-2 text-center sm:min-w-[6rem] sm:px-4 sm:py-2.5 sm:text-left">
      <div className={`text-lg font-black tabular-nums sm:text-xl ${accent}`}>
        {formatAppNumber(value)}
      </div>
      <div className="whitespace-normal text-pretty text-[10px] font-semibold uppercase leading-tight tracking-normal text-muted-foreground sm:truncate sm:text-[10px] sm:tracking-wide">
        {label}
      </div>
    </div>
  );
}
