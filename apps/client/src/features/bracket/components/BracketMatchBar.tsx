import { useEffect, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { LogOut, Settings } from 'lucide-react';
import { SeoHead } from '@/components/seo/SeoHead';
import { PAGE_TITLES } from '@/lib/site';
import { Button } from '@/components/ui/button';
import { FullscreenButton } from '@/components/layout/FullscreenButton';
import { ProfileButton } from '@/components/layout/ProfileButton';
import { TestMatchMark } from '@/features/hub/components/config/TestMatchOption';
import { useAuth } from '@/features/auth/context/AuthContext';
import { openSettings, suppressFloatingSettings } from '@/features/settings/lib/openSettings';
import { useSettingsCopy } from '@/features/settings/copy/settingsCopy';
import { cn } from '@/lib/utils';

interface BracketMatchBarProps {
  /** Fill ratio for each stage of the bracket, from the first round to the final. */
  segments: number[];
  /** Duel count of each stage. The segment width follows this. */
  weights: number[];
  matchLabel: string;
  progressLabel: string;
  testBracket: boolean;
  showFinishTest?: boolean;
  finishingTest?: boolean;
  onFinishTest?: () => void;
  onLeave: () => void;
}

/** Same chrome as a match: leave, wordmark, round, profile. The site header stays off. */
export function BracketMatchBar({
  segments,
  weights,
  matchLabel,
  progressLabel,
  testBracket,
  showFinishTest = false,
  finishingTest = false,
  onFinishTest,
  onLeave,
}: BracketMatchBarProps) {
  const { t } = useTranslation('bracket');
  const navigate = useNavigate();
  const { profile } = useAuth();
  const settingsCopy = useSettingsCopy();
  const total = weights.reduce((sum, weight) => sum + Math.max(0, weight), 0);
  const filled = segments.reduce(
    (sum, ratio, index) => sum + Math.min(1, Math.max(0, ratio)) * (weights[index] ?? 0),
    0,
  );

  useEffect(() => suppressFloatingSettings(), []);

  return (
    <header className="relative z-50 flex h-16 shrink-0 items-center justify-between border-b border-border bg-card/95 px-4">
      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onLeave}
          className="gap-2 text-muted-foreground hover:text-destructive"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          <span className="hidden md:inline">{t('leaveMatch')}</span>
        </Button>
        {showFinishTest ? (
          <Button
            type="button"
            variant="destructive"
            size="sm"
            disabled={finishingTest}
            onClick={onFinishTest}
          >
            {t('finishTest')}
          </Button>
        ) : null}
      </div>

      <div className="pointer-events-none absolute left-1/2 flex h-full -translate-x-1/2 flex-col items-center justify-center pt-1">
        <div className="mb-1.5 flex items-center gap-2">
          <span className="eq h-3.5 text-primary" aria-hidden="true">
            <i />
            <i />
            <i />
            <i />
          </span>
          <span className="font-display text-xl font-extrabold leading-none tracking-tight gradient-text">
            AniQuizz
          </span>
          {testBracket ? <TestMatchMark /> : null}
        </div>
        <div className="flex w-[22rem] items-center justify-center gap-2 sm:w-[34rem]">
          <div
            className="flex min-w-0 flex-1 gap-1"
            role="progressbar"
            aria-valuenow={Math.round(filled)}
            aria-valuemin={0}
            aria-valuemax={Math.max(total, 1)}
            aria-label={progressLabel}
          >
            {segments.map((ratio, index) => (
              <div
                key={index}
                className="h-1.5 min-w-3 overflow-hidden rounded-full bg-secondary"
                style={{
                  flexGrow: 1 + Math.log2(Math.max(weights[index] ?? 1, 1)),
                  flexBasis: 0,
                }}
              >
                <div
                  className="h-full bg-gradient-primary"
                  style={{ width: `${Math.min(100, Math.max(0, ratio * 100))}%` }}
                />
              </div>
            ))}
          </div>
          {matchLabel ? (
            <span className="shrink-0 font-mono text-[11px] font-bold tabular-nums text-primary">
              {matchLabel}
            </span>
          ) : null}
        </div>
      </div>

      <div className="flex items-center gap-1">
        <FullscreenButton />
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={() => openSettings('general')}
          aria-label={settingsCopy.openAria}
          className="text-muted-foreground hover:text-foreground"
        >
          <Settings className="h-4 w-4" aria-hidden="true" />
        </Button>
        <ProfileButton
          username={profile?.username}
          avatar={profile?.avatar}
          xp={profile?.xp}
          loading={!profile}
          onClick={() => navigate('/profile')}
        />
      </div>
    </header>
  );
}

interface BracketMatchShellProps extends BracketMatchBarProps {
  description: string;
  path: string;
  children: ReactNode;
  className?: string;
}

export function BracketMatchShell({
  description,
  path,
  children,
  className,
  ...bar
}: BracketMatchShellProps) {
  return (
    <div
      className={cn(
        'flex h-[100dvh] flex-col overflow-hidden bg-background text-foreground',
        className,
      )}
    >
      <SeoHead title={PAGE_TITLES.bracket} description={description} path={path} noindex />
      <BracketMatchBar {...bar} />
      <main id="main-content" className="flex min-h-0 flex-1 flex-col items-center p-3 sm:p-4">
        <div className="flex h-full min-h-0 w-full max-w-[1800px] flex-col">{children}</div>
      </main>
    </div>
  );
}
