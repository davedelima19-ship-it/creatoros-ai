import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  Bell,
  Bot,
  Calendar,
  Clapperboard,
  Compass,
  FileCode2,
  FileText,
  Home,
  Image as ImageIcon,
  LayoutTemplate,
  Menu,
  Mic,
  Moon,
  Plug,
  Scissors,
  Search,
  Settings,
  Share2,
  Sparkles,
  Sun,
  Target,
  Terminal,
  Video,
  Workflow,
  X,
} from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { getActiveTextProvider } from '../lib/aiClient';
import type { PageId } from '../types';

export interface NavItem {
  id: PageId;
  label: string;
  group: 'Command' | 'Create' | 'Grow & Automate' | 'System';
  icon: React.FC<{ className?: string }>;
}

export const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', group: 'Command', icon: Home },
  { id: 'commands', label: 'Command Center', group: 'Command', icon: Terminal },
  { id: 'templates', label: 'Claude Templates', group: 'Command', icon: FileCode2 },
  { id: 'agents', label: 'AI Agents', group: 'Command', icon: Bot },
  { id: 'discovery', label: 'Content Discovery', group: 'Command', icon: Compass },
  { id: 'niche', label: 'Niche Research', group: 'Command', icon: Target },

  { id: 'studio', label: 'Content Studio', group: 'Create', icon: Clapperboard },
  { id: 'scripts', label: 'Script Generator', group: 'Create', icon: FileText },
  { id: 'images', label: 'Image Generator', group: 'Create', icon: ImageIcon },
  { id: 'videos', label: 'Video Generator', group: 'Create', icon: Video },
  { id: 'voice', label: 'Voice Generator', group: 'Create', icon: Mic },
  { id: 'editor', label: 'Video Editor', group: 'Create', icon: Scissors },
  { id: 'thumbnails', label: 'Thumbnail Studio', group: 'Create', icon: LayoutTemplate },

  { id: 'social', label: 'Social Media', group: 'Grow & Automate', icon: Share2 },
  { id: 'workflows', label: 'Automation Workflows', group: 'Grow & Automate', icon: Workflow },
  { id: 'calendar', label: 'Content Calendar', group: 'Grow & Automate', icon: Calendar },
  { id: 'analytics', label: 'Analytics', group: 'Grow & Automate', icon: BarChart3 },

  { id: 'providers', label: 'AI Tools & Integrations', group: 'System', icon: Plug },
  { id: 'settings', label: 'Settings', group: 'System', icon: Settings },
];

const NAV_GROUPS: NavItem['group'][] = ['Command', 'Create', 'Grow & Automate', 'System'];

