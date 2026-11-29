import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';

type StampTone = 'undo' | 'random';

/** Clip treatment matching the stage title. A filter on this element would flatten the gradient. */
function titleInk(token: '--destructive' | '--success') {
  return {
    backgroundImage: `linear-gradient(105deg, hsl(var(${token})) 0%, color-mix(in hsl, hsl(var(${token})) 58%, white) 48%, hsl(var(${token})) 100%)`,
    WebkitBackgroundClip: 'text',
    backgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
  } as const;
}

/** Full-screen blur and a one-word stamp. Undo is red, random is green. */
export function BracketCueStamp({ tone }: { tone: StampTone }) {
  const { t } = useTranslation('bracket');
  const undo = tone === 'undo';
  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-background/55 backdrop-blur-xl"
      role="status"
    >
      <div className="bracket-undo-in relative flex max-w-3xl flex-col items-center gap-4 px-6 text-center">
        <div
          className={cn(
            'pointer-events-none absolute left-1/2 top-8 h-28 w-80 -translate-x-1/2 rounded-full blur-3xl',
            undo ? 'bg-destructive/30' : 'bg-success/30',
          )}
          aria-hidden="true"
        />
        <p
          className={cn(
            'relative font-display font-black uppercase',
            undo
              ? 'text-6xl tracking-[0.2em] sm:text-8xl'
              : 'text-5xl tracking-[0.14em] sm:text-7xl',
          )}
          style={titleInk(undo ? '--destructive' : '--success')}
        >
          {t(undo ? 'undoneTitle' : 'random')}
        </p>
        <span
          className={cn('relative h-0.5 w-24 rounded-full', undo ? 'bg-destructive' : 'bg-success')}
          aria-hidden="true"
        />
        <p
          className={cn(
            'relative text-sm font-semibold tracking-wide sm:text-base',
            undo ? 'text-destructive' : 'text-success',
          )}
        >
          {t(undo ? 'undoneHint' : 'randomHint')}
        </p>
      </div>
    </div>
  );
}
