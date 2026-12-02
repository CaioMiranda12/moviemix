import { MediaDetailsModal } from "./components/MediaDetailsModal";
import type { Location } from "react-router-dom";
import { PublicPlaylistPage } from "./components/PublicPlaylistPage";
import { PlaylistDetailsPage } from "./components/PlaylistDetailsPage";
import { PlaylistsPage } from "./components/PlaylistsPage";
import { useEffect, useLayoutEffect, useState } from "react";
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useNavigate,
  useLocation,
} from "react-router-dom";
import { AppHeader } from "./components/AppHeader";
import { MobileNavigation } from "./components/MobileNavigation";
import { DesktopSidebar } from "./components/DesktopSidebar";
import { LoginForm } from "./components/LoginForm";
import { CatalogPage } from "./components/CatalogPage";
import { StatisticsPage } from "./components/StatisticsPage";
import { ProfilePage } from "./components/ProfilePage";
import { RatingsPage } from "./components/RatingsPage";
import { WatchStatusPage } from "./components/WatchStatusPage";
import { FavoritesPage } from "./components/FavoritesPage";
import { TitleDetailsPage } from "./components/TitleDetailsPage";
import { RegisterForm } from "./components/RegisterForm";
import { authApi, type AuthUser } from "./lib/auth-api";

function AppRoutes() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");
  const navigate = useNavigate();
  const location = useLocation();
  const backgroundLocation = (
    location.state as { backgroundLocation?: Location } | null
  )?.backgroundLocation;

  // The visible route stays the same while a title modal is open.
  const pageKey = (backgroundLocation || location).key;
  useEffect(() => {
    if (!("scrollRestoration" in window.history)) return;
    const previous = window.history.scrollRestoration;
    window.history.scrollRestoration = "manual";
    return () => {
      window.history.scrollRestoration = previous;
    };
  }, []);
  useLayoutEffect(() => {
    if (!checkingSession)
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [pageKey, checkingSession]);

  useEffect(() => {
    let active = true;

    authApi
      .me()
      .then(({ user }) => {
        if (active) setUser(user);
      })
      .catch(() => {
        if (active) setUser(null);
      })
      .finally(() => {
        if (active) setCheckingSession(false);
      });

    return () => {
      active = false;
    };
  }, []);

  function handleLogin(authenticatedUser: AuthUser) {
    setUser(authenticatedUser);
    setLogoutError("");
    const returnTo = (location.state as { from?: unknown } | null)?.from;
    navigate(
      typeof returnTo === "string" && returnTo.startsWith("/shared/lists/")
        ? returnTo
        : "/",
      { replace: true },
    );
  }

  async function handleLogout() {
    if (loggingOut) return;

    setLoggingOut(true);
    setLogoutError("");

    try {
      await authApi.logout();
      setUser(null);
      navigate("/login", { replace: true });
    } catch {
      setLogoutError("Não foi possível sair. Tente novamente.");
    } finally {
      setLoggingOut(false);
    }
  }

  if (checkingSession) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <p className="text-zinc-400">Verificando sessão...</p>
      </main>
    );
  }

  return (
    <div className={user ? "app-shell" : undefined}>
      {user && (
        <DesktopSidebar
          pathname={(backgroundLocation || location).pathname}
          search={(backgroundLocation || location).search}
        />
      )}
      <div className="min-w-0">
        {user && (
          <AppHeader
            email={user.email}
            pathname={(backgroundLocation || location).pathname}
            search={(backgroundLocation || location).search}
            onLogout={handleLogout}
            loggingOut={loggingOut}
            logoutError={logoutError}
          />
        )}
        {user && <MobileNavigation />}
        <Routes location={backgroundLocation || location}>
          <Route
            path="/login"
            element={
              user ? (
                <Navigate to="/" replace />
              ) : (
                <LoginForm onLogin={handleLogin} />
              )
            }
          />

          <Route
            path="/register"
            element={user ? <Navigate to="/" replace /> : <RegisterForm />}
          />

          <Route
            path="/"
            element={user ? <CatalogPage /> : <Navigate to="/login" replace />}
          />

          <Route
            path="/shared/lists/:id"
            element={<PublicPlaylistPage isAuthenticated={Boolean(user)} />}
          />
          <Route
            path="/lists"
            element={
              user ? <PlaylistsPage /> : <Navigate to="/login" replace />
            }
          />

          <Route
            path="/lists/:id"
            element={
              user ? <PlaylistDetailsPage /> : <Navigate to="/login" replace />
            }
          />

          <Route
            path="/my-list"
            element={
              user ? <FavoritesPage /> : <Navigate to="/login" replace />
            }
          />

          <Route
            path="/watching"
            element={
              user ? <WatchStatusPage /> : <Navigate to="/login" replace />
            }
          />

          <Route
            path="/profile"
            element={
              user ? (
                <ProfilePage
                  email={user.email}
                  onLogout={handleLogout}
                  loggingOut={loggingOut}
                />
              ) : (
                <Navigate to="/login" replace />
              )
            }
          />

          <Route
            path="/profile/statistics"
            element={
              user ? <StatisticsPage /> : <Navigate to="/login" replace />
            }
          />

          <Route
            path="/ratings"
            element={user ? <RatingsPage /> : <Navigate to="/login" replace />}
          />

          <Route
            path="/:mediaType/:id"
            element={
              user ? <TitleDetailsPage /> : <Navigate to="/login" replace />
            }
          />

          <Route
            path="*"
            element={<Navigate to={user ? "/" : "/login"} replace />}
          />
        </Routes>
      </div>
      {backgroundLocation && user && (
        <Routes>
          <Route path="/:mediaType/:id" element={<MediaDetailsModal />} />
        </Routes>
      )}
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}