const MOBILE_BOTTOM: Array<{ id: PageId; label: string; icon: React.FC<{ className?: string }> }> = [
  { id: 'dashboard', label: 'Home', icon: Home },
  { id: 'commands', label: 'Command', icon: Terminal },
  { id: 'templates', label: 'Skills', icon: FileCode2 },
  { id: 'studio', label: 'Studio', icon: Clapperboard },
  { id: 'providers', label: 'Tools', icon: Plug },
];

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    activePage,
    setActivePage,
    globalSearch,
    setGlobalSearch,
    settings,
    updateSettings,
    notifications,
    markAllNotificationsRead,
    projects,
    agents,
    workflows,
    toasts,
    dismissToast,
  } = useAppStore();

  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);

  const unreadCount = notifications.filter((n) => !n.read).length;
  const activeProvider = useMemo(() => getActiveTextProvider(settings), [settings]);

  const searchResults = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    if (!q) return null;
    return {
      pages: NAV_ITEMS.filter((n) => n.label.toLowerCase().includes(q)).slice(0, 4),
      projects: projects.filter((p) => p.topic.toLowerCase().includes(q)).slice(0, 4),
      agents: agents.filter((a) => a.name.toLowerCase().includes(q) || a.role.toLowerCase().includes(q)).slice(0, 4),
      workflows: workflows.filter((w) => w.name.toLowerCase().includes(q)).slice(0, 3),
    };
  }, [globalSearch, projects, agents, workflows]);

  const go = (page: PageId) => {
    setActivePage(page);
    setMobileDrawerOpen(false);
    setSearchFocused(false);
    setGlobalSearch('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const renderSidebarNav = () => (
    <div className="flex flex-col gap-5 py-3">
      {NAV_GROUPS.map((group) => (
        <div key={group}>
          <p className="px-3 mb-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--text-muted)]">
            {group}
          </p>
          <div className="flex flex-col gap-0.5">
            {NAV_ITEMS.filter((item) => item.group === group).map((item) => {
              const Icon = item.icon;
              const active = activePage === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => go(item.id)}
                  className={`group flex items-center gap-2.5 rounded-xl px-3 py-2.5 lg:py-2 text-left text-[13px] font-medium transition-all cursor-pointer touch-manipulation ${
                    active
                      ? 'bg-gradient-to-r from-violet-500/18 to-blue-500/10 text-[var(--text-primary)] border border-violet-500/30 shadow-sm'
                      : 'text-[var(--text-secondary)] border border-transparent hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 shrink-0 transition-colors ${
                      active ? 'text-violet-400' : 'text-[var(--text-muted)] group-hover:text-[var(--text-primary)]'
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[var(--bg-primary)] text-[var(--text-primary)]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 border-r border-[var(--border-subtle)] bg-[var(--bg-secondary)] sticky top-0 h-screen">
        <div className="flex items-center gap-2.5 px-4 h-16 border-b border-[var(--border-subtle)] shrink-0">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#8B5CF6] to-[#3B82F6] text-white shadow-md shadow-violet-500/25">
            <Sparkles className="h-4.5 w-4.5" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold tracking-tight text-[var(--text-primary)] truncate">
              CreatorOS AI
            </p>
            <p className="text-[11px] text-[var(--text-muted)] truncate">
              Free-First Operating System
            </p>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-2.5">{renderSidebarNav()}</div>

        <div className="border-t border-[var(--border-subtle)] p-3 shrink-0">
          <button
            onClick={() => go('providers')}
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 p-2.5 text-left hover:border-violet-500/35 transition cursor-pointer"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold text-[var(--text-primary)]">AI Engine</span>
              <span
                className={`h-2 w-2 rounded-full ${
                  activeProvider.hasKey ? 'bg-emerald-400' : 'bg-amber-400'
                }`}
              />
            </div>
            <p className="mt-0.5 text-[11px] text-[var(--text-secondary)] truncate">
              {activeProvider.name}
            </p>
            <p className="mt-1 text-[10px] text-violet-400 font-medium">
              {activeProvider.hasKey ? 'BYOK active · Manage →' : 'Local mode · Add free key →'}
            </p>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileDrawerOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-black/65 backdrop-blur-sm"
          onClick={() => setMobileDrawerOpen(false)}
        >
          <div
            className="w-[290px] max-w-[85vw] h-full bg-[var(--bg-secondary)] border-r border-[var(--border-strong)] flex flex-col shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 h-16 border-b border-[var(--border-subtle)]">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-[#8B5CF6] to-[#3B82F6] text-white">
                  <Sparkles className="h-4 w-4" />
                </div>
                <span className="text-sm font-bold">CreatorOS AI</span>
              </div>
              <button
                onClick={() => setMobileDrawerOpen(false)}
                aria-label="Close navigation menu"
                className="flex h-9 w-9 items-center justify-center rounded-lg hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-2.5">{renderSidebarNav()}</div>
          </div>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 h-16 border-b border-[var(--border-subtle)] glass-surface flex items-center gap-2 sm:gap-3 px-3 sm:px-6">
          <button
            onClick={() => setMobileDrawerOpen(true)}
            aria-label="Open navigation menu"
            className="lg:hidden flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-primary)] cursor-pointer"
          >
            <Menu className="h-4.5 w-4.5" />
          </button>

          {/* Mobile Brand */}
          <button
            onClick={() => go('dashboard')}
            className="lg:hidden flex items-center gap-2 shrink-0 cursor-pointer"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-[#8B5CF6] to-[#3B82F6] text-white">
              <Sparkles className="h-4 w-4" />
            </div>
          </button>

          {/* Global Search */}
          <div className="relative flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--text-muted)]" />
            <input
              type="search"
              value={globalSearch}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
              onChange={(e) => setGlobalSearch(e.target.value)}
              placeholder="Search tools, agents, projects..."
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] pl-9 pr-3 py-2 text-xs sm:text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none focus:border-violet-500/60"
            />
            {searchFocused && searchResults && (
              <div className="absolute left-0 right-0 top-full mt-2 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-card)] shadow-2xl p-2 z-50 max-h-80 overflow-y-auto">
                {searchResults.pages.length === 0 &&
                  searchResults.projects.length === 0 &&
                  searchResults.agents.length === 0 &&
                  searchResults.workflows.length === 0 && (
                    <p className="p-3 text-xs text-[var(--text-muted)] text-center">No matches found.</p>
                  )}
                {searchResults.pages.map((p) => (
                  <button
                    key={p.id}
                    onMouseDown={() => go(p.id)}
                    className="w-full flex items-center justify-between rounded-lg px-3 py-2 text-left text-xs hover:bg-[var(--bg-elevated)] cursor-pointer"
                  >
                    <span className="font-medium text-[var(--text-primary)]">{p.label}</span>
                    <span className="text-[10px] text-violet-400">Page</span>
                  </button>
                ))}
                {searchResults.agents.map((a) => (
                  <button
                    key={a.id}
                    onMouseDown={() => go('agents')}
                    className="w-full flex items-center justify-between rounded-lg px-3 py-2 text-left text-xs hover:bg-[var(--bg-elevated)] cursor-pointer"
                  >
                    <span className="font-medium text-[var(--text-primary)]">{a.name}</span>
                    <span className="text-[10px] text-blue-400">Agent</span>
                  </button>
                ))}
                {searchResults.projects.map((proj) => (
                  <button
                    key={proj.id}
                    onMouseDown={() => go('studio')}
                    className="w-full flex items-center justify-between rounded-lg px-3 py-2 text-left text-xs hover:bg-[var(--bg-elevated)] cursor-pointer"
                  >
                    <span className="font-medium text-[var(--text-primary)] truncate pr-2">{proj.topic}</span>
                    <span className="text-[10px] text-emerald-400 shrink-0">Project</span>
                  </button>
                ))}
                {searchResults.workflows.map((w) => (
                  <button
                    key={w.id}
                    onMouseDown={() => go('workflows')}
                    className="w-full flex items-center justify-between rounded-lg px-3 py-2 text-left text-xs hover:bg-[var(--bg-elevated)] cursor-pointer"
                  >
                    <span className="font-medium text-[var(--text-primary)] truncate pr-2">{w.name}</span>
                    <span className="text-[10px] text-amber-400 shrink-0">Workflow</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="ml-auto flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Free-first status pill */}
            <button
              onClick={() => go('providers')}
              className="hidden md:inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-[11px] font-medium text-[var(--text-secondary)] hover:border-violet-500/40 cursor-pointer"
              title="AI Provider & Mode"
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  activeProvider.hasKey ? 'bg-emerald-400' : 'bg-amber-400'
                }`}
              />
              <span>{settings.providerPriority === 'free-first' ? 'Free-First' : 'Custom Mode'}</span>
              <span className="text-[var(--text-muted)]">·</span>
              <span className="text-[var(--text-primary)]">
                {activeProvider.hasKey ? 'BYOK' : 'Local'}
              </span>
            </button>

            {/* Theme toggle */}
            <button
              onClick={() =>
                updateSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' })
              }
              aria-label="Toggle theme"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-violet-500/40 cursor-pointer"
            >
              {settings.theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            {/* Notifications */}
            <div className="relative">
              <button
                onClick={() => {
                  setNotifOpen((o) => !o);
                  if (!notifOpen && unreadCount > 0) markAllNotificationsRead();
                }}
                aria-label="Notifications"
                className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-violet-500/40 cursor-pointer"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-violet-500" />
                )}
              </button>
              {notifOpen && (
                <div className="absolute right-0 top-full mt-2 w-80 max-w-[90vw] rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-card)] shadow-2xl p-3 z-50">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold">Notifications</span>
                    <button
                      onClick={() => setNotifOpen(false)}
                      className="text-[11px] text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      Close
                    </button>
                  </div>
                  <div className="flex flex-col gap-2 max-h-64 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <p className="text-xs text-[var(--text-muted)] py-4 text-center">All caught up.</p>
                    ) : (
                      notifications.map((n) => (
                        <div
                          key={n.id}
                          className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-2.5"
                        >
                          <p className="text-xs font-medium text-[var(--text-primary)]">{n.title}</p>
                          <p className="mt-0.5 text-[11px] text-[var(--text-secondary)] leading-snug">
                            {n.message}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Profile */}
            <button
              onClick={() => go('settings')}
              className="hidden sm:flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] pl-2 pr-3 py-1.5 hover:border-violet-500/40 cursor-pointer"
            >
              <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-gradient-to-br from-violet-500 to-blue-500 text-[11px] font-bold text-white">
                {settings.displayName.charAt(0).toUpperCase() || 'C'}
              </div>
              <span className="text-xs font-medium text-[var(--text-primary)] max-w-[90px] truncate">
                {settings.displayName}
              </span>
            </button>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 w-full max-w-[1360px] mx-auto px-3.5 sm:px-6 lg:px-8 py-5 pb-24 lg:pb-10 animate-fade-in-up" key={activePage}>
          {children}
        </main>
      </div>

      {/* Mobile Bottom Nav */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-16 border-t border-[var(--border-subtle)] glass-surface grid grid-cols-5 items-center px-1">
        {MOBILE_BOTTOM.map((item) => {
          const Icon = item.icon;
          const active = activePage === item.id;
          return (
            <button
              key={item.id}
              onClick={() => go(item.id)}
              className={`flex flex-col items-center justify-center gap-1 py-1.5 rounded-xl transition cursor-pointer touch-manipulation ${
                active ? 'text-violet-400' : 'text-[var(--text-muted)]'
              }`}
            >
              <Icon className="h-5 w-5" />
              <span className="text-[10px] font-medium leading-none">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Toasts */}
      <div className="fixed bottom-20 lg:bottom-5 right-4 z-[60] flex flex-col gap-2 max-w-xs w-full pointer-events-none">
        {toasts.map((t) => {
          const border =
            t.tone === 'success'
              ? 'border-emerald-500/35'
              : t.tone === 'error'
                ? 'border-red-500/35'
                : t.tone === 'warning'
                  ? 'border-amber-500/35'
                  : 'border-violet-500/35';
          return (
            <div
              key={t.id}
              className={`pointer-events-auto flex items-center justify-between gap-2 rounded-xl border ${border} bg-[var(--bg-card)]/95 backdrop-blur px-3.5 py-2.5 text-xs text-[var(--text-primary)] shadow-xl animate-fade-in-up`}
            >
              <span>{t.message}</span>
              <button
                onClick={() => dismissToast(t.id)}
                className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                ✕
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};
