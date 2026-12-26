import React, { useState } from 'react';
import { Copy, Download, RefreshCw, Save, Sparkles } from 'lucide-react';
import {
  MagicCard,
  PageHeader,
  ShimmerButton,
  StatusBadge,
} from '../components/ui/Primitives';
import { generateTextWithFallback, getActiveTextProvider } from '../lib/aiClient';
import { buildScriptTemplate } from '../lib/templates';
import { PLATFORMS, useAppStore } from '../store/useAppStore';
import type { Platform } from '../types';

const SCRIPT_FORMATS = [
  'Educational',
  'Documentary',
  'Storytelling',
  'Explainer',
  'Entertainment',
  'Affiliate marketing',
  'Product reviews',
  'Faceless YouTube',
  'Shorts and Reels',
];

export const ScriptGeneratorPage: React.FC = () => {
  const { settings, addAsset, addProject, channels, pushToast, logAgentRun } = useAppStore();
  const [topic, setTopic] = useState('');
  const [audience, setAudience] = useState('Curious everyday viewers');
  const [platform, setPlatform] = useState<Platform>('YouTube');
  const [duration, setDuration] = useState('5–8 minutes');
  const [tone, setTone] = useState('Conversational & engaging');
  const [language, setLanguage] = useState('English');
  const [format, setFormat] = useState('Educational');
  const [structure, setStructure] = useState('Hook → Context → 3 Beats → Payoff → CTA');
  const [scriptOutput, setScriptOutput] = useState('');
  const [mode, setMode] = useState<'local-template' | 'live-api'>('local-template');
  const [loading, setLoading] = useState(false);

  const activeProvider = getActiveTextProvider(settings);

  const generate = async () => {
    if (!topic.trim()) {
      pushToast('Enter a script topic first.', 'warning');
      return;
    }
    setLoading(true);
    const res = await generateTextWithFallback(
      `Write a complete production script.\nTopic: ${topic}\nAudience: ${audience}\nPlatform: ${platform}\nDuration: ${duration}\nTone: ${tone}\nLanguage: ${language}\nFormat: ${format}\nStructure: ${structure}\nInclude: timestamps, 3 hook options, scene-by-scene VISUAL cues, VOICEOVER narration, CTA, and a brief fact-check reminder.`,
      'You are an experienced creator scriptwriter in CreatorOS AI. Write crisp spoken English (or requested language) ready for voiceover. Do not fabricate statistics or quotes.',
      settings,
      () =>
        buildScriptTemplate({
          topic,
          audience,
          platform,
          duration,
          tone,
          language,
          format,
          structure,
        })
    );
    if (res.error) pushToast(`Fallback to template: ${res.error}`, 'warning');
    setScriptOutput(res.text);
    setMode(res.mode);
    logAgentRun('scriptwriting', {
      status: res.mode === 'live-api' ? 'Completed' : 'Template',
      mode: res.mode,
      provider: res.providerName,
      summary: `${format} script: ${topic.slice(0, 40)}`,
    });
    setLoading(false);
  };

  const handleSave = () => {
    if (!scriptOutput.trim()) return;
    addAsset({
      type: 'script',
      title: `${topic.trim() || 'Untitled'} (${format})`,
      content: scriptOutput,
      meta: { platform, duration, tone, format },
      mode,
    });
    addProject({
      topic: topic.trim() || 'Untitled Script',
      channelName: channels[0]?.name || 'General Workspace',
      platform,
      format,
      status: 'Scripting',
      content: scriptOutput,
      script: scriptOutput,
      source: mode === 'live-api' ? 'ai-api' : 'template',
    });
  };

  const handleExport = () => {
    if (!scriptOutput.trim()) return;
    const blob = new Blob([scriptOutput], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(topic || 'creatoros-script').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.md`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast('Exported script as Markdown', 'success');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="AI Scriptwriting"
        title="Script Generator"
        description="Build hooks, scene breakdowns, voiceover narration, and CTAs tailored to your target platform, tone, language, and duration."
      />

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
        <MagicCard interactive={false} className="lg:col-span-2 p-5 space-y-3.5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">Script Settings</h2>
            <StatusBadge tone={activeProvider.hasKey ? 'green' : 'amber'}>
              {activeProvider.hasKey ? activeProvider.name : 'Template Mode'}
            </StatusBadge>
          </div>

          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Topic</label>
            <input
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g. How submarine cables cross the ocean"
              className="input-field"
            />
          </div>

          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Audience</label>
            <input
              value={audience}
              onChange={(e) => setAudience(e.target.value)}
              className="input-field"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Platform</label>
              <select
                value={platform}
                onChange={(e) => setPlatform(e.target.value as Platform)}
                className="input-field"
              >
                {PLATFORMS.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Duration</label>
              <select
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                className="input-field"
              >
                <option>30–45 seconds</option>
                <option>45–60 seconds</option>
                <option>2–4 minutes</option>
                <option>5–8 minutes</option>
                <option>10–15 minutes</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Format</label>
              <select
                value={format}
                onChange={(e) => setFormat(e.target.value)}
                className="input-field"
              >
                {SCRIPT_FORMATS.map((f) => (
                  <option key={f} value={f}>{f}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Language</label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="input-field"
              >
                <option>English</option>
                <option>Tagalog / Filipino</option>
                <option>Taglish</option>
                <option>Spanish</option>
                <option>Indonesian</option>
                <option>Hindi</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Tone</label>
            <input
              value={tone}
              onChange={(e) => setTone(e.target.value)}
              className="input-field"
            />
          </div>

          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Structure</label>
            <input
              value={structure}
              onChange={(e) => setStructure(e.target.value)}
              className="input-field"
            />
          </div>

          <div className="flex gap-2 pt-1">
            <ShimmerButton disabled={loading} onClick={generate} className="flex-1">
              <Sparkles className="h-4 w-4" />
              {loading ? 'Writing...' : 'Generate Script'}
            </ShimmerButton>
            {scriptOutput && (
              <ShimmerButton variant="secondary" disabled={loading} onClick={generate} title="Regenerate">
                <RefreshCw className="h-4 w-4" />
              </ShimmerButton>
            )}
          </div>
        </MagicCard>

        <MagicCard interactive={false} className="lg:col-span-3 p-5 flex flex-col">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-semibold">Editable Script</h2>
              {scriptOutput && (
                <StatusBadge tone={mode === 'live-api' ? 'green' : 'amber'}>
                  {mode === 'live-api' ? 'Live AI Output' : 'Template'}
                </StatusBadge>
              )}
            </div>
            {scriptOutput && (
              <span className="text-[11px] text-[var(--text-muted)]">
                ~{scriptOutput.split(/\s+/).filter(Boolean).length} words
              </span>
            )}
          </div>

          <textarea
            value={scriptOutput}
            onChange={(e) => setScriptOutput(e.target.value)}
            placeholder="Generated hook, scene breakdown, voiceover, and CTA will appear here..."
            className="input-field flex-1 min-h-[380px] font-sans text-xs sm:text-sm leading-relaxed resize-y"
          />

          <div className="mt-3 flex flex-wrap gap-2">
            <ShimmerButton size="sm" onClick={handleSave} disabled={!scriptOutput}>
              <Save className="h-3.5 w-3.5" />
              Save to Workspace
            </ShimmerButton>
            <ShimmerButton
              size="sm"
              variant="secondary"
              disabled={!scriptOutput}
              onClick={() => {
                navigator.clipboard?.writeText(scriptOutput);
                pushToast('Script copied to clipboard', 'success');
              }}
            >
              <Copy className="h-3.5 w-3.5" />
              Copy
            </ShimmerButton>
            <ShimmerButton size="sm" variant="secondary" disabled={!scriptOutput} onClick={handleExport}>
              <Download className="h-3.5 w-3.5" />
              Export .md
            </ShimmerButton>
          </div>
        </MagicCard>
      </div>
    </div>
  );
};
