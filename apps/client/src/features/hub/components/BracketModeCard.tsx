import { Link } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { prefetchRoute, routeIntentHandlers } from '@/lib/routePrefetch';
import { BracketTreeIcon } from '@/features/bracket/components/BracketTreeIcon';
import { BRACKET_SETUP_PATH } from '@/features/bracket/lib/bracketPaths';
import { HUB_COPY } from '@/features/hub/copy/hubCopy';
import { modeCardShellClass } from './ModeCard';

/** Song bracket entry, the same size as Solo and Multiplayer. */
export function BracketModeCard() {
  const title = HUB_COPY.modes.bracket.title;
  const description = HUB_COPY.modes.bracket.description;

  return (
    <Link
      to={BRACKET_SETUP_PATH}
      {...routeIntentHandlers(() => prefetchRoute('bracket'))}
      aria-label={`${title}, ${HUB_COPY.modes.bracket.badge} — ${description}`}
      style={{ animationDelay: '0.2s' }}
      className={cn(
        modeCardShellClass,
        'overflow-visible',
        'group cursor-pointer transition-all hover-lift hover-glow',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
      )}
    >
      <span
        aria-hidden="true"
        className="animate-new-pill pointer-events-none absolute right-0 top-0 z-10 rounded-full bg-primary px-1.5 py-0.5 text-[10px] font-black uppercase leading-none tracking-wide text-primary-foreground"
      >
        {HUB_COPY.modes.bracket.badge}
      </span>
      <div className="mb-6 flex h-[4.5rem] shrink-0 items-center">
        <div
          className="inline-flex h-[4.5rem] w-[4.5rem] shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-success to-success/70"
          aria-hidden
        >
          <BracketTreeIcon className="h-8 w-8 text-success-foreground" />
        </div>
      </div>
      <h2 className="mb-3 min-h-[2.25rem] shrink-0 text-3xl font-bold leading-tight transition-colors group-hover:text-success">
        {title}
      </h2>
      <p className="min-h-[4.75rem] shrink-0 text-base leading-relaxed text-muted-foreground">
        {description}
      </p>
      <div className="mt-4 min-h-[1.5rem] shrink-0" />
    </Link>
  );
}
