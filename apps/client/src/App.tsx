import { lazy, Suspense, useEffect, useLayoutEffect, useRef, type ReactNode } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigate, useParams } from 'react-router-dom';
import { Toaster, toast } from 'sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { SkipLink } from '@/components/a11y/SkipLink';
import { DelayedRouteFallback } from '@/components/layout/RouteSkeletonFallback';
import { warmLikelyRoutes } from '@/lib/routePrefetch';
import { dismissAppShellWhenReady } from '@/lib/appShell';
import { markLandingPaintDone } from '@/lib/initialPaint';

import { AuthProvider, useAuth } from '@/features/auth/context/AuthContext';
import { AuthModalProvider, useAuthModal } from '@/features/auth/context/AuthModalContext';
import { ProtectedRoute } from '@/features/auth/components/ProtectedRoute';
import { consumeAuthReturnTo } from '@/features/auth/lib/authReturnTo';
import { bracketPlayPath, BRACKET_SETUP_PATH } from '@/features/bracket/lib/bracketPaths';
import { notifyModerationBan } from '@/lib/suspension';
import { CookieConsentProvider } from '@/features/legal/CookieConsentContext';
import { CookieConsentBanner } from '@/features/legal/CookieConsentBanner';
import { VercelAnalytics } from '@/features/legal/VercelAnalytics';
import { SongLikesProvider } from '@/features/likes/context/SongLikesContext';
import { LocaleProvider } from '@/features/i18n/LocaleContext';
import { PlayerPrefsProvider } from '@/features/settings/context/PlayerPrefsContext';
import { ListsProvider } from '@/features/settings/integrations/ListsContext';
import { FloatingSettingsButton } from '@/features/settings/components/FloatingSettingsButton';
import { NotificationFeedbackProvider } from '@/features/notifications/NotificationFeedbackProvider';

import Home from '@/pages/Home';
const GameHub = lazy(() => import('@/pages/GameHub'));
const Game = lazy(() => import('@/pages/Game'));
const Profile = lazy(() => import('@/pages/Profile'));
const News = lazy(() => import('@/pages/News'));
const Leaderboard = lazy(() => import('@/pages/Leaderboard'));
const Library = lazy(() => import('@/pages/Library'));
const BracketSetup = lazy(() => import('@/features/bracket/pages/BracketSetupPage'));
const BracketPlay = lazy(() => import('@/features/bracket/pages/BracketPlayPage'));
const Suggestions = lazy(() => import('@/features/suggestions/pages/Suggestions'));
const Admin = lazy(() => import('@/pages/Admin'));
const DailyPage = lazy(() => import('@/features/daily/pages/DailyPage'));
const ResetPassword = lazy(() => import('@/pages/ResetPassword'));
const NotFound = lazy(() => import('@/pages/NotFound'));
const PrivacyPolicyPage = lazy(() => import('@/pages/legal/PrivacyPolicyPage'));
const TermsOfServicePage = lazy(() => import('@/pages/legal/TermsOfServicePage'));
const LegalNoticePage = lazy(() => import('@/pages/legal/LegalNoticePage'));

function LegacyBracketRedirect() {
  const { id } = useParams();
  return <Navigate to={id ? bracketPlayPath(id) : BRACKET_SETUP_PATH} replace />;
}

const AuthModal = lazy(() =>
  import('@/features/auth/components/AuthModal').then((m) => ({ default: m.AuthModal })),
);

const FriendsProvider = lazy(() =>
  import('@/features/friends/FriendsContext').then((m) => ({ default: m.FriendsProvider })),
);

/** Friends socket state is only needed for signed-in users — defer the chunk until then. */
function SessionFriendsProvider({ children }: { children: ReactNode }) {
  const { session, authReady } = useAuth();
  if (!authReady || !session) return <>{children}</>;
  return (
    <Suspense fallback={null}>
      <FriendsProvider>{children}</FriendsProvider>
    </Suspense>
  );
}

/** No skeleton on `/` — Home is eager, and the pulsing mark covers first paint. */
function AppSuspenseFallback() {
  const { pathname } = useLocation();
  if (pathname === '/') return null;
  return <DelayedRouteFallback />;
}

