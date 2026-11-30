import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import {
  BRACKET_MAX_FRANCHISES,
  isAdmin,
  type BracketFilters,
  type BracketFrameSize,
  type BracketOffer,
  type BracketPreview,
  type BracketSummary,
  type LibraryDifficulty,
  type LibrarySongType,
} from '@aniquizz/shared';
import { Header } from '@/components/layout/Header';
import { SeoHead } from '@/components/seo/SeoHead';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { libraryApi } from '@/lib/libraryApi';
import { socket } from '@/lib/socket';
import { PAGE_TITLES } from '@/lib/site';
import { useAuth } from '@/features/auth/context/AuthContext';
import { BracketApiError, bracketApi } from '@/features/bracket/api/bracketApi';
import { BRACKET_SETUP_PATH } from '@/features/bracket/lib/bracketPaths';
import { BracketHistory } from '@/features/bracket/components/BracketHistory';
import { BracketLaunchOverlay } from '@/features/bracket/components/BracketLaunchOverlay';
import { BracketSetupForm } from '@/features/bracket/components/BracketSetupForm';
import { useBracketLaunch } from '@/features/bracket/hooks/useBracketLaunch';
import {
  clearStoredBracketSetup,
  fetchServerBoot,
  readNavBracketSetup,
  readStoredBracketSetupRaw,
  resolveSessionDraft,
  type BracketSetupDraft,
  type FranchisePick,
} from '@/features/bracket/lib/bracketSetupDraft';

