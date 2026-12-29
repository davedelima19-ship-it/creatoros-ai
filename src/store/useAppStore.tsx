import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { DEFAULT_AGENTS } from '../data/agents';
import { DEFAULT_WORKFLOWS } from '../data/workflows';
import type {
  ActivityEvent,
  AgentConfig,
  AppSettings,
  CalendarItem,
  Channel,
  CommandRun,
  MediaAsset,
  NotificationItem,
  PageId,
  Platform,
  Project,
  ProjectStatus,
  SocialDraft,
  ToastMessage,
  WorkflowTemplate,
} from '../types';

const STORAGE_KEY = 'creatoros_state_v2';

export interface PersistedState {
  channels: Channel[];
  projects: Project[];
  agents: AgentConfig[];
  workflows: WorkflowTemplate[];
  commandRuns: CommandRun[];
  activeCommandRunId: string | null;
  calendar: CalendarItem[];
  assets: MediaAsset[];
  socialDrafts: SocialDraft[];
  settings: AppSettings;
  activities: ActivityEvent[];
  notifications: NotificationItem[];
}

const DEFAULT_SETTINGS: AppSettings = {
  theme: 'dark',
  displayName: 'Creator',
  creatorHandle: '@creator',
  language: 'English',
  providerPriority: 'free-first',
  confirmPaidActions: true,
  notificationsEnabled: true,
  defaultTextProvider: 'gemini',
  customEndpoint: '',
  customModel: 'gpt-4o-mini',
  apiKeys: {},
};

const uid = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