const AppContent = () => {
  const { showAuthModal, setShowAuthModal } = useAuthModal();
  const { session, authReady } = useAuth();
  const navigate = useNavigate();

  const consumedReturnTo = useRef(false);

  useEffect(() => {
    if (!session) {
      consumedReturnTo.current = false;
      return;
    }
    if (!authReady || consumedReturnTo.current) return;
    consumedReturnTo.current = true;
    const next = consumeAuthReturnTo();
    if (next) navigate(next, { replace: true });
  }, [authReady, session, navigate]);

  // Keep the pulsing mark up until Tailwind is verified on the mounted Home.
  useLayoutEffect(() => {
    markLandingPaintDone();
  }, []);

  useEffect(() => {
    void dismissAppShellWhenReady();
  }, []);

  // Warm the most likely next route chunks once idle so navigation never flashes
  // a Suspense skeleton. Signed-in users also get the profile chunk.
  useEffect(() => {
    if (!authReady) return;
    warmLikelyRoutes(Boolean(session));
  }, [authReady, session]);

  // Server-driven exits must bounce the user back home:
  //  - force_logout (admin disconnect): clear the Supabase session.
  //  - io server disconnect (admin ban): the handshake keeps them out.
  useEffect(() => {
    let disposed = false;
    let cleanupSocket: (() => void) | undefined;

    void import('@/lib/socket').then(({ socket }) => {
      if (disposed) return;

      let lastServerMessage: string | null = null;
      let sessionReplacedAt = 0;
      const SESSION_REPLACED_GRACE_MS = 3_000;

      const onError = (p: { message?: string }) => {
        lastServerMessage = p?.message ?? null;
      };

      const onForceLogout = (p?: { reason?: string }) => {
        toast.error(p?.reason || 'Vous avez été déconnecté par la modération.');
        void import('@/lib/supabase').then(({ supabase }) => supabase.auth.signOut());
        navigate('/', { replace: true });
      };

      const onSessionReplaced = () => {
        sessionReplacedAt = Date.now();
      };

      const onDisconnect = (reason: string) => {
        if (reason !== 'io server disconnect') return;
        // Benign single-session policy: another tab/socket replaced this connection.
        if (Date.now() - sessionReplacedAt < SESSION_REPLACED_GRACE_MS) return;

        const message = lastServerMessage;
        lastServerMessage = null;

        if (notifyModerationBan(message)) {
          navigate('/', { replace: true });
          return;
        }

        // Unknown server drop — let Socket.io reconnect; only surface explicit server copy.
        if (message) {
          toast.error(message);
        }
      };

      socket.on('error', onError);
      socket.on('force_logout', onForceLogout);
      socket.on('session_replaced', onSessionReplaced);
      socket.on('disconnect', onDisconnect);

      cleanupSocket = () => {
        socket.off('error', onError);
        socket.off('force_logout', onForceLogout);
        socket.off('session_replaced', onSessionReplaced);
        socket.off('disconnect', onDisconnect);
      };
    });

    return () => {
      disposed = true;
      cleanupSocket?.();
    };
  }, [navigate]);

  return (
    <div className="min-h-screen bg-background text-foreground font-sans antialiased">
      <SkipLink />
      <Suspense fallback={<AppSuspenseFallback />}>
        <Routes>
          <Route path="/" element={<Home />} />

          <Route path="/legal/confidentialite" element={<PrivacyPolicyPage />} />
          <Route path="/legal/cgu" element={<TermsOfServicePage />} />
          <Route path="/legal/mentions" element={<LegalNoticePage />} />

          <Route
            path="/play/*"
            element={
              <ProtectedRoute>
                <GameHub />
              </ProtectedRoute>
            }
          />

          <Route
            path="/game"
            element={
              <ProtectedRoute>
                <Game />
              </ProtectedRoute>
            }
          />

          <Route path="/daily" element={<DailyPage />} />
          <Route path="/news" element={<News />} />
          <Route path="/leaderboard" element={<Leaderboard />} />
          <Route path="/library" element={<Library />} />
          <Route path="/library/bracket" element={<Navigate to={BRACKET_SETUP_PATH} replace />} />
          <Route path="/library/bracket/:id" element={<LegacyBracketRedirect />} />
          <Route
            path="/play/bracket"
            element={
              <ProtectedRoute>
                <BracketSetup />
              </ProtectedRoute>
            }
          />
          <Route
            path="/play/bracket/:id"
            element={
              <ProtectedRoute>
                <BracketPlay />
              </ProtectedRoute>
            }
          />
          <Route path="/suggestions" element={<Suggestions />} />
          <Route path="/reset-password" element={<ResetPassword />} />

          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <Profile />
              </ProtectedRoute>
            }
          />
          <Route
            path="/profile/:userId"
            element={
              <ProtectedRoute>
                <Profile />
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin"
            element={
              <ProtectedRoute>
                <Admin />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>

      {showAuthModal && (
        <Suspense fallback={null}>
          <AuthModal open={showAuthModal} onOpenChange={setShowAuthModal} />
        </Suspense>
      )}

      <FloatingSettingsButton />

      <CookieConsentBanner />
      <VercelAnalytics />
      <Toaster
        position="bottom-right"
        richColors
        closeButton
        offset={{ bottom: 96, right: 24 }}
        mobileOffset={{ bottom: 96, right: 16 }}
      />
    </div>
  );
};

function App() {
  return (
    <TooltipProvider>
      <CookieConsentProvider>
        <AuthModalProvider>
          <AuthProvider>
            <LocaleProvider>
              <ListsProvider>
                <SongLikesProvider>
                  <PlayerPrefsProvider>
                    <NotificationFeedbackProvider>
                      <SessionFriendsProvider>
                        <AppContent />
                      </SessionFriendsProvider>
                    </NotificationFeedbackProvider>
                  </PlayerPrefsProvider>
                </SongLikesProvider>
              </ListsProvider>
            </LocaleProvider>
          </AuthProvider>
        </AuthModalProvider>
      </CookieConsentProvider>
    </TooltipProvider>
  );
}

export default App;
