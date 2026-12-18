import TeamUrlProvider from "./components/TeamUrlProvider.jsx";
import { tx } from "./i18n/translate.js";
/* eslint-disable react-refresh/only-export-components -- entry point, nothing imports from it, so Fast Refresh boundaries don't apply */
import React, { Suspense, lazy } from "react";
import ReactDOM from "react-dom/client";
import { Analytics } from "@vercel/analytics/react";
import { SpeedInsights } from "@vercel/speed-insights/react";
import {
  BrowserRouter,
  Navigate,
  Routes,
  Route,
  useSearchParams,
} from "react-router-dom";

import { currentLanguage } from "./i18n/languages.js";

import App from "./App";
import ScrollToTop from "./components/ScrollToTop";
import YandexMetrika from "./components/YandexMetrika";
const FaceitCallbackPage = lazy(() => import("./pages/FaceitCallbackPage.jsx"));
const Home = lazy(() => import("./pages/Home"));
import MaintenancePage from "./pages/MaintenancePage";
import { AuthProvider } from "./context/AuthContext";
import { LanguageProvider } from "./context/LanguageContext";

// Supabase egress-quota incident (Aug 2026) resolved — worker fixes
// verified against live Supabase and confirmed clean in Railway prod logs.
const MAINTENANCE_ACTIVE = false;

// Every page is its own chunk, fetched only when that route is actually
// visited — without this the whole site shipped on the very first load.
const RankingsPage = lazy(() => import("./pages/RankingsPage"));
const TeamPage = lazy(() => import("./pages/TeamPage"));
const ForumPage = lazy(() => import("./pages/ForumPage"));
const ForumTopicPage = lazy(() => import("./pages/ForumTopicPage"));
const About = lazy(() => import("./pages/About"));
const MediaPage = lazy(() => import("./pages/MediaPage"));
const MatchDirectoryPage = lazy(() => import('./pages/MatchDirectoryPage.jsx'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage.jsx'));
const MatchesPage = lazy(() => import("./pages/MatchesPage"));
const TopPlayersPage = lazy(() => import("./pages/TopPlayersPage.jsx"));
const StatsPage = lazy(() => import("./pages/StatsPage"));
const TeamMapPage = lazy(() => import("./pages/TeamMapPage.jsx"));
const MatchPageRouter = lazy(() => import("./pages/MatchPageRouter"));
const CoachPage = lazy(() => import("./pages/CoachPage.jsx"));
const PlayerPage = lazy(() => import("./pages/PlayerPage"));
const LoginPage = lazy(() => import("./pages/LoginPage"));
const RegisterPage = lazy(() => import("./pages/RegisterPage"));
const AuthCallbackPage = lazy(() => import("./pages/AuthCallbackPage"));
const UserProfilePage = lazy(() => import("./pages/UserProfilePage"));
const EditProfilePage = lazy(() => import("./pages/EditProfilePage"));
const NewsArticlePage = lazy(() => import("./pages/NewsArticlePage"));
const AdminPreviewPage = lazy(() => import("./pages/AdminPreviewPage"));
const AdminPage = lazy(() => import("./pages/AdminPage"));
const DataStatusPage = lazy(() => import("./pages/DataStatusPage"));
const AnalyticsPage = lazy(() => import("./pages/AnalyticsPage"));
const VetoPage = lazy(() => import("./pages/VetoPage"));
const CalendarPage = lazy(() => import("./pages/CalendarPage"));
const TournamentPage = lazy(() => import("./pages/TournamentPage"));

function PlayerProfileRoute() {
  const [params] = useSearchParams();
  return params.get("role") === "coach" ? <CoachPage playerRoute /> : <PlayerPage />;
}

function RouteLoading() {
  return (
    <div className="flex min-h-[calc(100vh-72px)] items-center justify-center bg-[#05070a] text-sm font-semibold text-slate-500">{tx(" Loading... ")}</div>
  );
}

class AppErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    console.error("Application render failed:", error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="flex min-h-screen items-center justify-center bg-[#05070a] px-5 text-white">
          <div className="w-full max-w-lg rounded-3xl border border-white/10 bg-[#0d131a] p-7 text-center">
            <img
              src="/logo.png"
              alt=""
              width="56"
              height="56"
              className="mx-auto h-14 w-14 rounded-2xl"
            />
            <h1 className="mt-5 text-2xl font-black">{tx("ESEA Tracker could not load")}</h1>
            <p className="mt-3 text-sm leading-6 text-slate-400">{tx(" A site file could not load or a browser error occurred. Reloading the page usually fixes the problem. ")}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 rounded-xl bg-orange-500 px-5 py-3 text-sm font-black text-white transition hover:bg-orange-400"
            >{tx(" Reload ")}</button>
          </div>
        </main>
      );
    }

    return this.props.children;
  }
}