function migrateLegacyData(): { channels: Channel[]; projects: Project[]; migratedCount: number } {
  const channels: Channel[] = [];
  const projects: Project[] = [];
  let migratedCount = 0;

  try {
    // 1. Migrate root index.html keys: creatoros_channels & creatoros_projects
    const rawChannels = localStorage.getItem('creatoros_channels');
    if (rawChannels) {
      const parsed = JSON.parse(rawChannels);
      if (Array.isArray(parsed)) {
        for (const c of parsed) {
          if (c && c.name) {
            channels.push({
              id: String(c.id || uid()),
              name: String(c.name),
              niche: String(c.niche || ''),
              description: String(c.description || ''),
              platform: 'YouTube',
              url: c.url ? String(c.url) : undefined,
              createdAt: new Date().toISOString(),
            });
            migratedCount++;
          }
        }
      }
    }

    const rawProjects = localStorage.getItem('creatoros_projects');
    if (rawProjects) {
      const parsed = JSON.parse(rawProjects);
      if (Array.isArray(parsed)) {
        for (const p of parsed) {
          if (p && p.topic) {
            const validStatuses: ProjectStatus[] = [
              'Idea',
              'Research',
              'Scripting',
              'Production',
              'Editing',
              'Scheduled',
              'Completed',
            ];
            const status = validStatuses.includes(p.status) ? p.status : 'Idea';
            projects.push({
              id: String(p.id || uid()),
              topic: String(p.topic),
              channelName: String(p.channelName || 'Unassigned'),
              platform: (p.format || '').toLowerCase().includes('short')
                ? 'YouTube Shorts'
                : 'YouTube',
              format: String(p.format || 'Long-form video'),
              status,
              content: String(p.content || ''),
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
              source: 'migrated',
            });
            migratedCount++;
          }
        }
      }
    }

    // 2. Migrate v0.1 website-files key: creatoros_v01
    const rawV01 = localStorage.getItem('creatoros_v01');
    if (rawV01) {
      const parsed = JSON.parse(rawV01);
      if (Array.isArray(parsed?.channels)) {
        for (const c of parsed.channels) {
          if (c?.name && !channels.some((x) => x.name === c.name)) {
            channels.push({
              id: String(c.id || uid()),
              name: String(c.name),
              niche: String(c.niche || ''),
              description: '',
              platform: 'YouTube',
              url: c.url ? String(c.url) : undefined,
              createdAt: new Date().toISOString(),
            });
            migratedCount++;
          }
        }
      }
      if (Array.isArray(parsed?.projects)) {
        for (const p of parsed.projects) {
          if (p?.topic && !projects.some((x) => x.topic === p.topic)) {
            projects.push({
              id: String(p.id || uid()),
              topic: String(p.topic),
              channelName: String(p.channel || 'Unassigned'),
              platform: String(p.format || '').toLowerCase().includes('short')
                ? 'YouTube Shorts'
                : 'YouTube',
              format: String(p.format || 'Long-form 16:9'),
              status: p.status === 'PUBLISHED' ? 'Completed' : 'Idea',
              content: String(p.package || p.content || ''),
              createdAt: p.created || new Date().toISOString(),
              updatedAt: new Date().toISOString(),
              source: 'migrated',
            });
            migratedCount++;
          }
        }
      }
    }
  } catch {
    // Ignore malformed legacy storage safely
  }

  return { channels, projects, migratedCount };
}

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      return {
        channels: Array.isArray(parsed.channels) ? parsed.channels : [],
        projects: Array.isArray(parsed.projects) ? parsed.projects : [],
        agents:
          Array.isArray(parsed.agents) && parsed.agents.length > 0
            ? DEFAULT_AGENTS.map((def) => {
                const saved = parsed.agents?.find((a) => a.id === def.id);
                return saved ? { ...def, ...saved } : def;
              })
            : DEFAULT_AGENTS,
        workflows:
          Array.isArray(parsed.workflows) && parsed.workflows.length > 0
            ? parsed.workflows
            : DEFAULT_WORKFLOWS,
        commandRuns: Array.isArray(parsed.commandRuns) ? parsed.commandRuns : [],
        activeCommandRunId:
          typeof parsed.activeCommandRunId === 'string' ? parsed.activeCommandRunId : null,
        calendar: Array.isArray(parsed.calendar) ? parsed.calendar : [],
        assets: Array.isArray(parsed.assets) ? parsed.assets : [],
        socialDrafts: Array.isArray(parsed.socialDrafts) ? parsed.socialDrafts : [],
        settings: { ...DEFAULT_SETTINGS, ...(parsed.settings || {}), apiKeys: { ...(parsed.settings?.apiKeys || {}) } },
        activities: Array.isArray(parsed.activities) ? parsed.activities : [],
        notifications: Array.isArray(parsed.notifications) ? parsed.notifications : [],
      };
    }
  } catch {
    // Fall through to migration
  }

  const migrated = migrateLegacyData();
  const notifications: NotificationItem[] = [
    {
      id: uid(),
      timestamp: new Date().toISOString(),
      read: false,
      title: 'Welcome to CreatorOS AI',
      message:
        migrated.migratedCount > 0
          ? `Migrated ${migrated.migratedCount} existing item(s) from your previous workspace. Everything stays stored locally unless you add an API key.`
          : 'Free-first mode is active. All projects save locally in this browser; configure optional free API keys in Settings when ready.',
      tone: 'info',
    },
  ];

  const activities: ActivityEvent[] = migrated.migratedCount
    ? [
        {
          id: uid(),
          timestamp: new Date().toISOString(),
          category: 'system',
          title: 'Legacy workspace migrated',
          detail: `Preserved ${migrated.channels.length} channel(s) and ${migrated.projects.length} project(s).`,
        },
      ]
    : [];

  return {
    channels: migrated.channels,
    projects: migrated.projects,
    agents: DEFAULT_AGENTS,
    workflows: DEFAULT_WORKFLOWS,
    commandRuns: [],
    activeCommandRunId: null,
    calendar: [],
    assets: [],
    socialDrafts: [],
    settings: DEFAULT_SETTINGS,
    activities,
    notifications,
  };
}

interface AppContextValue extends PersistedState {
  activePage: PageId;
  setActivePage: (page: PageId) => void;
  globalSearch: string;
  setGlobalSearch: (q: string) => void;
  toasts: ToastMessage[];
  pushToast: (message: string, tone?: ToastMessage['tone']) => void;
  dismissToast: (id: string) => void;

  // Channels & Projects
  addChannel: (ch: Omit<Channel, 'id' | 'createdAt'>) => void;
  updateChannel: (id: string, patch: Partial<Channel>) => void;
  deleteChannel: (id: string) => void;

  addProject: (p: Omit<Project, 'id' | 'createdAt' | 'updatedAt'>) => Project;
  updateProject: (id: string, patch: Partial<Project>) => void;
  deleteProject: (id: string) => void;

  // Agents
  updateAgent: (id: string, patch: Partial<AgentConfig>) => void;
  logAgentRun: (
    agentId: string,
    entry: { status: 'Completed' | 'Failed' | 'Template'; mode: 'live-api' | 'local-template'; provider: string; summary: string }
  ) => void;

