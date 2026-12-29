import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  ExternalLink,
  Hand,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  Save,
  Sparkles,
  Terminal,
  Trash2,
  Upload,
  Zap,
  ShieldCheck,
  AlertTriangle,
} from 'lucide-react';
import {
  HonestyCallout,
  MagicCard,
  PageHeader,
  ShimmerButton,
  StatusBadge,
} from '../components/ui/Primitives';
import { HANDOFF_TOOLS } from '../data/handoffTools';
import {
  checkAiHordeJob,
  generateTextWithFallback,
  getActiveTextProvider,
  submitAiHordeImage,
} from '../lib/aiClient';
import {
  COMMAND_EXAMPLES,
  buildCommandRun,
  parseCommand,
} from '../lib/commandParser';
import { useAppStore } from '../store/useAppStore';
import type {
  CommandRun,
  CommandRunStep,
  HandoffToolId,
} from '../types';

const RATE_LIMIT_RE = /(429|rate.?limit|quota|exceeded|insufficient|credit)/i;

const TOOL_OPTIONS: Array<{ value: string; label: string; kind: CommandRunStep['kind']; handoffToolId?: HandoffToolId }> = [
  { value: 'auto-text', label: 'Gemini / Workers AI (Auto)', kind: 'auto' },
  { value: 'auto-image', label: 'AI Horde Image (Auto Free)', kind: 'auto', handoffToolId: 'google-flow' },
  { value: 'handoff-google-flow', label: 'Google Flow (Handoff)', kind: 'handoff', handoffToolId: 'google-flow' },
  { value: 'handoff-chatgpt-free', label: 'ChatGPT Free (Handoff)', kind: 'handoff', handoffToolId: 'chatgpt-free' },
  { value: 'handoff-claude-free', label: 'Claude Free (Handoff)', kind: 'handoff', handoffToolId: 'claude-free' },
  { value: 'handoff-elevenlabs', label: 'ElevenLabs (Handoff)', kind: 'handoff', handoffToolId: 'elevenlabs' },
  { value: 'handoff-capcut', label: 'CapCut (Handoff)', kind: 'handoff', handoffToolId: 'capcut' },
  { value: 'review-you', label: 'You (Review / Approval)', kind: 'review' },
];

