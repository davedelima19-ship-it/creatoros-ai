export type PageId =
  | 'dashboard'
  | 'commands'
  | 'templates'
  | 'agents'
  | 'discovery'
  | 'niche'
  | 'studio'
  | 'scripts'
  | 'images'
  | 'videos'
  | 'voice'
  | 'editor'
  | 'thumbnails'
  | 'social'
  | 'workflows'
  | 'calendar'
  | 'analytics'
  | 'providers'
  | 'settings';

export type Platform = 'YouTube' | 'YouTube Shorts' | 'TikTok' | 'Facebook' | 'Instagram';

export type ProjectStatus =
  | 'Idea'
  | 'Research'
  | 'Scripting'
  | 'Production'
  | 'Editing'
  | 'Scheduled'
  | 'Completed';

export interface Channel {
  id: string;
  name: string;
  niche: string;
  description: string;
  platform: Platform;
  url?: string;
  createdAt: string;
}

export interface Project {
  id: string;
  topic: string;
  channelId?: string;
  channelName: string;
  platform: Platform;
  format: string;
  status: ProjectStatus;
  content: string;
  hook?: string;
  script?: string;
  scenes?: string[];
  thumbnailNote?: string;
  tags?: string[];
  createdAt: string;
  updatedAt: string;
  source?: 'template' | 'ai-api' | 'manual' | 'migrated';
}

export type AgentStatus =
  | 'Idle'
  | 'Ready'
  | 'Running'
  | 'Completed'
  | 'Failed'
  | 'Waiting for user input';

export interface AgentExecutionLog {
  id: string;
  timestamp: string;
  status: 'Completed' | 'Failed' | 'Template';
  mode: 'live-api' | 'local-template';
  provider: string;
  summary: string;
}

export interface AgentConfig {
  id: string;
  name: string;
  role: string;
  description: string;
  iconName: string;
  capabilities: string[];
  status: AgentStatus;
  providerId: string;
  inputPrompt: string;
  outputFormat: string;
  requiresApi: boolean;
  category: 'research' | 'content' | 'media' | 'distribution' | 'automation';
  history: AgentExecutionLog[];
}

export type ProviderCategory =
  | 'text'
  | 'image'
  | 'video'
  | 'voice'
  | 'music'
  | 'editing'
  | 'automation'
  | 'hosting';

export interface AIProvider {
  id: string;
  name: string;
  category: ProviderCategory;
  tier: 'free' | 'freemium' | 'paid' | 'open-source';
  freeTierAvailable: boolean;
  verifiedLimit: string;
  lastVerified: string;
  apiAvailable: boolean;
  browserDirect: boolean;
  integrationStatus: 'ready-byok' | 'manual-link' | 'proxy-required' | 'built-in';
  website: string;
  endpoint?: string;
  defaultModel?: string;
  setupSteps: string;
  notes?: string;
  paidPricingNote?: string;
}

export interface WorkflowStep {
  id: string;
  title: string;
  description: string;
  agentId: string;
  enabled: boolean;
  providerId: string;
  requiresApproval: boolean;
  status: 'pending' | 'running' | 'waiting-approval' | 'completed' | 'failed' | 'skipped';
  output?: string;
}

export interface WorkflowTemplate {
  id: string;
  name: string;
  category: 'YouTube' | 'YouTube Shorts' | 'TikTok Affiliate' | 'Facebook' | 'Educational' | 'Custom';
  description: string;
  mode: 'manual' | 'assisted' | 'automated';
  steps: WorkflowStep[];
  lastRunAt?: string;
  logs: { id: string; timestamp: string; message: string; level: 'info' | 'success' | 'warn' | 'error' }[];
}

export interface CalendarItem {
  id: string;
  title: string;
  platform: Platform;
  date: string; // YYYY-MM-DD
  time?: string;
  status: 'Planned' | 'Draft' | 'Scheduled' | 'Published';
  notes?: string;
  projectId?: string;
}

export interface MediaAsset {
  id: string;
  type: 'script' | 'image-prompt' | 'image' | 'video-prompt' | 'voice' | 'thumbnail';
  title: string;
  content: string;
  meta: Record<string, string>;
  dataUrl?: string;
  mode: 'local-template' | 'live-api' | 'browser-native' | 'canvas-export';
  createdAt: string;
}

export interface SocialDraft {
  id: string;
  platform: Platform;
  title: string;
  caption: string;
  hashtags: string;
  status: 'Draft' | 'Ready to Post' | 'Scheduled (Local)';
  scheduledFor?: string;
  createdAt: string;
}

export interface AppSettings {
  theme: 'dark' | 'light';
  displayName: string;
  creatorHandle: string;
  language: string;
  providerPriority: 'free-first' | 'paid-allowed' | 'custom-only' | 'manual';
  confirmPaidActions: boolean;
  notificationsEnabled: boolean;
  defaultTextProvider: string;
  customEndpoint: string;
  customModel: string;
  apiKeys: Record<string, string>;
}

export interface ActivityEvent {
  id: string;
  timestamp: string;
  category: 'project' | 'agent' | 'workflow' | 'media' | 'calendar' | 'system';
  title: string;
  detail: string;
}

export interface NotificationItem {
  id: string;
  timestamp: string;
  read: boolean;
  title: string;
  message: string;
  tone: 'info' | 'success' | 'warning';
}

export interface ToastMessage {
  id: string;
  message: string;
  tone: 'success' | 'error' | 'info' | 'warning';
}

/* ---------- Blueprint Command Center ---------- */
export type CommandName =
  | 'create'
  | 'execute'
  | 'automate'
  | 'launch'
  | 'orchestrate'
  | 'genesis';

export type CommandStepKind = 'auto' | 'handoff' | 'review';

export type HandoffToolId =
  | 'google-flow'
  | 'chatgpt-free'
  | 'claude-free'
  | 'elevenlabs'
  | 'capcut';

export type CommandStepStatus =
  | 'pending'
  | 'running'
  | 'waiting-handoff'
  | 'paused-limit'
  | 'waiting-review'
  | 'completed'
  | 'failed'
  | 'skipped';

export interface CommandRunStep {
  id: string;
  title: string;
  description: string;
  kind: CommandStepKind;
  agentId: string;
  toolLabel: string;
  handoffToolId?: HandoffToolId;
  promptTemplate: string;
  status: CommandStepStatus;
  output?: string;
  outputMode?: 'live-api' | 'local-template' | 'handoff-return' | 'manual';
  uploadedFileName?: string;
  uploadedPreviewUrl?: string;
  errorMessage?: string;
  completedAt?: string;
}

export interface CommandRun {
  id: string;
  rawInput: string;
  command: CommandName;
  subject: string;
  subType?: string;
  status: 'ready' | 'running' | 'paused' | 'waiting-handoff' | 'completed';
  pauseReason?: string;
  steps: CommandRunStep[];
  createdAt: string;
  updatedAt: string;
}

