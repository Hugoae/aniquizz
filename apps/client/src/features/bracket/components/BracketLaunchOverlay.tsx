import { Loader2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';

interface BracketLaunchOverlayProps {
  loadingCount: number;
  clipsReady: boolean;
  onCancel: () => void;
}

/** Same countdown shell as a match intro. The work runs behind it. */
export function BracketLaunchOverlay({
  loadingCount,
  clipsReady,
  onCancel,
}: BracketLaunchOverlayProps) {
  const { t } = useTranslation('bracket');
  const preparing = loadingCount === 0 && !clipsReady;

  return (
    <div
      className="fixed inset-0 z-[80] flex animate-fade-in flex-col items-center justify-center gap-6 bg-background"
      role="status"
      aria-live="polite"
      aria-label={t('launchStatus')}
    >
      <div className="relative">
        <Loader2 className="h-20 w-20 animate-spin text-primary" aria-hidden />
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-2xl font-bold tabular-nums text-primary">
            {loadingCount > 0 ? loadingCount : clipsReady ? t('launchGo') : ''}
          </span>
        </div>
      </div>
      <div className="space-y-2 text-center">
        <h1 className="animate-pulse gradient-text text-3xl font-bold">{t('launchTitle')}</h1>
        <p className="text-muted-foreground">
          {preparing ? t('launchPreparing') : t('launchHeadphones')}
        </p>
      </div>
      <Button type="button" variant="destructive" onClick={onCancel} className="mt-8">
        {t('launchCancel')}
      </Button>
    </div>
  );
}