export default function BracketSetupPage() {
  const { t } = useTranslation('bracket');
  const { profile } = useAuth();
  const admin = isAdmin(profile?.role);
  const location = useLocation();
  const [navDraft] = useState(() => readNavBracketSetup(location.state));
  const [hydrated, setHydrated] = useState(navDraft != null);
  const [scope, setScope] = useState<'catalogue' | 'franchise'>(navDraft?.scope ?? 'catalogue');
  const [picks, setPicks] = useState<FranchisePick[]>(navDraft?.picks ?? []);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Array<{ id: number; name: string }>>([]);
  const [songTypes, setSongTypes] = useState<LibrarySongType[]>(navDraft?.songTypes ?? ['OP']);
  const [difficulties, setDifficulties] = useState<LibraryDifficulty[]>(
    navDraft?.difficulties ?? ['EASY', 'MEDIUM', 'HARD'],
  );
  const [watched, setWatched] = useState(navDraft?.watched ?? false);
  const [variety, setVariety] = useState(navDraft?.variety ?? true);
  const [requested, setRequested] = useState<BracketFrameSize>(navDraft?.requested ?? 16);
  const [preview, setPreview] = useState<BracketPreview | null>(null);
  const [counting, setCounting] = useState(false);
  const [testRun, setTestRun] = useState(navDraft?.testRun ?? false);
  const [brackets, setBrackets] = useState<BracketSummary[]>([]);
  const [pendingAbandon, setPendingAbandon] = useState<BracketSummary | null>(null);
  const [abandoningId, setAbandoningId] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<BracketSummary | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const filters = useMemo<BracketFilters | null>(() => {
    if (scope === 'franchise' && picks.length === 0) return null;
    return {
      scope,
      ...(scope === 'franchise' ? { franchiseIds: picks.map((pick) => pick.id) } : {}),
      songTypes,
      difficulties,
      watched,
    };
  }, [difficulties, picks, scope, songTypes, watched]);

  useEffect(() => {
    let cancelled = false;
    let ticket = 0;
    let boundBoot: string | null = null;

    const applyDraft = (draft: BracketSetupDraft): void => {
      setScope(draft.scope);
      setPicks(draft.picks);
      setSongTypes(draft.songTypes);
      setDifficulties(draft.difficulties);
      setWatched(draft.watched);
      setVariety(draft.variety);
      setRequested(draft.requested);
      setTestRun(draft.testRun);
    };

    const resetDraft = (): void => {
      setScope('catalogue');
      setPicks([]);
      setQuery('');
      setSongTypes(['OP']);
      setDifficulties(['EASY', 'MEDIUM', 'HARD']);
      setWatched(false);
      setVariety(true);
      setRequested(16);
      setTestRun(false);
      setPreview(null);
    };

    const sync = (): void => {
      const mine = ++ticket;
      void fetchServerBoot().then((bootId) => {
        if (cancelled || mine !== ticket) return;
        if (!bootId) {
          setHydrated(true);
          return;
        }
        if (boundBoot && boundBoot !== bootId) {
          clearStoredBracketSetup();
          resetDraft();
          boundBoot = bootId;
          return;
        }
        if (!boundBoot && !navDraft) {
          const resolved = resolveSessionDraft(readStoredBracketSetupRaw(), bootId);
          if (resolved.clear) clearStoredBracketSetup();
          if (resolved.draft) applyDraft(resolved.draft);
          else if (resolved.clear) resetDraft();
        }
        boundBoot = bootId;
        setHydrated(true);
      });
    };

    sync();
    socket.on('connect', sync);
    return () => {
      cancelled = true;
      socket.off('connect', sync);
    };
  }, [navDraft]);

  useEffect(() => {
    let cancelled = false;
    void bracketApi
      .list()
      .then((body) => {
        if (!cancelled) setBrackets(body.brackets);
      })
      .catch(() => {
        if (!cancelled) setBrackets([]);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (scope === 'catalogue' || query.trim().length < 2) {
      setResults([]);
      return;
    }
    let cancelled = false;
    const handle = window.setTimeout(() => {
      void libraryApi
        .franchises(query.trim())
        .then((body) => {
          if (!cancelled) {
            const chosen = new Set(picks.map((pick) => pick.id));
            setResults(body.franchises.filter((franchise) => !chosen.has(franchise.id)));
          }
        })
        .catch(() => {
          if (!cancelled) setResults([]);
        });
    }, 250);
    return () => {
      cancelled = true;
      window.clearTimeout(handle);
    };
  }, [picks, query, scope]);

  useEffect(() => {
    if (!hydrated || !filters) {
      if (!filters) {
        setPreview(null);
        setCounting(false);
      }
      return;
    }
    let cancelled = false;
    setCounting(true);
    const handle = window.setTimeout(() => {
      void bracketApi
        .preview(filters, requested)
        .then((next) => {
          if (!cancelled) setPreview(next);
        })
        .catch((error: unknown) => {
          if (!cancelled) {
            setPreview(null);
            toast.error(error instanceof Error ? error.message : t('loadError'));
          }
        })
        .finally(() => {
          if (!cancelled) setCounting(false);
        });
    }, 250);
    return () => {
      cancelled = true;
      window.clearTimeout(handle);
    };
  }, [filters, hydrated, requested, t]);

  const launch = useBracketLaunch();

  const create = (offer: BracketOffer): void => {
    if (!filters || launch.loading) return;
    launch.start({ filters, requested, offer, variety, test: admin && testRun });
  };

  const confirmAbandon = (): void => {
    if (!pendingAbandon || abandoningId) return;
    const target = pendingAbandon;
    setAbandoningId(target.id);
    void bracketApi
      .abandon(target.id, target.revision)
      .then((state) => {
        setBrackets((current) =>
          current.map((item) =>
            item.id === state.id
              ? {
                  ...item,
                  status: state.status,
                  revision: state.revision,
                  countsTowardAggregates: state.countsTowardAggregates,
                  completedDuels: state.completedDuels,
                  realDuels: state.realDuels,
                }
              : item,
          ),
        );
        setPendingAbandon(null);
      })
      .catch((error: unknown) => {
        if (error instanceof BracketApiError && error.status === 409) {
          toast.error(t('conflict'));
          void bracketApi
            .list()
            .then((body) => setBrackets(body.brackets))
            .catch(() => undefined);
        } else {
          toast.error(error instanceof Error ? error.message : t('loadError'));
        }
      })
      .finally(() => setAbandoningId(null));
  };

  const confirmDelete = (): void => {
    if (!pendingDelete || deletingId) return;
    const target = pendingDelete;
    setDeletingId(target.id);
    void bracketApi
      .remove(target.id)
      .then(() => {
        setBrackets((current) => current.filter((item) => item.id !== target.id));
        setPendingDelete(null);
        void bracketApi
          .list()
          .then((body) => setBrackets(body.brackets))
          .catch(() => undefined);
      })
      .catch((error: unknown) => {
        toast.error(error instanceof Error ? error.message : t('loadError'));
      })
      .finally(() => setDeletingId(null));
  };

  const changeScope = (next: 'catalogue' | 'franchise'): void => {
    setScope(next);
    setPicks([]);
    setQuery('');
    setResults([]);
  };

  const addPick = (item: FranchisePick): void => {
    if (picks.some((pick) => pick.id === item.id)) return;
    if (picks.length >= BRACKET_MAX_FRANCHISES) {
      toast.error(t('franchiseLimit'));
      return;
    }
    setPicks((current) => [...current, item]);
    setQuery('');
    setResults([]);
  };

  return (
    <>
      <SeoHead
        title={PAGE_TITLES.bracket}
        description={t('subtitle')}
        path={BRACKET_SETUP_PATH}
        noindex
      />
      {/* A 1080p window stays fitted. A shorter one scrolls so the launch action stays reachable. */}
      <div className="relative min-h-[100dvh] bg-background [@media(min-height:920px)]:flex [@media(min-height:920px)]:h-[100dvh] [@media(min-height:920px)]:flex-col [@media(min-height:920px)]:overflow-hidden">
        <div
          className="pointer-events-none absolute inset-0 opacity-40"
          aria-hidden="true"
          style={{
            background:
              'radial-gradient(ellipse 80% 50% at 50% -10%, hsl(var(--primary) / 0.22), transparent 60%), radial-gradient(ellipse 60% 40% at 100% 100%, hsl(var(--aqua) / 0.12), transparent 55%)',
          }}
        />
        <Header />
        <main
          id="main-content"
          className="relative [@media(min-height:920px)]:flex [@media(min-height:920px)]:min-h-0 [@media(min-height:920px)]:flex-1 [@media(min-height:920px)]:flex-col"
        >
          <div className="container px-4 pb-4 pt-20 md:px-6 md:pb-5 [@media(min-height:920px)]:flex [@media(min-height:920px)]:min-h-0 [@media(min-height:920px)]:flex-1 [@media(min-height:920px)]:flex-col">
            <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 [@media(min-height:920px)]:min-h-0 [@media(min-height:920px)]:flex-1">
              <header className="shrink-0 space-y-2">
                <Button
                  asChild
                  variant="ghost"
                  className="gap-2 pl-0 text-muted-foreground hover:text-foreground"
                >
                  <Link to="/play">
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                    {t('backModes')}
                  </Link>
                </Button>
                <div className="space-y-1">
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted-foreground">
                    {t('eyebrow')}
                  </p>
                  <h1 className="text-3xl font-bold tracking-tight md:text-4xl">
                    {t('titleLead')} <span className="gradient-text">{t('titleAccent')}</span>
                  </h1>
                  <p className="text-sm leading-snug text-muted-foreground">{t('subtitle')}</p>
                </div>
              </header>

              <div className="flex flex-col gap-6 lg:flex-row lg:gap-8 [@media(min-height:920px)]:min-h-0 [@media(min-height:920px)]:flex-1">
                <aside className="flex shrink-0 flex-col gap-4 lg:w-80">
                  <BracketHistory
                    brackets={brackets}
                    abandoningId={abandoningId}
                    deletingId={deletingId}
                    onAbandon={setPendingAbandon}
                    onDelete={setPendingDelete}
                  />
                </aside>
                {hydrated ? (
                  <BracketSetupForm
                    scope={scope}
                    onScope={changeScope}
                    picks={picks}
                    onRemovePick={(id) =>
                      setPicks((current) => current.filter((pick) => pick.id !== id))
                    }
                    onClearPicks={() => setPicks([])}
                    query={query}
                    onQuery={setQuery}
                    results={results}
                    onPick={addPick}
                    songTypes={songTypes}
                    onToggleType={(type) =>
                      setSongTypes((current) => {
                        if (current.includes(type)) {
                          return current.length === 1
                            ? current
                            : current.filter((item) => item !== type);
                        }
                        return [...current, type];
                      })
                    }
                    difficulties={difficulties}
                    onToggleDifficulty={(difficulty) =>
                      setDifficulties((current) => {
                        if (current.includes(difficulty)) {
                          return current.length === 1
                            ? current
                            : current.filter((item) => item !== difficulty);
                        }
                        return [...current, difficulty];
                      })
                    }
                    watched={watched}
                    onWatched={setWatched}
                    variety={variety}
                    onVariety={setVariety}
                    requested={requested}
                    onRequested={setRequested}
                    preview={preview}
                    counting={counting}
                    creating={launch.loading}
                    filtersReady={filters != null}
                    showTest={admin}
                    testActive={testRun}
                    onToggleTest={() => setTestRun((current) => !current)}
                    onCreate={create}
                  />
                ) : (
                  <div className="min-h-40 flex-1" />
                )}
              </div>
            </div>
          </div>
        </main>
      </div>

      <Dialog
        open={pendingAbandon != null}
        onOpenChange={(open) => {
          if (!open && !abandoningId) setPendingAbandon(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('abandonTitle')}</DialogTitle>
            <DialogDescription>{t('abandonBody')}</DialogDescription>
          </DialogHeader>
          <div className="flex flex-wrap justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              disabled={abandoningId != null}
              onClick={() => setPendingAbandon(null)}
            >
              {t('cancel')}
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={abandoningId != null}
              onClick={confirmAbandon}
            >
              {t('abandonConfirm')}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog
        open={pendingDelete != null}
        onOpenChange={(open) => {
          if (!open && !deletingId) setPendingDelete(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('deleteTitle')}</DialogTitle>
            <DialogDescription>{t('deleteBody')}</DialogDescription>
          </DialogHeader>
          <div className="flex flex-wrap justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              disabled={deletingId != null}
              onClick={() => setPendingDelete(null)}
            >
              {t('cancel')}
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={deletingId != null}
              onClick={confirmDelete}
            >
              {t('deleteConfirm')}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
      {launch.loading ? (
        <BracketLaunchOverlay
          loadingCount={launch.count}
          clipsReady={launch.clipsReady}
          onCancel={launch.cancel}
        />
      ) : null}
    </>
  );
}
