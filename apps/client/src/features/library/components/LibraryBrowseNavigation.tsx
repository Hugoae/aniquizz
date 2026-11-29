import { Disc3, Film, Layers3 } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { LibraryBrowseView } from '@aniquizz/shared';
import { Button } from '@/components/ui/button';
import { LIBRARY_COPY, LIBRARY_VIEW_OPTIONS } from '@/features/library/copy/libraryCopy';

const VIEW_ICONS: Record<LibraryBrowseView, LucideIcon> = {
  franchise: Layers3,
  anime: Film,
  songs: Disc3,
};

interface LibraryBrowseNavigationProps {
  view: LibraryBrowseView;
  onViewChange: (view: LibraryBrowseView) => void;
}

export function LibraryBrowseNavigation({ view, onViewChange }: LibraryBrowseNavigationProps) {
  return (
    <nav
      aria-label={LIBRARY_COPY.navigationAria}
      className="-mx-1 overflow-x-auto px-1 pb-1 custom-scrollbar"
    >
      <div className="flex min-w-max gap-2">
        {LIBRARY_VIEW_OPTIONS.map((option) => {
          const Icon = VIEW_ICONS[option.value];
          const active = view === option.value;
          return (
            <Button
              key={option.value}
              type="button"
              variant={active ? 'secondary' : 'ghost'}
              aria-pressed={active}
              onClick={() => onViewChange(option.value)}
              className={`h-11 gap-2 rounded-xl px-4 text-sm font-semibold ${
                active
                  ? 'border border-primary/30 bg-primary/10 text-foreground'
                  : 'text-muted-foreground'
              }`}
            >
              <Icon className={`h-4 w-4 ${active ? 'text-primary' : ''}`} aria-hidden="true" />
              {option.label}
            </Button>
          );
        })}
      </div>
    </nav>
  );
}
