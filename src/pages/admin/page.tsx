import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, NavLink, Route, Routes, useLocation } from "react-router-dom";
import { apiRequest } from "@/lib/api";
import type { AdminStats } from "@/types/content";
import { AdminContext, errorMessage, inputClass, type AdminContextValue } from "./helpers";
import { Button } from "./ui";
import Overview from "./Overview";
import { ArticleEditor, ArticlesList } from "./Articles";
import { DishEditor, DishesList } from "./Dishes";
import GallerySection from "./Gallery";
import DiscussionsSection from "./Discussions";
import CommentsSection from "./Comments";
import PollsSection from "./Polls";
import MessagesSection from "./Messages";
import SeoSection from "./Seo";

interface NavItem {
  to: string;
  label: string;
  icon: string;
  badge?: (stats: AdminStats) => number;
}

const navigation: { heading?: string; items: NavItem[] }[] = [
  { items: [{ to: "/admin", label: "Overview", icon: "ri-dashboard-3-line" }] },
  {
    heading: "Content",
    items: [
      { to: "/admin/dishes", label: "Plate Stories", icon: "ri-restaurant-2-line" },
      { to: "/admin/articles", label: "Flavor Files", icon: "ri-article-line" },
      { to: "/admin/gallery", label: "The Frame", icon: "ri-gallery-line" },
    ],
  },
  {
    heading: "The Circle",
    items: [
      { to: "/admin/discussions", label: "Conversations", icon: "ri-discuss-line" },
      {
        to: "/admin/comments",
        label: "Comments",
        icon: "ri-chat-check-line",
        badge: (stats) => stats.pendingComments,
      },
      { to: "/admin/polls", label: "Food Polls", icon: "ri-bar-chart-horizontal-line" },
    ],
  },
  {
    heading: "Site",
    items: [
      {
        to: "/admin/messages",
        label: "Messages",
        icon: "ri-mail-line",
        badge: (stats) => stats.unreadMessages,
      },
      { to: "/admin/seo", label: "SEO", icon: "ri-search-eye-line" },
    ],
  },
];

interface Toast {
  id: number;
  message: string;
  tone: "success" | "error";
}

function LoginScreen({ onSignedIn }: { onSignedIn: () => void }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function handleLogin(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSaving(true);
    try {
      await apiRequest("/api/admin/login", {
        method: "POST",
        body: JSON.stringify({ username, password }),
      });
      onSignedIn();
    } catch (loginError) {
      setError(errorMessage(loginError));
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="admin-shell grid min-h-screen bg-stone-100 lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-primary-900 lg:block">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(255,255,255,0.08),transparent_60%)]" />
        <div className="relative flex h-full flex-col justify-between p-12 text-white">
          <p className="font-display text-2xl">Cafe Courtyard</p>
          <div>
            <p className="font-display text-4xl leading-tight">
              Every dish has a story.
              <br />
              This is where you tell it.
            </p>
            <p className="mt-4 max-w-md text-sm text-white/60">
              Manage Plate Stories, Flavor Files, The Frame and The Circle from one place.
            </p>
          </div>
          <p className="text-xs text-white/40">New Town, Kolkata</p>
        </div>
      </div>
      <div className="flex items-center justify-center px-5 py-12">
        <form onSubmit={handleLogin} className="w-full max-w-sm space-y-5">
          <div>
            <div className="mb-6 flex h-11 w-11 items-center justify-center rounded-xl bg-primary-700 text-xl text-white">
              <i className="ri-cup-line" />
            </div>
            <h1 className="text-2xl text-stone-900">Sign in to the dashboard</h1>
            <p className="mt-1 text-sm text-stone-500">Restricted to the configured administrator.</p>
          </div>
          {error && (
            <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </p>
          )}
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-stone-700">Username</span>
            <input className={inputClass} value={username} onChange={(event) => setUsername(event.target.value)} autoComplete="username" required />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-stone-700">Password</span>
            <input className={inputClass} type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" required />
          </label>
          <Button type="submit" className="w-full" disabled={saving}>
            {saving ? "Signing in…" : "Sign in"}
          </Button>
          <Link to="/" className="block text-center text-sm text-stone-500 hover:text-stone-800">
            ← Back to the website
          </Link>
        </form>
      </div>
    </main>
  );
}

