import type { LibrarySong } from '@aniquizz/shared';
import { VirtualScroll } from '@/components/ui/VirtualScroll';
import { LIBRARY_COPY } from '@/features/library/copy/libraryCopy';
import { LibrarySongRow } from '@/features/library/components/LibrarySongRow';

interface LibrarySongsGridProps {
  songs: LibrarySong[];
  onSelectSong: (song: LibrarySong, shouldPlay?: boolean) => void;
  /** New result sets begin at the first row. */
  resetKey?: unknown;
}

export function LibrarySongsGrid({ songs, onSelectSong, resetKey }: LibrarySongsGridProps) {
  return (
    <VirtualScroll
      items={songs}
      estimateSize={132}
      maxHeight="min(72dvh, 52rem)"
      threshold={12}
      resetKey={resetKey}
      listLabel={LIBRARY_COPY.viewSongs}
      getKey={(song) => song.id}
      renderItem={(song) => <LibrarySongCard song={song} onOpen={() => onSelectSong(song, true)} />}
    />
  );
}

function LibrarySongCard({ song, onOpen }: { song: LibrarySong; onOpen: () => void }) {
  return (
    <article className="glass-card mb-3 overflow-hidden transition-colors hover:border-primary/40">
      <LibrarySongRow
        song={song}
        onOpen={() => onOpen()}
        showCover
        className="min-h-28 p-3 sm:p-4"
      />
    </article>
  );
}
