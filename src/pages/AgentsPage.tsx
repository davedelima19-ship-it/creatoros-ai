import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  Bot,
  Compass,
  FileText,
  Image as ImageIcon,
  Layers,
  LayoutTemplate,
  Mic,
  Play,
  Scissors,
  Search,
  Send,
  Settings2,
  TrendingUp,
  Video,
  Workflow,
  Zap,
} from 'lucide-react';
import {
  HonestyCallout,
  MagicCard,
  Modal,
  PageHeader,
  ShimmerButton,
  StatusBadge,
} from '../components/ui/Primitives';
import { generateTextWithFallback, getActiveTextProvider } from '../lib/aiClient';
import { useAppStore } from '../store/useAppStore';
import type { AgentConfig } from '../types';

const ICON_MAP: Record<string, React.FC<{ className?: string }>> = {
  Compass,
  TrendingUp,
  Layers,
  Zap,
  FileText,
  Image: ImageIcon,
  Video,
  Mic,
  Scissors,
  LayoutTemplate,
  Search,
  Send,
  BarChart3,
  Workflow,
};

export const AgentsPage: React.FC = () => {
  const { agents, updateAgent, logAgentRun, settings, pushToast, setActivePage } = useAppStore();
  const [filterCat, setFilterCat] = useState<'all' | AgentConfig['category']>('all');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<AgentConfig | null>(null);
  const [runInput, setRunInput] = useState('');
  const [running, setRunning] = useState(false);
  const [lastOutput, setLastOutput] = useState<{ text: string; mode: string; provider: string } | null>(null);

  const activeProvider = getActiveTextProvider(settings);

  const filtered = useMemo(() => {
    return agents.filter((a) => {
      const catOk = filterCat === 'all' || a.category === filterCat;
      const q = search.trim().toLowerCase();
      const qOk =
        !q ||
        a.name.toLowerCase().includes(q) ||
        a.role.toLowerCase().includes(q) ||
        a.description.toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [agents, filterCat, search]);

  const statusTone = (status: AgentConfig['status']) => {
    switch (status) {
      case 'Ready': return 'blue';
      case 'Completed': return 'green';
      case 'Running': return 'violet';
      case 'Failed': return 'red';
      case 'Waiting for user input': return 'amber';
      default: return 'neutral';
    }
  };

  const handleRunAgent = async (agent: AgentConfig) => {
    if (!runInput.trim()) {
      pushToast('Enter a task or topic for this agent first.', 'warning');
      return;
    }
    setRunning(true);
    setLastOutput(null);
    updateAgent(agent.id, { status: 'Running' });

    const res = await generateTextWithFallback(
      `Agent: ${agent.name} (${agent.role})\nOutput Format: ${agent.outputFormat}\nUser Request:\n${runInput.trim()}`,
      `You are ${agent.name} inside CreatorOS AI. Stay honest: do not invent live trend metrics, views, or statistics. Provide clear, actionable, structured output.`,
      settings,
      () =>
        `${agent.name.toUpperCase()} — LOCAL PLANNING OUTPUT\n` +
        `Role: ${agent.role}\n` +
        `Input: ${runInput.trim()}\n` +
        `Expected Format: ${agent.outputFormat}\n\n` +
        `Suggested Checklist:\n` +
        agent.capabilities.map((c, i) => `${i + 1}. ${c}: apply directly to "${runInput.trim()}".`).join('\n') +
        `\n\nNOTE: No live AI API key is configured. Add a free Gemini, Groq, or OpenRouter key in Settings to run real AI reasoning for this agent.`
    );

    if (res.error) {
      pushToast(`API fallback used: ${res.error}`, 'warning');
    }

    logAgentRun(agent.id, {
      status: res.mode === 'live-api' ? 'Completed' : 'Template',
      mode: res.mode,
      provider: res.providerName,
      summary: `${runInput.trim().slice(0, 60)}`,
    });

    setLastOutput({
      text: res.text,
      mode: res.mode === 'live-api' ? 'Live API Response' : 'Local Template',
      provider: res.providerName,
    });
    setRunning(false);
    pushToast(
      res.mode === 'live-api'
        ? `${agent.name} completed via ${res.providerName}`
        : `${agent.name} generated a local planning checklist`,
      'success'
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Multi-Agent Command"
        title="AI Agent Workspace"
        description="Inspect, configure, and run 14 specialized creator agents. Each agent clearly labels live BYOK API responses versus local planning checklists."
        actions={
          <ShimmerButton variant="secondary" onClick={() => setActivePage('providers')}>
            <Settings2 className="h-4 w-4" />
            {activeProvider.hasKey ? activeProvider.name : 'Connect Free API'}
          </ShimmerButton>
        }
      />

      <HonestyCallout title="Agent Operational Status">
        {activeProvider.hasKey
          ? `Live text execution is enabled through ${activeProvider.name} (your browser-stored BYOK key). Media/publishing agents without official APIs produce structured specs for manual review.`
          : 'No API key is configured yet. Agents operate honestly in local planning-checklist mode until you add a free Gemini, Groq, or OpenRouter key in Settings.'}
      </HonestyCallout>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {(['all', 'research', 'content', 'media', 'distribution', 'automation'] as const).map((cat) => (
            <button
              key={cat}
              onClick={() => setFilterCat(cat)}
              className={`rounded-full px-3 py-1.5 text-xs font-medium capitalize transition cursor-pointer ${
                filterCat === cat
                  ? 'bg-violet-500 text-white'
                  : 'border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[var(--text-muted)]" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter agents..."
            className="input-field pl-8 py-2 text-xs"
          />
        </div>
      </div>

      {/* Grid of 14 agents */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filtered.map((agent) => {
          const Icon = ICON_MAP[agent.iconName] || Bot;
          return (
            <MagicCard key={agent.id} className="p-5 flex flex-col h-full">
              <div className="flex flex-col gap-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500/20 to-blue-500/15 border border-violet-500/25 text-violet-400">
                    <Icon className="h-5 w-5" />
                  </div>
                  <StatusBadge tone={statusTone(agent.status)}>
                    {agent.status === 'Waiting for user input' ? 'Needs Input' : agent.status}
                  </StatusBadge>
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                    {agent.name}
                  </h3>
                  <p className="text-[11px] text-[var(--text-muted)]">{agent.role}</p>
                </div>
              </div>

              <p className="mt-3 text-xs text-[var(--text-secondary)] leading-relaxed flex-1">
                {agent.description}
              </p>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {agent.capabilities.slice(0, 3).map((cap) => (
                  <span
                    key={cap}
                    className="rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-2 py-0.5 text-[10px] text-[var(--text-secondary)]"
                  >
                    {cap}
                  </span>
                ))}
              </div>

              <div className="mt-4 pt-3 border-t border-[var(--border-subtle)] flex items-center justify-between gap-2">
                <span className="text-[10px] text-[var(--text-muted)]">
                  {agent.history.length} run(s) logged
                </span>
                <ShimmerButton
                  size="sm"
                  variant={activeProvider.hasKey ? 'primary' : 'secondary'}
                  onClick={() => {
                    setSelected(agent);
                    setRunInput('');
                    setLastOutput(null);
                  }}
                >
                  <Play className="h-3 w-3" />
                  Open & Run
                </ShimmerButton>
              </div>
            </MagicCard>
          );
        })}
      </div>

      {/* Agent Runner / Config Modal */}
      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.name || ''}
        subtitle={selected ? `${selected.role} · Output: ${selected.outputFormat}` : undefined}
        maxWidth="max-w-2xl"
      >
        {selected && (
          <div className="space-y-4">
            <p className="text-xs text-[var(--text-secondary)]">{selected.description}</p>

            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                Task / Input ({selected.inputPrompt})
              </label>
              <textarea
                rows={4}
                value={runInput}
                onChange={(e) => setRunInput(e.target.value)}
                placeholder="Describe what you want this agent to produce..."
                className="input-field resize-y"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-[11px] text-[var(--text-muted)]">
                <span>Engine:</span>
                <StatusBadge tone={activeProvider.hasKey ? 'green' : 'amber'}>
                  {activeProvider.hasKey ? activeProvider.name : 'Local Template'}
                </StatusBadge>
              </div>
              <ShimmerButton
                disabled={running}
                onClick={() => handleRunAgent(selected)}
              >
                <Play className="h-3.5 w-3.5" />
                {running ? 'Running...' : 'Run Agent'}
              </ShimmerButton>
            </div>

            {lastOutput && (
              <div className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-3.5 space-y-2">
                <div className="flex items-center justify-between">
                  <StatusBadge tone={lastOutput.mode.includes('Live') ? 'green' : 'amber'}>
                    {lastOutput.mode}
                  </StatusBadge>
                  <button
                    onClick={() => {
                      navigator.clipboard?.writeText(lastOutput.text);
                      pushToast('Copied agent output', 'success');
                    }}
                    className="text-xs text-violet-400 hover:underline cursor-pointer"
                  >
                    Copy
                  </button>
                </div>
                <pre className="whitespace-pre-wrap text-xs text-[var(--text-primary)] leading-relaxed max-h-64 overflow-y-auto font-sans">
                  {lastOutput.text}
                </pre>
              </div>
            )}

            <div className="border-t border-[var(--border-subtle)] pt-3">
              <h4 className="text-xs font-semibold text-[var(--text-primary)] mb-2">
                Execution History ({selected.history.length})
              </h4>
              {selected.history.length === 0 ? (
                <p className="text-xs text-[var(--text-muted)]">No runs recorded yet.</p>
              ) : (
                <div className="space-y-1.5 max-h-40 overflow-y-auto">
                  {selected.history.map((h) => (
                    <div
                      key={h.id}
                      className="flex items-center justify-between gap-2 rounded-lg bg-[var(--bg-elevated)]/60 px-2.5 py-2 text-[11px]"
                    >
                      <span className="truncate text-[var(--text-primary)]">{h.summary}</span>
                      <span className="shrink-0 text-[var(--text-muted)]">
                        {h.mode === 'live-api' ? 'API' : 'Template'} ·{' '}
                        {new Date(h.timestamp).toLocaleDateString()}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
