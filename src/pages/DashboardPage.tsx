import React, { useState } from 'react';
import {
  ArrowRight,
  Bot,
  Clapperboard,
  Compass,
  FileCode2,
  FileText,
  Image as ImageIcon,
  LayoutTemplate,
  Mic,
  Plus,
  Sparkles,
  Terminal,
  Video,
  CheckCircle2,
  Clock,
  AlertCircle,
} from 'lucide-react';
import {
  EmptyState,
  HonestyCallout,
  MagicCard,
  NumberTicker,
  ShimmerButton,
  StatusBadge,
} from '../components/ui/Primitives';
import { getActiveTextProvider } from '../lib/aiClient';
import { useAppStore } from '../store/useAppStore';
import type { PageId } from '../types';

export const DashboardPage: React.FC = () => {
  const {
    settings,
    channels,
    projects,
    assets,
    agents,
    workflows,
    activities,
    setActivePage,
    launchCommand,
  } = useAppStore();
  const [quickCmd, setQuickCmd] = useState('');

  const activeProvider = getActiveTextProvider(settings);
  const configuredKeyCount = Object.values(settings.apiKeys).filter((k) => k?.trim()).length;

  const videoAssets = assets.filter((a) => a.type === 'video-prompt').length;
  const scriptAssets =
    assets.filter((a) => a.type === 'script').length +
    projects.filter((p) => Boolean(p.script || p.content)).length;
  const imageAssets = assets.filter((a) => a.type === 'image' || a.type === 'image-prompt').length;
  const completedSteps = workflows.reduce(
    (sum, wf) => sum + wf.steps.filter((s) => s.status === 'completed').length,
    0
  );
  const activeWorkflows = workflows.filter((wf) =>
    wf.steps.some((s) => s.status === 'running' || s.status === 'waiting-approval')
  ).length;

  const today = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const stats = [
    { label: 'Video Specs', value: videoAssets, hint: 'Prompts & shot lists', tone: 'violet' as const },
    { label: 'Scripts & Plans', value: scriptAssets, hint: 'Local + API generated', tone: 'blue' as const },
    { label: 'Images & Prompts', value: imageAssets, hint: 'Saved in studio', tone: 'violet' as const },
    { label: 'Completed Steps', value: completedSteps, hint: 'Across workflows', tone: 'green' as const },
    { label: 'Connected Keys', value: configuredKeyCount, hint: 'Stored in browser only', tone: 'amber' as const },
    { label: 'Active Flows', value: activeWorkflows, hint: `${workflows.length} templates ready`, tone: 'blue' as const },
  ];

  const quickActions: Array<{ label: string; desc: string; page: PageId; icon: React.FC<{ className?: string }> }> = [
    { label: 'Find a niche', desc: 'Discover angles', page: 'niche', icon: Compass },
    { label: 'Content ideas', desc: 'Research topics', page: 'discovery', icon: Sparkles },
    { label: 'Write a script', desc: 'Hooks & beats', page: 'scripts', icon: FileText },
    { label: 'Generate image', desc: 'Prompts or AI Horde', page: 'images', icon: ImageIcon },
    { label: 'Video generator', desc: 'Scene shot lists', page: 'videos', icon: Video },
    { label: 'Voiceover', desc: 'TTS & ElevenLabs', page: 'voice', icon: Mic },
    { label: 'Thumbnail', desc: 'Canvas exporter', page: 'thumbnails', icon: LayoutTemplate },
    { label: 'Claude Skills', desc: 'EN & Tagalog kits', page: 'templates', icon: FileCode2 },
  ];

  const readyAgents = agents.filter((a) => a.status === 'Ready').length;
  const completedAgents = agents.filter((a) => a.status === 'Completed').length;
  const failedAgents = agents.filter((a) => a.status === 'Failed').length;

  return (
    <div className="space-y-6">
      {/* Hero / Welcome Banner */}
      <MagicCard beam interactive={false} className="p-5 sm:p-7 dot-pattern-bg">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl w-full">
            <p className="text-xs font-medium text-[var(--text-secondary)]">{today}</p>
            <h1 className="mt-1.5 text-2xl sm:text-3xl font-bold tracking-tight aurora-text">
              Welcome back, {settings.displayName}
            </h1>
            <p className="mt-2 text-sm text-[var(--text-secondary)] leading-relaxed">
              Type one command to plan, generate Auto steps, and hand off the rest. Managing{' '}
              <span className="font-semibold text-[var(--text-primary)]">{channels.length}</span>{' '}
              channel(s) and{' '}
              <span className="font-semibold text-[var(--text-primary)]">{projects.length}</span>{' '}
              project(s) in{' '}
              <span className="font-semibold text-[var(--text-primary)]">
                {activeProvider.hasKey ? activeProvider.name : 'local planning mode'}
              </span>
              .
            </p>

            {/* Quick Blueprint Command Bar */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                launchCommand(quickCmd.trim() || '/genesis funny what-if');
              }}
              className="mt-4 flex flex-col sm:flex-row gap-2"
            >
              <div className="relative flex-1">
                <Terminal className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-violet-400" />
                <input
                  value={quickCmd}
                  onChange={(e) => setQuickCmd(e.target.value)}
                  placeholder='Try "/genesis funny what-if" or "Automate everything"'
                  className="input-field pl-9 py-2.5 font-mono text-xs sm:text-sm"
                />
              </div>
              <ShimmerButton type="submit">
                Run Command <ArrowRight className="h-4 w-4" />
              </ShimmerButton>
            </form>

            <div className="mt-3 flex flex-wrap gap-2">
              <ShimmerButton size="sm" variant="secondary" onClick={() => setActivePage('templates')}>
                <FileCode2 className="h-3.5 w-3.5 text-violet-400" />
                Claude Templates (EN / Tagalog)
              </ShimmerButton>
              <ShimmerButton size="sm" variant="secondary" onClick={() => setActivePage('studio')}>
                <Clapperboard className="h-3.5 w-3.5" />
                Content Studio
              </ShimmerButton>
              <ShimmerButton size="sm" variant="secondary" onClick={() => setActivePage('providers')}>
                {activeProvider.hasKey ? 'Manage Free APIs' : 'Connect Free API Key'}
              </ShimmerButton>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5 lg:w-80 shrink-0">
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/80 p-3">
              <p className="text-[10px] uppercase tracking-wider text-[var(--text-muted)]">Agents Ready</p>
              <p className="mt-1 text-xl font-bold text-[var(--text-primary)]">
                <NumberTicker value={readyAgents} />
              </p>
            </div>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/80 p-3">
              <p className="text-[10px] uppercase tracking-wider text-[var(--text-muted)]">Runs Done</p>
              <p className="mt-1 text-xl font-bold text-emerald-400">
                <NumberTicker value={completedAgents} />
              </p>
            </div>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/80 p-3">
              <p className="text-[10px] uppercase tracking-wider text-[var(--text-muted)]">Errors</p>
              <p className="mt-1 text-xl font-bold text-red-400">
                <NumberTicker value={failedAgents} />
              </p>
            </div>
          </div>
        </div>
      </MagicCard>

      {/* Honest Data Banner */}
      <HonestyCallout title="Real Local Metrics Only">
        All counters below reflect your actual saved channels, projects, assets, and workflow steps in this browser. No views, revenue, credits, or completed runs are fabricated.
      </HonestyCallout>

      {/* Performance Overview Bento */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">Performance Overview</h2>
          <button
            onClick={() => setActivePage('analytics')}
            className="text-xs font-medium text-violet-400 hover:underline cursor-pointer"
          >
            View Analytics →
          </button>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
          {stats.map((s) => (
            <MagicCard key={s.label} className="p-4">
              <p className="text-[11px] font-medium text-[var(--text-secondary)] truncate">{s.label}</p>
              <p className="mt-2 text-2xl font-bold text-[var(--text-primary)]">
                <NumberTicker value={s.value} />
              </p>
              <p className="mt-1 text-[10px] text-[var(--text-muted)] truncate">{s.hint}</p>
            </MagicCard>
          ))}
        </div>
      </section>

      {/* Quick Actions */}
      <section>
        <h2 className="mb-3 text-sm font-semibold text-[var(--text-primary)]">Quick Actions</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {quickActions.map((qa) => {
            const Icon = qa.icon;
            return (
              <MagicCard
                key={qa.label}
                onClick={() => setActivePage(qa.page)}
                className="p-3.5 cursor-pointer group"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-500/12 text-violet-400 group-hover:bg-violet-500/20 transition">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[var(--text-primary)] truncate">{qa.label}</p>
                    <p className="text-[11px] text-[var(--text-muted)] truncate">{qa.desc}</p>
                  </div>
                </div>
              </MagicCard>
            );
          })}
        </div>
      </section>

      {/* Recent Projects + Agent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        <MagicCard interactive={false} className="lg:col-span-3 p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">Recent Projects</h2>
              <p className="text-xs text-[var(--text-muted)]">Continue editing your saved content packages</p>
            </div>
            <ShimmerButton size="sm" variant="secondary" onClick={() => setActivePage('studio')}>
              <Plus className="h-3.5 w-3.5" />
              New
            </ShimmerButton>
          </div>
          {projects.length === 0 ? (
            <EmptyState
              icon={<Clapperboard className="h-5 w-5" />}
              title="No projects yet"
              description="Add a channel and generate your first content package in Content Studio."
              action={
                <ShimmerButton size="sm" onClick={() => setActivePage('studio')}>
                  Go to Content Studio
                </ShimmerButton>
              }
            />
          ) : (
            <div className="divide-y divide-[var(--border-subtle)]">
              {projects.slice(0, 6).map((p) => (
                <div key={p.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[var(--text-primary)] truncate">{p.topic}</p>
                    <p className="text-xs text-[var(--text-muted)] truncate">
                      {p.channelName} · {p.platform} · Updated{' '}
                      {new Date(p.updatedAt).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <StatusBadge
                      tone={
                        p.status === 'Completed'
                          ? 'green'
                          : p.status === 'Scheduled'
                            ? 'blue'
                            : 'violet'
                      }
                    >
                      {p.status}
                    </StatusBadge>
                    <ShimmerButton
                      size="sm"
                      variant="ghost"
                      onClick={() => setActivePage('studio')}
                    >
                      Open
                    </ShimmerButton>
                  </div>
                </div>
              ))}
            </div>
          )}
        </MagicCard>

        <MagicCard interactive={false} className="lg:col-span-2 p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">AI Agent & Workspace Activity</h2>
              <p className="text-xs text-[var(--text-muted)]">Real events recorded this session</p>
            </div>
            <button
              onClick={() => setActivePage('agents')}
              className="text-xs text-violet-400 hover:underline cursor-pointer"
            >
              14 Agents →
            </button>
          </div>
          {activities.length === 0 ? (
            <EmptyState
              icon={<Bot className="h-5 w-5" />}
              title="No activity yet"
              description="Run an agent, save a script, or start a workflow to see live execution history here."
            />
          ) : (
            <div className="flex flex-col gap-2.5 max-h-72 overflow-y-auto pr-1">
              {activities.slice(0, 8).map((ev) => (
                <div
                  key={ev.id}
                  className="flex items-start gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/50 p-2.5"
                >
                  <div className="mt-0.5 shrink-0">
                    {ev.category === 'agent' ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                    ) : ev.category === 'system' ? (
                      <AlertCircle className="h-4 w-4 text-blue-400" />
                    ) : (
                      <Clock className="h-4 w-4 text-violet-400" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium text-[var(--text-primary)] truncate">{ev.title}</p>
                    <p className="text-[11px] text-[var(--text-secondary)] truncate">{ev.detail}</p>
                  </div>
                  <span className="text-[10px] text-[var(--text-muted)] shrink-0">
                    {new Date(ev.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              ))}
            </div>
          )}
        </MagicCard>
      </div>

      {/* Marquee of supported free-first ecosystem */}
      <div className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] py-3">
        <div className="marquee-track flex items-center gap-6 px-4 text-xs font-medium text-[var(--text-secondary)]">
          {[
            'Google Gemini Free Tier (BYOK)',
            'Groq Fast Inference (BYOK)',
            'OpenRouter :free Models',
            'Cloudflare Workers AI',
            'AI Horde Community Images',
            'HTML5 Canvas Thumbnail Studio',
            'Web Speech Read-Aloud',
            'ElevenLabs BYOK Audio',
            'SRT Subtitle Generator',
            'Cloudflare Pages Ready',
            'Google Gemini Free Tier (BYOK)',
            'Groq Fast Inference (BYOK)',
            'OpenRouter :free Models',
            'Cloudflare Workers AI',
            'AI Horde Community Images',
            'HTML5 Canvas Thumbnail Studio',
            'Web Speech Read-Aloud',
            'ElevenLabs BYOK Audio',
            'SRT Subtitle Generator',
            'Cloudflare Pages Ready',
          ].map((label, i) => (
            <span key={i} className="inline-flex items-center gap-2 whitespace-nowrap">
              <span className="h-1.5 w-1.5 rounded-full bg-violet-500/70" />
              {label}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
};