function Application() {
  return (
    <AppErrorBoundary>
      <React.StrictMode>
        {MAINTENANCE_ACTIVE ? (
          <LanguageProvider>
            <MaintenancePage />
          </LanguageProvider>
        ) : (
          <BrowserRouter basename={currentLanguage() === "ru" ? "/" : `/${currentLanguage()}`}>
            <LanguageProvider>
              <AuthProvider>
                <TeamUrlProvider>
                <ScrollToTop />
                <YandexMetrika />

                <Suspense fallback={<RouteLoading />}>
                  <Routes>
                    <Route element={<App />}>
                      <Route path="/login" element={<LoginPage />} />
                      <Route path="/register" element={<RegisterPage />} />
                      <Route path="/auth/callback" element={<AuthCallbackPage />} />
                      <Route path="/" element={<Home />} />
                      <Route path="/auth/faceit" element={<FaceitCallbackPage />} />
                      <Route path="/data-status" element={<DataStatusPage />} />
                      <Route path="/calendar" element={<CalendarPage />} />
                      <Route path="/calendar/:id" element={<TournamentPage />} />
                      <Route path="/rankings" element={<RankingsPage />} />
                      <Route path="/teams/:slug" element={<TeamPage />} />
                      <Route path="/team/:slug" element={<TeamPage />} />
                      <Route path="/forum" element={<ForumPage key="forum-list" />} />
                      <Route path="/forum/new" element={<ForumPage key="forum-new" mode="new" />} />
                      <Route path="/forum/moderation" element={<ForumPage key="forum-mod" mode="moderation" />} />
                      <Route path="/forum/topic/:id/:slug?" element={<ForumTopicPage />} />
                      <Route path="/about" element={<About />} />
                      <Route path="/media" element={<MediaPage />} />
                      <Route path="/media/:slug" element={<NewsArticlePage />} />
                      <Route path="/matches" element={<MatchDirectoryPage />} />
                      <Route path="/match/:id/:matchSlug?" element={<MatchPageRouter />} />
                      <Route path="/teams/:slug/matches" element={<MatchesPage />} />
                      <Route path="/team/:slug/matches" element={<MatchesPage />} />
                      <Route path="/teams/:slug/stats" element={<StatsPage />} />
                      <Route path="/teams/:slug/stats/:map" element={<TeamMapPage />} />
                      <Route path="/team/:slug/stats" element={<StatsPage />} />
                      <Route path="/teams/:slug/analytics" element={<AnalyticsPage />} />
                      <Route path="/team/:slug/analytics" element={<AnalyticsPage />} />
                      <Route path="/teams/:slug/veto" element={<VetoPage />} />
                      <Route path="/team/:slug/veto" element={<VetoPage />} />
                      <Route path="/teams/:slug/matches/:matchId" element={<MatchPageRouter />} />
                      <Route path="/team/:slug/matches/:matchId" element={<MatchPageRouter />} />
                      <Route path="/coach/:coachId" element={<CoachPage />} />
                      <Route path="/player/:playerId" element={<PlayerProfileRoute />} />
                      <Route path="/players/:playerId" element={<PlayerProfileRoute />} />
                      <Route path="/matches/:matchId" element={<MatchPageRouter />} />
                      <Route path="/players" element={<TopPlayersPage />} />
                      <Route path="/profile/:username" element={<UserProfilePage />} />
                      <Route path="/profile/:username/edit" element={<EditProfilePage />} />
                      <Route path="/profile/:username/verification" element={<Navigate to="../edit" relative="path" replace />} />
                      <Route path="/admin" element={<AdminPage />} />
                      <Route path="/admin/preview" element={<AdminPreviewPage />} />
                      <Route path="*" element={<NotFoundPage />} />
                      <Route path="/admin/verifications" element={<Navigate to="/admin" replace />} />
                    </Route>
                  </Routes>
                </Suspense>

                {import.meta.env.VITE_HOSTING_PROVIDER !== 'railway' && <Analytics />}
                {import.meta.env.VITE_HOSTING_PROVIDER !== 'railway' && <SpeedInsights />}
              </TeamUrlProvider>
              </AuthProvider>
            </LanguageProvider>
          </BrowserRouter>
        )}
      </React.StrictMode>
    </AppErrorBoundary>
  );
}

ReactDOM.createRoot(document.getElementById("root")).render(<Application />);