  // Workflows
  setWorkflows: React.Dispatch<React.SetStateAction<WorkflowTemplate[]>>;
  updateWorkflow: (id: string, updater: (wf: WorkflowTemplate) => WorkflowTemplate) => void;
  addWorkflow: (wf: Omit<WorkflowTemplate, 'id' | 'logs'>) => void;
  deleteWorkflow: (id: string) => void;

  // Blueprint Command Center
  pendingCommandText: string;
  setPendingCommandText: (cmd: string) => void;
  launchCommand: (cmd: string) => void;
  saveCommandRun: (run: CommandRun) => void;
  updateCommandRun: (id: string, updater: (run: CommandRun) => CommandRun) => void;
  deleteCommandRun: (id: string) => void;
  setActiveCommandRunId: (id: string | null) => void;

  // Calendar
  addCalendarItem: (item: Omit<CalendarItem, 'id'>) => void;
  updateCalendarItem: (id: string, patch: Partial<CalendarItem>) => void;
  deleteCalendarItem: (id: string) => void;

  // Media Assets
  addAsset: (asset: Omit<MediaAsset, 'id' | 'createdAt'>) => MediaAsset;
  deleteAsset: (id: string) => void;

  // Social Drafts
  addSocialDraft: (draft: Omit<SocialDraft, 'id' | 'createdAt'>) => void;
  updateSocialDraft: (id: string, patch: Partial<SocialDraft>) => void;
  deleteSocialDraft: (id: string) => void;

