import React, { useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Download,
  Pause,
  Play,
  Plus,
  RotateCcw,
  ShieldCheck,
  Trash2,
  Upload,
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
import type { WorkflowStep, WorkflowTemplate } from '../types';

export const WorkflowsPage: React.FC = () => {
  const { workflows, updateWorkflow, addWorkflow, deleteWorkflow, settings, pushToast, logActivity } = useAppStore();
  const [selectedId, setSelectedId] = useState(workflows[0]?.id || '');
  const [topic, setTopic] = useState('');
  const [running, setRunning] = useState(false);
  const pausedRef = useRef(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');

  const active = workflows.find((w) => w.id === selectedId) || workflows[0];
  const activeProvider = getActiveTextProvider(settings);

  const appendLog = (wfId: string, message: string, level: 'info' | 'success' | 'warn' | 'error') => {
    updateWorkflow(wfId, (wf) => ({
      ...wf,
      logs: [
        { id: `${Date.now()}-${Math.random()}`, timestamp: new Date().toISOString(), message, level },
        ...wf.logs.slice(0, 49),
      ],
    }));
  };

  const toggleStep = (stepId: string) => {
    if (!active) return;
    updateWorkflow(active.id, (wf) => ({
      ...wf,
      steps: wf.steps.map((s) => (s.id === stepId ? { ...s, enabled: !s.enabled } : s)),
    }));
  };

  const moveStep = (idx: number, dir: -1 | 1) => {
    if (!active) return;
    const next = [...active.steps];
    const target = idx + dir;
    if (target < 0 || target >= next.length) return;
    [next[idx], next[target]] = [next[target], next[idx]];
    updateWorkflow(active.id, (wf) => ({ ...wf, steps: next }));
  };

  const resetWorkflow = () => {
    if (!active) return;
    pausedRef.current = true;
    setRunning(false);
    updateWorkflow(active.id, (wf) => ({
      ...wf,
      steps: wf.steps.map((s) => ({ ...s, status: 'pending', output: undefined })),
    }));
    appendLog(active.id, 'Workflow reset to pending state.', 'info');
  };

  const runFromNextStep = async (overrideApproveStepId?: string) => {
    if (!active) return;
    if (!topic.trim()) {
      pushToast('Enter a workflow topic first so each step has real context.', 'warning');
      return;
    }

    pausedRef.current = false;
    setRunning(true);
    updateWorkflow(active.id, (wf) => ({ ...wf, lastRunAt: new Date().toISOString() }));

    let stepList: WorkflowStep[] = active.steps.map((s) =>
      s.id === overrideApproveStepId ? { ...s, status: 'completed' } : s
    );

    if (overrideApproveStepId) {
      updateWorkflow(active.id, (wf) => ({ ...wf, steps: stepList }));
      appendLog(active.id, `User approved checkpoint step.`, 'success');
    }

    for (let i = 0; i < stepList.length; i++) {
      if (pausedRef.current) {
        appendLog(active.id, 'Execution paused by user.', 'warn');
        break;
      }

      const step = stepList[i];
      if (!step.enabled) {
        stepList = stepList.map((s) => (s.id === step.id ? { ...s, status: 'skipped' } : s));
        updateWorkflow(active.id, (wf) => ({ ...wf, steps: stepList }));
        continue;
      }

      if (step.status === 'completed' || step.status === 'skipped') continue;

      if (step.requiresApproval && step.status !== 'waiting-approval' && active.mode !== 'manual') {
        stepList = stepList.map((s) => (s.id === step.id ? { ...s, status: 'waiting-approval' } : s));
        updateWorkflow(active.id, (wf) => ({ ...wf, steps: stepList }));
        appendLog(active.id, `Paused at approval gate: "${step.title}".`, 'warn');
        setRunning(false);
        pushToast(`Approval needed: ${step.title}`, 'warning');
        return;
      }

      stepList = stepList.map((s) => (s.id === step.id ? { ...s, status: 'running' } : s));
      updateWorkflow(active.id, (wf) => ({ ...wf, steps: stepList }));
      appendLog(active.id, `Running step: ${step.title}...`, 'info');

      const res = await generateTextWithFallback(
        `Workflow: ${active.name}\nStep: ${step.title}\nDescription: ${step.description}\nTopic: ${topic.trim()}\nProvide a crisp, actionable deliverable for this step only.`,
        'You are a workflow step executor inside CreatorOS AI. Be honest and concise; do not fabricate stats.',
        settings,
        () =>
          `[${step.title}] Local checklist for "${topic.trim()}":\n• Goal: ${step.description}\n• Next action: complete or verify this step manually, or add a free API key in Settings for live AI drafting.`
      );

      if (res.error) {
        stepList = stepList.map((s) =>
          s.id === step.id ? { ...s, status: 'failed', output: `Error: ${res.error}` } : s
        );
        updateWorkflow(active.id, (wf) => ({ ...wf, steps: stepList }));
        appendLog(active.id, `Failed step "${step.title}": ${res.error}`, 'error');
        setRunning(false);
        return;
      }

      stepList = stepList.map((s) =>
        s.id === step.id ? { ...s, status: 'completed', output: res.text } : s
      );
      updateWorkflow(active.id, (wf) => ({ ...wf, steps: stepList }));
      appendLog(
        active.id,
        `Completed "${step.title}" via ${res.mode === 'live-api' ? res.providerName : 'local checklist'}.`,
        'success'
      );

      // In manual mode, stop after each step so user reviews
      if (active.mode === 'manual') {
        setRunning(false);
        return;
      }
    }

    setRunning(false);
    logActivity('workflow', active.name, `Finished run for "${topic.trim()}"`);
    pushToast('Workflow execution stopped / completed.', 'success');
  };

  const handleCreateCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    addWorkflow({
      name: newName.trim(),
      category: 'Custom',
      description: newDesc.trim() || 'Custom creator automation pipeline.',
      mode: 'assisted',
      steps: [
        { id: `cs-${Date.now()}-1`, title: 'Topic & Research', description: 'Validate angle and key facts.', agentId: 'trend-research', enabled: true, providerId: 'gemini', requiresApproval: false, status: 'pending' },
        { id: `cs-${Date.now()}-2`, title: 'Draft Script', description: 'Create spoken script and hook.', agentId: 'scriptwriting', enabled: true, providerId: 'gemini', requiresApproval: true, status: 'pending' },
        { id: `cs-${Date.now()}-3`, title: 'Visual & Publish Prep', description: 'Prepare visuals, captions, and schedule.', agentId: 'publishing-assistant', enabled: true, providerId: 'manual-publish', requiresApproval: false, status: 'pending' },
      ],
    });
    setNewName('');
    setNewDesc('');
    setCreateOpen(false);
  };

  const handleExportWorkflow = () => {
    if (!active) return;
    const payload = {
      name: active.name,
      category: active.category,
      description: active.description,
      mode: active.mode,
      steps: active.steps.map((s) => ({
        title: s.title,
        description: s.description,
        agentId: s.agentId,
        enabled: s.enabled,
        providerId: s.providerId,
        requiresApproval: s.requiresApproval,
      })),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${active.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.workflow.json`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast(`Exported "${active.name}"`, 'success');
  };

  const handleImportWorkflow = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || '{}')) as Partial<WorkflowTemplate>;
        if (!parsed.name || !Array.isArray(parsed.steps) || parsed.steps.length === 0) {
          pushToast('Invalid workflow JSON (needs name and steps array).', 'error');
          return;
        }
        addWorkflow({
          name: String(parsed.name).slice(0, 80),
          category: 'Custom',
          description: String(parsed.description || 'Imported custom workflow template.'),
          mode: parsed.mode === 'manual' || parsed.mode === 'automated' ? parsed.mode : 'assisted',
          steps: parsed.steps.map((s, idx) => ({
            id: `imp-${Date.now()}-${idx}`,
            title: String(s.title || `Step ${idx + 1}`),
            description: String(s.description || ''),
            agentId: String(s.agentId || 'workflow-manager'),
            enabled: s.enabled !== false,
            providerId: String(s.providerId || 'gemini'),
            requiresApproval: Boolean(s.requiresApproval),
            status: 'pending',
          })),
        });
      } catch {
        pushToast('Could not parse workflow JSON file.', 'error');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const statusTone = (s: WorkflowStep['status']) => {
    switch (s) {
      case 'completed': return 'green';
      case 'running': return 'violet';
      case 'waiting-approval': return 'amber';
      case 'failed': return 'red';
      case 'skipped': return 'neutral';
      default: return 'blue';
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Pipeline Orchestration"
        title="Smart Automation Workflows"
        description="Run, pause, reorder, and customize multi-step creator pipelines with approval checkpoints and real execution logs."
        actions={
          <div className="flex flex-wrap gap-2">
            {active && (
              <ShimmerButton size="sm" variant="secondary" onClick={handleExportWorkflow}>
                <Download className="h-3.5 w-3.5" /> Export
              </ShimmerButton>
            )}
            <label className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] cursor-pointer hover:border-violet-500/45">
              <Upload className="h-3.5 w-3.5" /> Import
              <input type="file" accept="application/json" onChange={handleImportWorkflow} className="hidden" />
            </label>
            <ShimmerButton size="sm" onClick={() => setCreateOpen(true)}>
              <Plus className="h-3.5 w-3.5" /> New Template
            </ShimmerButton>
          </div>
        }
      />

      <HonestyCallout title="Real Execution Mode">
        {activeProvider.hasKey
          ? `Steps execute live through ${activeProvider.name} and pause cleanly at approval gates.`
          : 'Without an API key, steps generate honest local planning checklists (no fake automation claimed). Add a free Gemini/Groq/OpenRouter key in Settings to run live AI steps.'}
      </HonestyCallout>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-5">
        {/* Template Sidebar */}
        <div className="space-y-2.5">
          {workflows.map((wf) => {
            const done = wf.steps.filter((s) => s.status === 'completed').length;
            const total = wf.steps.filter((s) => s.enabled).length;
            const isActive = active?.id === wf.id;
            return (
              <MagicCard
                key={wf.id}
                onClick={() => !running && setSelectedId(wf.id)}
                className={`p-3.5 cursor-pointer ${isActive ? 'border-violet-500/50 bg-violet-500/8' : ''}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-xs font-semibold text-[var(--text-primary)]">{wf.name}</p>
                  {wf.category === 'Custom' && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteWorkflow(wf.id);
                      }}
                      className="text-red-400 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
                <p className="mt-1 text-[11px] text-[var(--text-muted)] line-clamp-2">{wf.description}</p>
                <div className="mt-2 flex items-center justify-between">
                  <StatusBadge tone="violet">{wf.category}</StatusBadge>
                  <span className="text-[10px] text-[var(--text-secondary)]">
                    {done}/{total} done
                  </span>
                </div>
              </MagicCard>
            );
          })}
        </div>

        {/* Active Workflow Canvas */}
        {active && (
          <div className="lg:col-span-3 space-y-4">
            <MagicCard interactive={false} className="p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold">{active.name}</h2>
                  <p className="text-xs text-[var(--text-secondary)]">{active.description}</p>
                </div>
                <select
                  value={active.mode}
                  onChange={(e) =>
                    updateWorkflow(active.id, (wf) => ({
                      ...wf,
                      mode: e.target.value as WorkflowTemplate['mode'],
                    }))
                  }
                  className="input-field w-auto text-xs py-1.5"
                >
                  <option value="manual">Manual (1 step/click)</option>
                  <option value="assisted">Assisted (approval gates)</option>
                  <option value="automated">Automated (continuous)</option>
                </select>
              </div>

              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="Enter video topic / product for this workflow run..."
                  className="input-field flex-1"
                />
                <div className="flex gap-2">
                  {!running ? (
                    <ShimmerButton onClick={() => runFromNextStep()}>
                      <Play className="h-4 w-4" /> Run
                    </ShimmerButton>
                  ) : (
                    <ShimmerButton
                      variant="danger"
                      onClick={() => {
                        pausedRef.current = true;
                        setRunning(false);
                      }}
                    >
                      <Pause className="h-4 w-4" /> Pause
                    </ShimmerButton>
                  )}
                  <ShimmerButton variant="secondary" onClick={resetWorkflow} title="Reset steps">
                    <RotateCcw className="h-4 w-4" />
                  </ShimmerButton>
                </div>
              </div>

              {/* Steps with Animated Beam Connectors */}
              <div className="relative space-y-0">
                {active.steps.map((step, idx) => (
                  <div key={step.id} className="relative">
                    {idx > 0 && (
                      <div className="flex justify-center h-5">
                        <svg width="4" height="20" viewBox="0 0 4 20" aria-hidden="true">
                          <line
                            x1="2"
                            y1="0"
                            x2="2"
                            y2="20"
                            stroke={step.status === 'completed' || step.status === 'running' ? '#8B5CF6' : 'rgba(113,113,122,0.4)'}
                            strokeWidth="2"
                            className={step.status === 'running' ? 'beam-connector' : ''}
                          />
                        </svg>
                      </div>
                    )}
                    <div
                      className={`rounded-xl border p-3.5 transition ${
                        step.enabled
                          ? 'border-[var(--border-subtle)] bg-[var(--bg-elevated)]/65'
                          : 'border-dashed border-[var(--border-subtle)] opacity-55'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="flex items-start gap-3 min-w-0">
                          <input
                            type="checkbox"
                            checked={step.enabled}
                            onChange={() => toggleStep(step.id)}
                            className="mt-1 accent-violet-500 h-4 w-4 cursor-pointer"
                            aria-label={`Enable ${step.title}`}
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-xs font-mono text-violet-400">
                                {String(idx + 1).padStart(2, '0')}
                              </span>
                              <p className="text-sm font-semibold text-[var(--text-primary)]">{step.title}</p>
                              <StatusBadge tone={statusTone(step.status)}>{step.status}</StatusBadge>
                              {step.requiresApproval && (
                                <span className="inline-flex items-center gap-1 text-[10px] text-amber-400">
                                  <ShieldCheck className="h-3 w-3" /> Approval
                                </span>
                              )}
                            </div>
                            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">{step.description}</p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          {step.status === 'waiting-approval' && (
                            <ShimmerButton
                              size="sm"
                              onClick={() => runFromNextStep(step.id)}
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" /> Approve & Continue
                            </ShimmerButton>
                          )}
                          {step.status === 'failed' && (
                            <ShimmerButton
                              size="sm"
                              variant="secondary"
                              onClick={() => {
                                updateWorkflow(active.id, (wf) => ({
                                  ...wf,
                                  steps: wf.steps.map((s) => (s.id === step.id ? { ...s, status: 'pending' } : s)),
                                }));
                                runFromNextStep();
                              }}
                            >
                              Retry
                            </ShimmerButton>
                          )}
                          <button
                            onClick={() => moveStep(idx, -1)}
                            className="p-1.5 rounded-lg hover:bg-[var(--bg-card)] cursor-pointer"
                            aria-label="Move up"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => moveStep(idx, 1)}
                            className="p-1.5 rounded-lg hover:bg-[var(--bg-card)] cursor-pointer"
                            aria-label="Move down"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      {step.output && (
                        <pre className="mt-2.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)]/60 p-2.5 text-[11px] text-[var(--text-secondary)] whitespace-pre-wrap font-sans max-h-40 overflow-y-auto">
                          {step.output}
                        </pre>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </MagicCard>

            {/* Execution Logs */}
            <MagicCard interactive={false} className="p-4">
              <h3 className="text-xs font-semibold mb-2">Execution Logs ({active.logs.length})</h3>
              {active.logs.length === 0 ? (
                <p className="text-xs text-[var(--text-muted)]">No logs yet. Enter a topic and run this workflow.</p>
              ) : (
                <div className="space-y-1 max-h-40 overflow-y-auto font-mono text-[11px]">
                  {active.logs.map((l) => (
                    <div key={l.id} className="flex gap-2">
                      <span className="text-[var(--text-muted)] shrink-0">
                        {new Date(l.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                      </span>
                      <span
                        className={
                          l.level === 'error'
                            ? 'text-red-400'
                            : l.level === 'warn'
                              ? 'text-amber-400'
                              : l.level === 'success'
                                ? 'text-emerald-400'
                                : 'text-[var(--text-secondary)]'
                        }
                      >
                        {l.message}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </MagicCard>
          </div>
        )}
      </div>

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Create Workflow Template">
        <form onSubmit={handleCreateCustom} className="space-y-3">
          <input
            required
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Template name..."
            className="input-field"
          />
          <textarea
            rows={3}
            value={newDesc}
            onChange={(e) => setNewDesc(e.target.value)}
            placeholder="Description..."
            className="input-field"
          />
          <div className="flex justify-end gap-2">
            <ShimmerButton type="button" variant="secondary" onClick={() => setCreateOpen(false)}>Cancel</ShimmerButton>
            <ShimmerButton type="submit">Create</ShimmerButton>
          </div>
        </form>
      </Modal>
    </div>
  );
};