function Sidebar({
  stats,
  onNavigate,
  onLogout,
}: {
  stats: AdminStats | null;
  onNavigate: () => void;
  onLogout: () => void;
}) {
  return (
    <div className="flex h-full flex-col bg-primary-900 text-white/70">
      <div className="flex items-center gap-3 px-5 py-5">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 text-lg text-white">
          <i className="ri-cup-line" />
        </div>
        <div className="leading-tight">
          <p className="font-display text-lg text-white">Cafe Courtyard</p>
          <p className="text-xs text-white/50">Admin dashboard</p>
        </div>
      </div>
      <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-2" aria-label="Admin sections">
        {navigation.map((group, index) => (
          <div key={group.heading || index}>
            {group.heading && (
              <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-white/40">
                {group.heading}
              </p>
            )}
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const count = stats && item.badge ? item.badge(stats) : 0;
                return (
                  <li key={item.to}>
                    <NavLink
                      to={item.to}
                      end={item.to === "/admin"}
                      onClick={onNavigate}
                      className={({ isActive }) =>
                        `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                          isActive ? "bg-white/10 text-white" : "hover:bg-white/5 hover:text-white"
                        }`
                      }
                    >
                      <i className={`${item.icon} text-lg`} />
                      <span className="flex-1">{item.label}</span>
                      {count > 0 && (
                        <span className="rounded-full bg-amber-400 px-1.5 py-0.5 text-[11px] font-semibold leading-none text-amber-950">
                          {count}
                        </span>
                      )}
                    </NavLink>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
      <div className="space-y-0.5 border-t border-white/10 p-3">
        <a href="/" target="_blank" rel="noreferrer" className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium hover:bg-white/5 hover:text-white">
          <i className="ri-external-link-line text-lg" />
          View website
        </a>
        <button type="button" onClick={onLogout} className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium hover:bg-white/5 hover:text-white">
          <i className="ri-logout-box-r-line text-lg" />
          Sign out
        </button>
      </div>
    </div>
  );
}

function currentTitle(pathname: string) {
  for (const group of navigation) {
    for (const item of group.items) {
      if (item.to !== "/admin" && pathname.startsWith(item.to)) return item.label;
    }
  }
  return "Overview";
}

export default function AdminPage() {
  const [authState, setAuthState] = useState<"checking" | "signedOut" | "signedIn">("checking");
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const toastId = useRef(0);
  const location = useLocation();

  const notify = useCallback((message: string, tone: "success" | "error" = "success") => {
    const id = ++toastId.current;
    setToasts((current) => [...current, { id, message, tone }]);
    window.setTimeout(() => setToasts((current) => current.filter((toast) => toast.id !== id)), 4500);
  }, []);

  const refreshStats = useCallback(() => {
    apiRequest<AdminStats>("/api/admin/stats")
      .then(setStats)
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    let active = true;
    apiRequest<{ authenticated: boolean }>("/api/admin/session")
      .then(({ authenticated }) => {
        if (active) setAuthState(authenticated ? "signedIn" : "signedOut");
      })
      .catch(() => {
        if (active) setAuthState("signedOut");
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (authState === "signedIn") refreshStats();
  }, [authState, refreshStats, location.pathname]);

  const contextValue = useMemo<AdminContextValue>(
    () => ({ stats, refreshStats, notify }),
    [stats, refreshStats, notify],
  );

  async function logout() {
    try {
      await apiRequest("/api/admin/logout", { method: "POST" });
      setAuthState("signedOut");
      setStats(null);
    } catch (logoutError) {
      notify(errorMessage(logoutError), "error");
    }
  }

  if (authState === "checking") {
    return (
      <main className="admin-shell flex min-h-screen items-center justify-center bg-stone-100 text-sm text-stone-500">
        <i className="ri-loader-4-line mr-2 animate-spin" /> Checking admin access…
      </main>
    );
  }

  if (authState === "signedOut") {
    return <LoginScreen onSignedIn={() => setAuthState("signedIn")} />;
  }

  return (
    <AdminContext.Provider value={contextValue}>
      <div className="admin-shell min-h-screen bg-stone-100">
        <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 lg:block">
          <Sidebar stats={stats} onNavigate={() => undefined} onLogout={logout} />
        </aside>

        {mobileNavOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <div className="absolute inset-0 bg-stone-900/50" onClick={() => setMobileNavOpen(false)} />
            <aside className="relative h-full w-72 max-w-[85%]">
              <Sidebar stats={stats} onNavigate={() => setMobileNavOpen(false)} onLogout={logout} />
            </aside>
          </div>
        )}

        <div className="lg:pl-64">
          <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-stone-200 bg-white/90 px-4 backdrop-blur sm:px-6 lg:px-8">
            <button
              type="button"
              className="-ml-1 flex h-9 w-9 items-center justify-center rounded-lg text-stone-600 hover:bg-stone-100 lg:hidden"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation"
            >
              <i className="ri-menu-line text-xl" />
            </button>
            <p className="text-sm text-stone-500">
              <span className="hidden sm:inline">Dashboard</span>
              <span className="mx-2 hidden text-stone-300 sm:inline">/</span>
              <span className="font-medium text-stone-900">{currentTitle(location.pathname)}</span>
            </p>
            <div className="ml-auto flex items-center gap-2">
              {stats && stats.pendingComments > 0 && (
                <Link to="/admin/comments" className="hidden items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-medium text-amber-800 ring-1 ring-amber-200 sm:flex">
                  <i className="ri-chat-check-line" />
                  {stats.pendingComments} awaiting review
                </Link>
              )}
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-100 text-sm font-semibold text-primary-800" title="Administrator">
                <i className="ri-user-3-line" />
              </div>
            </div>
          </header>

          <main className="px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
            <div className="mx-auto max-w-7xl">
              <Routes>
                <Route index element={<Overview />} />
                <Route path="dishes" element={<DishesList />} />
                <Route path="dishes/:id" element={<DishEditor />} />
                <Route path="articles" element={<ArticlesList />} />
                <Route path="articles/:id" element={<ArticleEditor />} />
                <Route path="gallery" element={<GallerySection />} />
                <Route path="discussions" element={<DiscussionsSection />} />
                <Route path="comments" element={<CommentsSection />} />
                <Route path="polls" element={<PollsSection />} />
                <Route path="messages" element={<MessagesSection />} />
                <Route path="seo" element={<SeoSection />} />
                <Route path="*" element={<Overview />} />
              </Routes>
            </div>
          </main>
        </div>

        <div className="pointer-events-none fixed bottom-4 right-4 z-[60] flex w-full max-w-sm flex-col gap-2" aria-live="polite">
          {toasts.map((toast) => (
            <div
              key={toast.id}
              role={toast.tone === "error" ? "alert" : "status"}
              className={`pointer-events-auto flex items-start gap-2 rounded-lg px-4 py-3 text-sm shadow-lg ring-1 ${
                toast.tone === "error" ? "bg-red-50 text-red-800 ring-red-200" : "bg-stone-900 text-white ring-stone-800"
              }`}
            >
              <i className={toast.tone === "error" ? "ri-error-warning-line mt-0.5" : "ri-checkbox-circle-line mt-0.5 text-emerald-400"} />
              <span className="flex-1">{toast.message}</span>
            </div>
          ))}
        </div>
      </div>
    </AdminContext.Provider>
  );
}