  // Settings & System
  updateSettings: (patch: Partial<AppSettings>) => void;
  setApiKey: (providerId: string, key: string) => void;
  clearApiKeys: () => void;
  markAllNotificationsRead: () => void;
  logActivity: (category: ActivityEvent['category'], title: string, detail: string) => void;
  exportWorkspaceJson: () => string;
  importWorkspaceJson: (json: string) => boolean;
  resetAllWorkspaceData: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<PersistedState>(() => loadInitialState());
  const [pendingCommandText, setPendingCommandText] = useState('');
  const [activePage, setActivePage] = useState<PageId>(() => {
    const hash = window.location.hash.replace('#', '') as PageId;
    const valid: PageId[] = [
      'dashboard', 'commands', 'templates', 'agents', 'discovery', 'niche', 'studio', 'scripts',
      'images', 'videos', 'voice', 'editor', 'thumbnails', 'social',
      'workflows', 'calendar', 'analytics', 'providers', 'settings',
    ];
    return valid.includes(hash) ? hash : 'dashboard';
  });
  const [globalSearch, setGlobalSearch] = useState('');
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Persist state (strip very large binary dataUrls safely if quota hit)
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      // Mirror channels/projects to legacy keys so switching back never loses work
      localStorage.setItem(
        'creatoros_channels',
        JSON.stringify(
          state.channels.map((c) => ({
            id: c.id,
            name: c.name,
            niche: c.niche,
            description: c.description,
          }))
        )
      );
      localStorage.setItem(
        'creatoros_projects',
        JSON.stringify(
          state.projects.map((p) => ({
            id: p.id,
            topic: p.topic,
            channelName: p.channelName,
            format: p.format,
            status: p.status,
            content: p.content,
          }))
        )
      );
    } catch {
      // Storage quota exceeded — skip silently to prevent crash
    }
  }, [state]);

  // Sync theme to document root
  useEffect(() => {
    document.documentElement.classList.toggle('dark', state.settings.theme === 'dark');
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', state.settings.theme === 'dark' ? '#09090B' : '#F8F9FC');
    }
  }, [state.settings.theme]);

  // Sync hash routing
  useEffect(() => {
    if (window.location.hash !== `#${activePage}`) {
      window.history.replaceState(null, '', `#${activePage}`);
    }
  }, [activePage]);

  useEffect(() => {
    const onHash = () => {
      const h = window.location.hash.replace('#', '') as PageId;
      if (h) setActivePage(h);
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const pushToast = useCallback((message: string, tone: ToastMessage['tone'] = 'info') => {
    const id = uid();
    setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const logActivity = useCallback(
    (category: ActivityEvent['category'], title: string, detail: string) => {
      setState((prev) => ({
        ...prev,
        activities: [
          { id: uid(), timestamp: new Date().toISOString(), category, title, detail },
          ...prev.activities.slice(0, 49),
        ],
      }));
    },
    []
  );

  const addChannel = useCallback(
    (ch: Omit<Channel, 'id' | 'createdAt'>) => {
      const item: Channel = { ...ch, id: uid(), createdAt: new Date().toISOString() };
      setState((prev) => ({
        ...prev,
        channels: [item, ...prev.channels],
        activities: [
          { id: uid(), timestamp: item.createdAt, category: 'project', title: 'Added channel', detail: `${item.name} (${item.platform})` },
          ...prev.activities.slice(0, 49),
        ],
      }));
      pushToast(`Added channel "${item.name}"`, 'success');
    },
    [pushToast]
  );

  const updateChannel = useCallback((id: string, patch: Partial<Channel>) => {
    setState((prev) => ({
      ...prev,
      channels: prev.channels.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    }));
    pushToast('Channel updated', 'success');
  }, [pushToast]);

  const deleteChannel = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      channels: prev.channels.filter((c) => c.id !== id),
    }));
    pushToast('Channel removed', 'info');
  }, [pushToast]);

  const addProject = useCallback(
    (p: Omit<Project, 'id' | 'createdAt' | 'updatedAt'>): Project => {
      const now = new Date().toISOString();
      const created: Project = { ...p, id: uid(), createdAt: now, updatedAt: now };
      setState((prev) => ({
        ...prev,
        projects: [created, ...prev.projects],
        activities: [
          { id: uid(), timestamp: now, category: 'project', title: 'Saved project', detail: `${created.topic} · ${created.platform}` },
          ...prev.activities.slice(0, 49),
        ],
      }));
      pushToast(`Saved "${created.topic}"`, 'success');
      return created;
    },
    [pushToast]
  );

  const updateProject = useCallback((id: string, patch: Partial<Project>) => {
    setState((prev) => ({
      ...prev,
      projects: prev.projects.map((p) =>
        p.id === id ? { ...p, ...patch, updatedAt: new Date().toISOString() } : p
      ),
    }));
  }, []);

  const deleteProject = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      projects: prev.projects.filter((p) => p.id !== id),
    }));
    pushToast('Project deleted', 'info');
  }, [pushToast]);

  const updateAgent = useCallback((id: string, patch: Partial<AgentConfig>) => {
    setState((prev) => ({
      ...prev,
      agents: prev.agents.map((a) => (a.id === id ? { ...a, ...patch } : a)),
    }));
  }, []);

  const logAgentRun = useCallback(
    (
      agentId: string,
      entry: { status: 'Completed' | 'Failed' | 'Template'; mode: 'live-api' | 'local-template'; provider: string; summary: string }
    ) => {
      const timestamp = new Date().toISOString();
      setState((prev) => {
        const agent = prev.agents.find((a) => a.id === agentId);
        return {
          ...prev,
          agents: prev.agents.map((a) =>
            a.id === agentId
              ? {
                  ...a,
                  status: entry.status === 'Failed' ? 'Failed' : 'Completed',
                  history: [{ id: uid(), timestamp, ...entry }, ...a.history.slice(0, 19)],
                }
              : a
          ),
          activities: [
            {
              id: uid(),
              timestamp,
              category: 'agent',
              title: `${agent?.name || 'Agent'} (${entry.mode === 'live-api' ? 'API' : 'Template'})`,
              detail: entry.summary,
            },
            ...prev.activities.slice(0, 49),
          ],
        };
      });
    },
    []
  );

  const setWorkflows: React.Dispatch<React.SetStateAction<WorkflowTemplate[]>> = useCallback((updater) => {
    setState((prev) => ({
      ...prev,
      workflows: typeof updater === 'function' ? updater(prev.workflows) : updater,
    }));
  }, []);

  const updateWorkflow = useCallback((id: string, updater: (wf: WorkflowTemplate) => WorkflowTemplate) => {
    setState((prev) => ({
      ...prev,
      workflows: prev.workflows.map((wf) => (wf.id === id ? updater(wf) : wf)),
    }));
  }, []);

  const addWorkflow = useCallback((wf: Omit<WorkflowTemplate, 'id' | 'logs'>) => {
    const created: WorkflowTemplate = { ...wf, id: uid(), logs: [] };
    setState((prev) => ({ ...prev, workflows: [created, ...prev.workflows] }));
    pushToast(`Created workflow "${wf.name}"`, 'success');
  }, [pushToast]);

  const deleteWorkflow = useCallback((id: string) => {
    setState((prev) => ({ ...prev, workflows: prev.workflows.filter((wf) => wf.id !== id) }));
    pushToast('Workflow deleted', 'info');
  }, [pushToast]);

  const addCalendarItem = useCallback((item: Omit<CalendarItem, 'id'>) => {
    const created: CalendarItem = { ...item, id: uid() };
    setState((prev) => ({
      ...prev,
      calendar: [...prev.calendar, created],
      activities: [
        { id: uid(), timestamp: new Date().toISOString(), category: 'calendar', title: 'Scheduled content plan', detail: `${created.title} (${created.date})` },
        ...prev.activities.slice(0, 49),
      ],
    }));
    pushToast('Added to Content Calendar', 'success');
  }, [pushToast]);

  const updateCalendarItem = useCallback((id: string, patch: Partial<CalendarItem>) => {
    setState((prev) => ({
      ...prev,
      calendar: prev.calendar.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    }));
  }, []);

  const deleteCalendarItem = useCallback((id: string) => {
    setState((prev) => ({ ...prev, calendar: prev.calendar.filter((c) => c.id !== id) }));
    pushToast('Calendar entry removed', 'info');
  }, [pushToast]);

  const addAsset = useCallback((asset: Omit<MediaAsset, 'id' | 'createdAt'>): MediaAsset => {
    const created: MediaAsset = { ...asset, id: uid(), createdAt: new Date().toISOString() };
    setState((prev) => ({
      ...prev,
      assets: [created, ...prev.assets.slice(0, 49)],
      activities: [
        { id: uid(), timestamp: created.createdAt, category: 'media', title: `Saved ${created.type}`, detail: created.title },
        ...prev.activities.slice(0, 49),
      ],
    }));
    return created;
  }, []);

  const deleteAsset = useCallback((id: string) => {
    setState((prev) => ({ ...prev, assets: prev.assets.filter((a) => a.id !== id) }));
    pushToast('Asset deleted', 'info');
  }, [pushToast]);

  const addSocialDraft = useCallback((draft: Omit<SocialDraft, 'id' | 'createdAt'>) => {
    const created: SocialDraft = { ...draft, id: uid(), createdAt: new Date().toISOString() };
    setState((prev) => ({ ...prev, socialDrafts: [created, ...prev.socialDrafts] }));
    pushToast('Social draft saved', 'success');
  }, [pushToast]);

  const updateSocialDraft = useCallback((id: string, patch: Partial<SocialDraft>) => {
    setState((prev) => ({
      ...prev,
      socialDrafts: prev.socialDrafts.map((d) => (d.id === id ? { ...d, ...patch } : d)),
    }));
  }, []);

  const deleteSocialDraft = useCallback((id: string) => {
    setState((prev) => ({ ...prev, socialDrafts: prev.socialDrafts.filter((d) => d.id !== id) }));
    pushToast('Social draft deleted', 'info');
  }, [pushToast]);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setState((prev) => ({ ...prev, settings: { ...prev.settings, ...patch } }));
  }, []);

  const setApiKey = useCallback((providerId: string, key: string) => {
    setState((prev) => {
      const nextKeys = { ...prev.settings.apiKeys };
      if (key.trim()) nextKeys[providerId] = key.trim();
      else delete nextKeys[providerId];
      return { ...prev, settings: { ...prev.settings, apiKeys: nextKeys } };
    });
  }, []);

  const clearApiKeys = useCallback(() => {
    setState((prev) => ({ ...prev, settings: { ...prev.settings, apiKeys: {} } }));
    pushToast('All local API keys cleared from browser', 'info');
  }, [pushToast]);

  const markAllNotificationsRead = useCallback(() => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  }, []);

  const exportWorkspaceJson = useCallback(() => {
    // Strip API keys from export by default for security
    const sanitized = {
      ...state,
      settings: { ...state.settings, apiKeys: {} },
      exportedAt: new Date().toISOString(),
    };
    return JSON.stringify(sanitized, null, 2);
  }, [state]);

  const importWorkspaceJson = useCallback((json: string): boolean => {
    try {
      const parsed = JSON.parse(json) as Partial<PersistedState>;
      if (!parsed || typeof parsed !== 'object') return false;
      setState((prev) => ({
        ...prev,
        channels: Array.isArray(parsed.channels) ? parsed.channels : prev.channels,
        projects: Array.isArray(parsed.projects) ? parsed.projects : prev.projects,
        calendar: Array.isArray(parsed.calendar) ? parsed.calendar : prev.calendar,
        socialDrafts: Array.isArray(parsed.socialDrafts) ? parsed.socialDrafts : prev.socialDrafts,
        workflows: Array.isArray(parsed.workflows) && parsed.workflows.length ? parsed.workflows : prev.workflows,
        commandRuns: Array.isArray(parsed.commandRuns) ? parsed.commandRuns : prev.commandRuns,
        assets: Array.isArray(parsed.assets) ? parsed.assets : prev.assets,
        settings: {
          ...prev.settings,
          ...(parsed.settings || {}),
          apiKeys: prev.settings.apiKeys, // Preserve current browser keys
        },
      }));
      pushToast('Workspace backup imported (API keys preserved safely)', 'success');
      return true;
    } catch {
      pushToast('Invalid backup JSON file', 'error');
      return false;
    }
  }, [pushToast]);

  const launchCommand = useCallback((cmd: string) => {
    setPendingCommandText(cmd);
    setActivePage('commands');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const saveCommandRun = useCallback((run: CommandRun) => {
    setState((prev) => ({
      ...prev,
      commandRuns: [run, ...prev.commandRuns.filter((r) => r.id !== run.id)].slice(0, 25),
      activeCommandRunId: run.id,
      activities: [
        {
          id: uid(),
          timestamp: new Date().toISOString(),
          category: 'workflow',
          title: `/${run.command} started`,
          detail: run.subject,
        },
        ...prev.activities.slice(0, 49),
      ],
    }));
  }, []);

  const updateCommandRun = useCallback((id: string, updater: (run: CommandRun) => CommandRun) => {
    setState((prev) => ({
      ...prev,
      commandRuns: prev.commandRuns.map((r) =>
        r.id === id ? { ...updater(r), updatedAt: new Date().toISOString() } : r
      ),
    }));
  }, []);

  const deleteCommandRun = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      commandRuns: prev.commandRuns.filter((r) => r.id !== id),
      activeCommandRunId: prev.activeCommandRunId === id ? null : prev.activeCommandRunId,
    }));
    pushToast('Removed command run', 'info');
  }, [pushToast]);

  const setActiveCommandRunId = useCallback((id: string | null) => {
    setState((prev) => ({ ...prev, activeCommandRunId: id }));
  }, []);

  const resetAllWorkspaceData = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setState({
      channels: [],
      projects: [],
      agents: DEFAULT_AGENTS,
      workflows: DEFAULT_WORKFLOWS,
      commandRuns: [],
      activeCommandRunId: null,
      calendar: [],
      assets: [],
      socialDrafts: [],
      settings: DEFAULT_SETTINGS,
      activities: [],
      notifications: [
        {
          id: uid(),
          timestamp: new Date().toISOString(),
          read: false,
          title: 'Workspace Reset',
          message: 'Local workspace data cleared. API keys removed from browser.',
          tone: 'warning',
        },
      ],
    });
    pushToast('Workspace data reset', 'warning');
  }, [pushToast]);

  const value: AppContextValue = {
    ...state,
    activePage,
    setActivePage,
    globalSearch,
    setGlobalSearch,
    toasts,
    pushToast,
    dismissToast,
    addChannel,
    updateChannel,
    deleteChannel,
    addProject,
    updateProject,
    deleteProject,
    updateAgent,
    logAgentRun,
    setWorkflows,
    updateWorkflow,
    addWorkflow,
    deleteWorkflow,
    pendingCommandText,
    setPendingCommandText,
    launchCommand,
    saveCommandRun,
    updateCommandRun,
    deleteCommandRun,
    setActiveCommandRunId,
    addCalendarItem,
    updateCalendarItem,
    deleteCalendarItem,
    addAsset,
    deleteAsset,
    addSocialDraft,
    updateSocialDraft,
    deleteSocialDraft,
    updateSettings,
    setApiKey,
    clearApiKeys,
    markAllNotificationsRead,
    logActivity,
    exportWorkspaceJson,
    importWorkspaceJson,
    resetAllWorkspaceData,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useAppStore() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useAppStore must be used inside AppProvider');
  return ctx;
}

export const PLATFORMS: Platform[] = ['YouTube', 'YouTube Shorts', 'TikTok', 'Facebook', 'Instagram'];
export const PROJECT_STATUSES: ProjectStatus[] = [
  'Idea',
  'Research',
  'Scripting',
  'Production',
  'Editing',
  'Scheduled',
  'Completed',
];