export const CommandCenterPage: React.FC = () => {
  const {
    workflows,
    commandRuns,
    activeCommandRunId,
    setActiveCommandRunId,
    saveCommandRun,
    updateCommandRun,
    deleteCommandRun,
    pendingCommandText,
    setPendingCommandText,
    addWorkflow,
    addChannel,
    addProject,
    addCalendarItem,
    addAsset,
    channels,
    settings,
    pushToast,
    logAgentRun,
  } = useAppStore();

  const [commandInput, setCommandInput] = useState('');
  const [executing, setExecuting] = useState(false);
  const pausedRef = useRef(false);
  const pollRef = useRef<number | null>(null);
  const [handoffDrafts, setHandoffDrafts] = useState<Record<string, string>>({});

  const activeProvider = getActiveTextProvider(settings);
  const activeRun = useMemo(
    () => commandRuns.find((r) => r.id === activeCommandRunId) || commandRuns[0] || null,
    [commandRuns, activeCommandRunId]
  );

  const previewParsed = useMemo(
    () => parseCommand(commandInput, workflows),
    [commandInput, workflows]
  );

  // Pick up command launched from Dashboard Command Bar
  useEffect(() => {
    if (pendingCommandText.trim()) {
      const incoming = pendingCommandText.trim();
      setCommandInput(incoming);
      setPendingCommandText('');
      const parsed = parseCommand(incoming, workflows);
      if (parsed) {
        const run = buildCommandRun(parsed);
        saveCommandRun(run);
        pushToast(`Planned /${run.command} (${run.steps.length} steps)`, 'success');
      }
    }
  }, [pendingCommandText, setPendingCommandText, workflows, saveCommandRun, pushToast]);

  useEffect(() => {
    return () => {
      if (pollRef.current) window.clearInterval(pollRef.current);
    };
  }, []);

  const planFromInput = (rawText?: string) => {
    const text = (rawText ?? commandInput).trim();
    const parsed = parseCommand(text, workflows);
    if (!parsed) {
      pushToast('Type a command like /genesis funny what-if', 'warning');
      return null;
    }
    const run = buildCommandRun(parsed);
    saveCommandRun(run);
    pushToast(`Planned /${run.command} — ${run.steps.length} step(s) saved`, 'success');
    return run;
  };

  const patchStep = (
    runId: string,
    stepId: string,
    patch: Partial<CommandRunStep>,
    runStatus?: CommandRun['status'],
    pauseReason?: string
  ) => {
    updateCommandRun(runId, (r) => ({
      ...r,
      status: runStatus ?? r.status,
      pauseReason: pauseReason !== undefined ? pauseReason : r.pauseReason,
      steps: r.steps.map((s) => (s.id === stepId ? { ...s, ...patch } : s)),
    }));
  };

  const runImageStep = (run: CommandRun, step: CommandRunStep): Promise<'completed' | 'paused-limit' | 'failed'> => {
    return new Promise((resolve) => {
      let finished = false;
      const done = (status: 'completed' | 'paused-limit' | 'failed') => {
        if (finished) return;
        finished = true;
        if (pollRef.current) {
          window.clearInterval(pollRef.current);
          pollRef.current = null;
        }
        resolve(status);
      };

      submitAiHordeImage(
        step.promptTemplate,
        'blurry, watermark, distorted text, low quality',
        384,
        640,
        settings.apiKeys['ai-horde']
      )
        .then((jobId) => {
          patchStep(run.id, step.id, {
            output: `Queued on free AI Horde (job ${jobId.slice(0, 8)}...) — waiting for community GPU worker...`,
            outputMode: 'live-api',
          });

          let checks = 0;
          pollRef.current = window.setInterval(async () => {
            checks++;
            if (pausedRef.current) {
              patchStep(
                run.id,
                step.id,
                { status: 'pending', errorMessage: 'Paused by user while queued.' },
                'paused',
                'Paused by user'
              );
              done('failed');
              return;
            }
            if (checks > 24) {
              patchStep(
                run.id,
                step.id,
                {
                  status: 'waiting-handoff',
                  kind: 'handoff',
                  handoffToolId: 'google-flow',
                  errorMessage: 'Free queue took too long. Switched to Google Flow handoff card (never switches to paid).',
                },
                'waiting-handoff'
              );
              done('paused-limit');
              return;
            }
            try {
              const st = await checkAiHordeJob(jobId);
              if (st.faulted) {
                patchStep(
                  run.id,
                  step.id,
                  {
                    status: 'waiting-handoff',
                    errorMessage: 'AI Horde worker faulted. Use the Google Flow handoff below or retry.',
                  },
                  'waiting-handoff'
                );
                done('failed');
                return;
              }
              if (!st.done) {
                patchStep(run.id, step.id, {
                  output: `AI Horde free queue #${st.queuePosition} · Est. wait ~${st.waitTime}s...`,
                });
                return;
              }
              if (st.imageUrl) {
                patchStep(run.id, step.id, {
                  status: 'completed',
                  output: `Generated scene image via free AI Horde.`,
                  outputMode: 'live-api',
                  uploadedPreviewUrl: st.imageUrl,
                  completedAt: new Date().toISOString(),
                });
                addAsset({
                  type: 'image',
                  title: `${run.subject} (scene)`,
                  content: step.promptTemplate,
                  meta: { source: 'Command Center', command: `/${run.command}`, provider: 'AI Horde' },
                  dataUrl: st.imageUrl,
                  mode: 'live-api',
                });
                logAgentRun('image-generation', {
                  status: 'Completed',
                  mode: 'live-api',
                  provider: 'AI Horde',
                  summary: `/${run.command}: ${run.subject.slice(0, 40)}`,
                });
                done('completed');
              } else {
                patchStep(run.id, step.id, {
                  status: 'waiting-handoff',
                  errorMessage: 'No image returned. Use Google Flow handoff below.',
                });
                done('failed');
              }
            } catch (err) {
              const msg = err instanceof Error ? err.message : 'Image check error';
              patchStep(
                run.id,
                step.id,
                { status: 'waiting-handoff', errorMessage: msg },
                'waiting-handoff'
              );
              done('failed');
            }
          }, 5000);
        })
        .catch((err) => {
          const msg = err instanceof Error ? err.message : 'AI Horde request failed';
          const isLimit = RATE_LIMIT_RE.test(msg);
          patchStep(
            run.id,
            step.id,
            {
              status: isLimit ? 'paused-limit' : 'waiting-handoff',
              errorMessage: msg,
            },
            isLimit ? 'paused' : 'waiting-handoff',
            isLimit ? 'Free image limit reached. Resume after reset or use Google Flow handoff.' : undefined
          );
          done(isLimit ? 'paused-limit' : 'failed');
        });
    });
  };

  const executeRun = async (runToExecute?: CommandRun) => {
    const run = runToExecute || activeRun;
    if (!run) return;

    pausedRef.current = false;
    setExecuting(true);
    updateCommandRun(run.id, (r) => ({ ...r, status: 'running', pauseReason: undefined }));

    // /launch helper: create channel folder + starter calendar item once
    if (run.command === 'launch' && run.steps[0]?.status === 'pending') {
      const exists = channels.some((c) => c.name.toLowerCase() === run.subject.toLowerCase());
      if (!exists) {
        addChannel({
          name: run.subject,
          platform: 'YouTube',
          niche: 'Launched via /launch command',
          description: `Workspace project created from "${run.rawInput}".`,
        });
      }
      addCalendarItem({
        title: `Launch episode #1: ${run.subject}`,
        platform: 'YouTube',
        date: new Date().toISOString().slice(0, 10),
        status: 'Planned',
        notes: `Created automatically by ${run.rawInput}`,
      });
    }

    let previousOutput = '';
    for (const step of run.steps) {
      if (pausedRef.current) {
        updateCommandRun(run.id, (r) => ({ ...r, status: 'paused', pauseReason: 'Paused by user' }));
        setExecuting(false);
        return;
      }

      if (step.status === 'completed' || step.status === 'skipped') {
        if (step.output) previousOutput = `${previousOutput}\n\n[${step.title}]\n${step.output}`.slice(-4000);
        continue;
      }

      if (step.kind === 'handoff') {
        patchStep(run.id, step.id, { status: 'waiting-handoff' }, 'waiting-handoff');
        pushToast(`Handoff ready: tap Copy & Open for ${step.toolLabel}`, 'info');
        setExecuting(false);
        return;
      }

      if (step.kind === 'review') {
        patchStep(run.id, step.id, { status: 'waiting-review' }, 'waiting-handoff');
        pushToast(`Review needed: ${step.title}`, 'warning');
        setExecuting(false);
        return;
      }

      // AUTO STEP
      patchStep(run.id, step.id, { status: 'running', errorMessage: undefined }, 'running');

      const isImageAuto =
        step.toolLabel.toLowerCase().includes('ai horde') ||
        step.toolLabel.toLowerCase().includes('image (auto');

      if (isImageAuto) {
        const imgResult = await runImageStep(run, step);
        if (imgResult !== 'completed') {
          setExecuting(false);
          return;
        }
        continue;
      }

      const fullPrompt = previousOutput
        ? `${step.promptTemplate}\n\nPrevious step context:\n${previousOutput.slice(-2200)}`
        : step.promptTemplate;

      const res = await generateTextWithFallback(
        fullPrompt,
        'You are the CreatorOS AI automation engine. Produce concise, copy-ready, mobile-friendly outputs. Never invent live stats, views, or trend rankings.',
        settings,
        () =>
          `[${step.title}] — LOCAL PLANNING OUTPUT\n` +
          `Command: ${run.rawInput}\n` +
          `Topic: ${run.subject}\n\n` +
          `Ready-to-use prompt / draft:\n${step.promptTemplate}\n\n` +
          `Tip: Add a free Gemini, Groq, or OpenRouter key in Settings (or attach your Cloudflare Workers AI proxy URL) so Auto steps write full custom AI outputs automatically.`
      );

      // Pause cleanly if a free API limit is reached (never auto-switch to paid)
      if (res.error && RATE_LIMIT_RE.test(res.error)) {
        patchStep(
          run.id,
          step.id,
          {
            status: 'paused-limit',
            errorMessage: `Free limit reached (${res.error}). Workflow paused cleanly — resume after quota reset. CreatorOS never switches to paid services on its own.`,
          },
          'paused',
          'Free API limit reached — resume after reset'
        );
        pushToast('Free limit reached — workflow paused safely.', 'warning');
        setExecuting(false);
        return;
      }

      patchStep(run.id, step.id, {
        status: 'completed',
        output: res.text,
        outputMode: res.mode,
        errorMessage: res.error,
        completedAt: new Date().toISOString(),
      });

      previousOutput = `${previousOutput}\n\n[${step.title}]\n${res.text}`.slice(-4000);

      logAgentRun(step.agentId, {
        status: res.mode === 'live-api' ? 'Completed' : 'Template',
        mode: res.mode,
        provider: res.providerName,
        summary: `/${run.command}: ${step.title}`,
      });
    }

    updateCommandRun(run.id, (r) => ({ ...r, status: 'completed', pauseReason: undefined }));

    // Save final result to Production Queue automatically
    if (run.command === 'genesis' || run.command === 'create' || run.command === 'launch') {
      addProject({
        topic: `${run.subject} (/${run.command})`,
        channelName: channels[0]?.name || 'General Workspace',
        platform: 'YouTube Shorts',
        format: `/${run.command} Blueprint`,
        status: 'Idea',
        content: previousOutput || run.rawInput,
        source: activeProvider.hasKey ? 'ai-api' : 'template',
      });
    }

    pushToast(`Finished /${run.command} — all progress saved!`, 'success');
    setExecuting(false);
  };

  const handleCompleteHandoff = (run: CommandRun, step: CommandRunStep) => {
    const pasted = (handoffDrafts[step.id] || '').trim();
    patchStep(run.id, step.id, {
      status: 'completed',
      output:
        pasted ||
        step.output ||
        (step.uploadedFileName
          ? `Returned file: ${step.uploadedFileName}`
          : 'Completed manually by creator.'),
      outputMode: 'handoff-return',
      completedAt: new Date().toISOString(),
    });
    pushToast(`Saved "${step.title}" — ready to continue!`, 'success');

    // Compute updated run so executeRun immediately advances past this step
    const nextRun: CommandRun = {
      ...run,
      status: 'ready',
      steps: run.steps.map((s) =>
        s.id === step.id
          ? {
              ...s,
              status: 'completed',
              output:
                pasted ||
                s.output ||
                (s.uploadedFileName ? `Returned file: ${s.uploadedFileName}` : 'Completed manually.'),
              outputMode: 'handoff-return',
              completedAt: new Date().toISOString(),
            }
          : s
      ),
    };
    void executeRun(nextRun);
  };

  const handleUploadBack = (run: CommandRun, step: CommandRunStep, file?: File) => {
    if (!file) return;
    const isMedia = file.type.startsWith('image/') || file.type.startsWith('video/') || file.type.startsWith('audio/');
    if (file.type.startsWith('text/') || file.name.endsWith('.md') || file.name.endsWith('.txt')) {
      const reader = new FileReader();
      reader.onload = () => {
        const text = String(reader.result || '');
        setHandoffDrafts((d) => ({ ...d, [step.id]: text }));
        patchStep(run.id, step.id, {
          uploadedFileName: file.name,
          output: text,
          outputMode: 'handoff-return',
        });
        pushToast(`Loaded text from ${file.name}`, 'success');
      };
      reader.readAsText(file);
      return;
    }

    const previewUrl = isMedia ? URL.createObjectURL(file) : undefined;
    patchStep(run.id, step.id, {
      uploadedFileName: file.name,
      uploadedPreviewUrl: previewUrl,
      output: `Uploaded back: ${file.name} (${Math.round(file.size / 1024)} KB)`,
      outputMode: 'handoff-return',
    });
    pushToast(`Attached "${file.name}" to step`, 'success');
  };

  const handleSaveAsWorkflow = () => {
    if (!activeRun) return;
    addWorkflow({
      name: `${activeRun.subject} (/${activeRun.command})`,
      category: 'Custom',
      description: `Saved from command: ${activeRun.rawInput}`,
      mode: 'assisted',
      steps: activeRun.steps.map((st, idx) => ({
        id: `cmdwf-${Date.now()}-${idx}`,
        title: st.title,
        description: st.description,
        agentId: st.agentId,
        enabled: true,
        providerId: st.handoffToolId || 'gemini',
        requiresApproval: st.kind !== 'auto',
        status: 'pending',
      })),
    });
  };

  const handleOrchestrateChange = (runId: string, stepId: string, toolValue: string) => {
    const opt = TOOL_OPTIONS.find((o) => o.value === toolValue);
    if (!opt) return;
    patchStep(runId, stepId, {
      kind: opt.kind,
      toolLabel: opt.label,
      handoffToolId: opt.handoffToolId,
      status: 'pending',
    });
  };

  const copyText = (text: string, label = 'Prompt') => {
    navigator.clipboard?.writeText(text);
    pushToast(`${label} copied! Ready to paste.`, 'success');
  };

  const stepTone = (st: CommandRunStep['status']) => {
    switch (st) {
      case 'completed': return 'green';
      case 'running': return 'violet';
      case 'waiting-handoff':
      case 'waiting-review':
      case 'paused-limit': return 'amber';
      case 'failed': return 'red';
      default: return 'blue';
    }
  };

  const buildCopyablePrompt = (run: CommandRun, step: CommandRunStep) => {
    const prevText = run.steps
      .filter((s) => s.status === 'completed' && s.output && s.id !== step.id)
      .map((s) => `[${s.title}]\n${s.output}`)
      .join('\n\n')
      .slice(-1800);
    return prevText ? `${step.promptTemplate}\n\n---\nCONTEXT FROM PREVIOUS STEPS:\n${prevText}` : step.promptTemplate;
  };

  const completedCount = activeRun ? activeRun.steps.filter((s) => s.status === 'completed').length : 0;
  const totalCount = activeRun ? activeRun.steps.length : 0;
  const progressPct = totalCount ? Math.round((completedCount / totalCount) * 100) : 0;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Automation Blueprint"
        title="Command Center"
        description="Run content workflows from one command bar. Auto steps run via official free APIs; Handoff steps copy prompts, open the tool in a new tab, and save your progress on Android."
      />

      <HonestyCallout title="Auto vs Handoff (Zero Account Risk)">
        A website cannot tap buttons inside Google Flow, ChatGPT, or Claude. <strong>Auto</strong> steps run through official free APIs ({activeProvider.hasKey ? activeProvider.name : 'add a free key in Settings for live AI text'}). <strong>Handoff</strong> steps copy the prompt and wait for you to tap <strong>Open</strong>, generate, and upload or paste back. Progress saves immediately on every step — if a free limit runs out, it pauses and never switches to paid.
      </HonestyCallout>

      {/* Command Bar */}
      <MagicCard beam interactive={false} className="p-4 sm:p-6 dot-pattern-bg space-y-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const created = planFromInput();
            if (created) {
              // On /genesis or /create or /execute, immediately run Auto steps!
              if (created.command !== 'orchestrate') {
                void executeRun(created);
              }
            }
          }}
          className="space-y-3"
        >
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <label htmlFor="creatoros-command-input" className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
              <Terminal className="h-4 w-4 text-violet-400" />
              Command Bar
            </label>
            <StatusBadge tone={activeProvider.hasKey ? 'green' : 'amber'}>
              {activeProvider.hasKey ? `Auto: ${activeProvider.name}` : 'Auto: Local Worksheet'}
            </StatusBadge>
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <input
              id="creatoros-command-input"
              value={commandInput}
              onChange={(e) => setCommandInput(e.target.value)}
              placeholder='Try "/genesis funny what-if" or "Automate everything"'
              className="input-field flex-1 font-mono text-xs sm:text-sm py-3"
            />
            <div className="flex gap-2">
              <ShimmerButton
                type="button"
                variant="secondary"
                onClick={() => planFromInput()}
                className="flex-1 sm:flex-none"
              >
                Preview
              </ShimmerButton>
              <ShimmerButton
                type="submit"
                disabled={executing}
                className="flex-1 sm:flex-none"
              >
                {executing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
                Run
              </ShimmerButton>
            </div>
          </div>

          {previewParsed && (
            <div className="rounded-xl border border-violet-500/25 bg-violet-500/8 px-3 py-2 text-xs text-[var(--text-secondary)]">
              <span className="font-mono font-semibold text-violet-400">/{previewParsed.command}</span>
              {' → '}
              <span>{previewParsed.summary}</span>
            </div>
          )}
        </form>

        {/* One-tap mobile command chips */}
        <div className="flex flex-wrap gap-1.5">
          {COMMAND_EXAMPLES.map((ex) => (
            <button
              key={ex.label}
              type="button"
              onClick={() => {
                setCommandInput(ex.value);
                planFromInput(ex.value);
              }}
              className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)] hover:border-violet-500/40 hover:text-[var(--text-primary)] cursor-pointer transition"
            >
              {ex.label}
            </button>
          ))}
        </div>
      </MagicCard>

      {/* Main Split: Active Run + Saved Runs */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-5">
        {/* Saved Runs */}
        <div className="space-y-2.5 order-2 lg:order-1">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)] px-1">
            Saved Runs ({commandRuns.length})
          </h2>
          {commandRuns.length === 0 ? (
            <MagicCard interactive={false} className="p-4 text-xs text-[var(--text-muted)] text-center">
              Run or preview any command to save it here. Safe against Android tab reloads!
            </MagicCard>
          ) : (
            commandRuns.map((run) => {
              const done = run.steps.filter((s) => s.status === 'completed').length;
              const selected = activeRun?.id === run.id;
              return (
                <MagicCard
                  key={run.id}
                  onClick={() => !executing && setActiveCommandRunId(run.id)}
                  className={`p-3 cursor-pointer ${selected ? 'border-violet-500/50 bg-violet-500/8' : ''}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-mono text-[11px] font-semibold text-violet-400">/{run.command}</p>
                      <p className="text-xs font-medium text-[var(--text-primary)] truncate">{run.subject}</p>
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteCommandRun(run.id);
                      }}
                      className="text-red-400/80 hover:text-red-400 cursor-pointer"
                      aria-label="Delete run"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="mt-2 flex items-center justify-between text-[10px] text-[var(--text-muted)]">
                    <span>{done}/{run.steps.length} done</span>
                    <span className="capitalize">{run.status.replace('-', ' ')}</span>
                  </div>
                </MagicCard>
              );
            })
          )}
        </div>

        {/* Active Run Timeline */}
        <div className="lg:col-span-3 space-y-4 order-1 lg:order-2">
          {!activeRun ? (
            <MagicCard interactive={false} className="p-8 text-center space-y-3">
              <Sparkles className="h-8 w-8 text-violet-400 mx-auto" />
              <h3 className="text-base font-semibold">Pick a command to start</h3>
              <p className="text-xs text-[var(--text-secondary)] max-w-md mx-auto">
                Tap <strong>/genesis funny what-if</strong> above to generate a complete 7-stage Auto + Handoff flow, or type your own topic!
              </p>
            </MagicCard>
          ) : (
            <MagicCard interactive={false} className="p-4 sm:p-5 space-y-4">
              {/* Run header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <StatusBadge tone="violet">/{activeRun.command}</StatusBadge>
                    <h2 className="text-base font-semibold truncate">{activeRun.subject}</h2>
                  </div>
                  <p className="mt-1 text-xs text-[var(--text-muted)]">
                    {completedCount}/{totalCount} steps complete ({progressPct}%) · Auto-saved after every step
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {!executing ? (
                    <ShimmerButton size="sm" onClick={() => void executeRun(activeRun)}>
                      <Play className="h-3.5 w-3.5" />
                      {completedCount > 0 ? 'Resume' : 'Start Run'}
                    </ShimmerButton>
                  ) : (
                    <ShimmerButton
                      size="sm"
                      variant="danger"
                      onClick={() => {
                        pausedRef.current = true;
                        setExecuting(false);
                      }}
                    >
                      <Pause className="h-3.5 w-3.5" /> Pause
                    </ShimmerButton>
                  )}
                  <ShimmerButton size="sm" variant="secondary" onClick={handleSaveAsWorkflow}>
                    <Save className="h-3.5 w-3.5" /> Save Flow
                  </ShimmerButton>
                  <ShimmerButton
                    size="sm"
                    variant="secondary"
                    onClick={() =>
                      updateCommandRun(activeRun.id, (r) => ({
                        ...r,
                        status: 'ready',
                        pauseReason: undefined,
                        steps: r.steps.map((s) => ({
                          ...s,
                          status: 'pending',
                          errorMessage: undefined,
                        })),
                      }))
                    }
                    title="Reset run steps"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                  </ShimmerButton>
                </div>
              </div>

              {/* Progress bar */}
              <div className="h-2 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#8B5CF6] to-[#3B82F6] transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>

              {activeRun.pauseReason && (
                <div className="flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-300">
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{activeRun.pauseReason}</span>
                </div>
              )}

              {/* Steps */}
              <div className="space-y-3">
                {activeRun.steps.map((step) => {
                  const handoffTool = step.handoffToolId ? HANDOFF_TOOLS[step.handoffToolId] : null;
                  const copyable = buildCopyablePrompt(activeRun, step);

                  return (
                    <div
                      key={step.id}
                      className={`rounded-2xl border p-4 space-y-3 transition ${
                        step.status === 'waiting-handoff' || step.status === 'waiting-review'
                          ? 'border-amber-500/40 bg-amber-500/6'
                          : step.status === 'completed'
                            ? 'border-emerald-500/25 bg-emerald-500/5'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)]/55'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                        <div className="space-y-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide border border-[var(--border-strong)] bg-[var(--bg-card)]">
                              {step.kind === 'auto' ? (
                                <Zap className="h-3 w-3 text-violet-400" />
                              ) : step.kind === 'handoff' ? (
                                <Hand className="h-3 w-3 text-amber-400" />
                              ) : (
                                <ShieldCheck className="h-3 w-3 text-emerald-400" />
                              )}
                              {step.kind}
                            </span>
                            <h3 className="text-sm font-semibold text-[var(--text-primary)]">{step.title}</h3>
                            <StatusBadge tone={stepTone(step.status)}>
                              {step.status.replace('-', ' ')}
                            </StatusBadge>
                          </div>
                          <p className="text-xs text-[var(--text-secondary)]">{step.description}</p>
                        </div>

                        {/* /orchestrate inline tool selector */}
                        <select
                          aria-label={`Tool for ${step.title}`}
                          value={
                            step.kind === 'review'
                              ? 'review-you'
                              : step.kind === 'auto' && step.toolLabel.toLowerCase().includes('ai horde')
                                ? 'auto-image'
                                : step.kind === 'auto'
                                  ? 'auto-text'
                                  : `handoff-${step.handoffToolId || 'google-flow'}`
                          }
                          onChange={(e) => handleOrchestrateChange(activeRun.id, step.id, e.target.value)}
                          className="input-field w-full sm:w-52 text-[11px] py-1.5 px-2.5 shrink-0"
                        >
                          {TOOL_OPTIONS.map((o) => (
                            <option key={o.value} value={o.value}>{o.label}</option>
                          ))}
                        </select>
                      </div>

                      {step.errorMessage && (
                        <p className="rounded-lg border border-amber-500/25 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-300">
                          {step.errorMessage}
                        </p>
                      )}

                      {/* Handoff Card Controls */}
                      {step.kind === 'handoff' && handoffTool && step.status !== 'completed' && (
                        <div className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-card)] p-3.5 space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <p className="text-xs font-semibold text-[var(--text-primary)]">
                                Handoff to {handoffTool.name}
                              </p>
                              <p className="text-[11px] text-[var(--text-muted)]">
                                Free limit: {handoffTool.freeLimit}
                              </p>
                            </div>
                            <div className="flex flex-wrap gap-2">
                              <ShimmerButton
                                size="sm"
                                variant="secondary"
                                onClick={() => copyText(copyable, `${handoffTool.name} prompt`)}
                              >
                                <Copy className="h-3.5 w-3.5" /> Copy Prompt
                              </ShimmerButton>
                              <a
                                href={handoffTool.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-[#8B5CF6] to-[#3B82F6] px-3 py-1.5 text-xs font-semibold text-white hover:brightness-110"
                              >
                                Open {handoffTool.name} <ExternalLink className="h-3 w-3" />
                              </a>
                            </div>
                          </div>

                          <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
                            {handoffTool.instructions}
                          </p>
                          {handoffTool.note && (
                            <p className="text-[10px] text-amber-400/90">{handoffTool.note}</p>
                          )}

                          <textarea
                            rows={2}
                            value={handoffDrafts[step.id] ?? ''}
                            onChange={(e) => setHandoffDrafts((d) => ({ ...d, [step.id]: e.target.value }))}
                            placeholder={`Optional: paste result or notes from ${handoffTool.name} back here...`}
                            className="input-field text-xs"
                          />

                          <div className="flex flex-wrap items-center gap-2">
                            <label className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium cursor-pointer hover:border-violet-500/40">
                              <Upload className="h-3.5 w-3.5 text-violet-400" />
                              {step.uploadedFileName ? step.uploadedFileName : 'Upload Result Back'}
                              <input
                                type="file"
                                accept={handoffTool.acceptedUpload}
                                onChange={(e) => handleUploadBack(activeRun, step, e.target.files?.[0])}
                                className="hidden"
                              />
                            </label>
                            <ShimmerButton
                              size="sm"
                              onClick={() => handleCompleteHandoff(activeRun, step)}
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" /> Mark Done & Continue
                            </ShimmerButton>
                          </div>
                        </div>
                      )}

                      {/* Review Step Control */}
                      {step.kind === 'review' && step.status !== 'completed' && (
                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-500/25 bg-emerald-500/8 p-3">
                          <span className="text-xs text-[var(--text-secondary)]">
                            Verify facts, rights, captions, and audio before marking complete.
                          </span>
                          <ShimmerButton
                            size="sm"
                            onClick={() => handleCompleteHandoff(activeRun, step)}
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" /> Approve & Finish
                          </ShimmerButton>
                        </div>
                      )}

                      {/* Uploaded Image Preview */}
                      {step.uploadedPreviewUrl && (
                        <img
                          src={step.uploadedPreviewUrl}
                          alt={step.title}
                          className="max-h-60 w-auto rounded-xl border border-[var(--border-subtle)] object-contain"
                        />
                      )}

                      {/* Step Output */}
                      {step.output && (
                        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)]/70 p-3 space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[10px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
                              {step.outputMode === 'live-api'
                                ? 'Live API Output'
                                : step.outputMode === 'handoff-return'
                                  ? 'Handoff Return'
                                  : 'Local Planning Output'}
                            </span>
                            <button
                              onClick={() => copyText(step.output || '', 'Step output')}
                              className="inline-flex items-center gap-1 text-[11px] text-violet-400 hover:underline cursor-pointer"
                            >
                              <Copy className="h-3 w-3" /> Copy
                            </button>
                          </div>
                          <pre className="whitespace-pre-wrap text-xs text-[var(--text-primary)] leading-relaxed max-h-56 overflow-y-auto font-sans">
                            {step.output}
                          </pre>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </MagicCard>
          )}
        </div>
      </div>

      {/* Quick Command Reference */}
      <MagicCard interactive={false} className="p-5">
        <h2 className="text-sm font-semibold mb-3">Command Reference</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
          {[
            ['/create', 'Makes one asset: idea, hook, script, prompt, or image', '/create script black hole story'],
            ['/execute', 'Runs a saved workflow', '/execute daily-short'],
            ['/automate', 'Saves steps as a repeatable workflow', '/automate daily-short'],
            ['/launch', 'Starts project with channel, task & starter flow', '/launch new-channel'],
            ['/orchestrate', 'Picks which AI agent or tool runs each step', '/orchestrate daily-short'],
            ['/genesis', 'End-to-end 7-stage flow ("Automate everything")', '/genesis funny what-if'],
          ].map(([cmd, desc, ex]) => (
            <button
              key={cmd}
              onClick={() => setCommandInput(ex)}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-3 text-left hover:border-violet-500/40 cursor-pointer transition"
            >
              <p className="font-mono font-semibold text-violet-400">{cmd}</p>
              <p className="mt-1 text-[11px] text-[var(--text-secondary)]">{desc}</p>
              <p className="mt-1.5 font-mono text-[10px] text-[var(--text-muted)]">e.g. {ex}</p>
            </button>
          ))}
        </div>
      </MagicCard>
    </div>
  );
};
