import React, { useState } from 'react';
import {
  Download,
  Eye,
  EyeOff,
  KeyRound,
  Moon,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  HonestyCallout,
  MagicCard,
  PageHeader,
  ShimmerButton,
  StatusBadge,
} from '../components/ui/Primitives';
import { useAppStore } from '../store/useAppStore';
import type { AppSettings } from '../types';

const KEY_FIELDS = [
  { id: 'gemini', label: 'Google Gemini API Key (Free Tier)', placeholder: 'AIza...' },
  { id: 'groq', label: 'Groq API Key (Free Tier)', placeholder: 'gsk_...' },
  { id: 'openrouter', label: 'OpenRouter API Key (:free models)', placeholder: 'sk-or-...' },
  { id: 'elevenlabs', label: 'ElevenLabs API Key (Voice MP3)', placeholder: 'sk_...' },
  { id: 'ai-horde', label: 'AI Horde Key (optional, blank = free anonymous)', placeholder: '0000000000' },
  { id: 'custom-openai', label: 'Custom OpenAI-Compatible API Key', placeholder: 'sk-...' },
];

export const SettingsPage: React.FC = () => {
  const {
    settings,
    updateSettings,
    setApiKey,
    clearApiKeys,
    exportWorkspaceJson,
    importWorkspaceJson,
    resetAllWorkspaceData,
    pushToast,
  } = useAppStore();

  const [revealed, setRevealed] = useState<Record<string, boolean>>({});

  const handleExport = () => {
    const json = exportWorkspaceJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `creatoros-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast('Workspace backup exported (API keys excluded for safety)', 'success');
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      importWorkspaceJson(String(reader.result || ''));
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Workspace Preferences"
        title="Settings & Security"
        description="Customize your profile, theme, free-first AI preferences, browser-only BYOK API keys, and backup exports."
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Profile & Appearance */}
        <MagicCard interactive={false} className="p-5 space-y-4">
          <h2 className="text-sm font-semibold">Profile & Appearance</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Display Name</label>
              <input
                value={settings.displayName}
                onChange={(e) => updateSettings({ displayName: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Creator Handle</label>
              <input
                value={settings.creatorHandle}
                onChange={(e) => updateSettings({ creatorHandle: e.target.value })}
                className="input-field"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Language</label>
              <select
                value={settings.language}
                onChange={(e) => updateSettings({ language: e.target.value })}
                className="input-field"
              >
                <option>English</option>
                <option>Tagalog / Filipino</option>
                <option>Taglish</option>
                <option>Spanish</option>
                <option>Indonesian</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Theme</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => updateSettings({ theme: 'dark' })}
                  className={`flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-medium cursor-pointer ${
                    settings.theme === 'dark'
                      ? 'border-violet-500 bg-violet-500/15 text-violet-300'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                  }`}
                >
                  <Moon className="h-3.5 w-3.5" /> Dark
                </button>
                <button
                  onClick={() => updateSettings({ theme: 'light' })}
                  className={`flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-medium cursor-pointer ${
                    settings.theme === 'light'
                      ? 'border-violet-500 bg-violet-500/15 text-violet-600'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                  }`}
                >
                  <Sun className="h-3.5 w-3.5" /> Light
                </button>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Provider Priority Mode</label>
            <select
              value={settings.providerPriority}
              onChange={(e) =>
                updateSettings({ providerPriority: e.target.value as AppSettings['providerPriority'] })
              }
              className="input-field"
            >
              <option value="free-first">Free providers first (Recommended)</option>
              <option value="paid-allowed">Allow optional paid providers</option>
              <option value="custom-only">Custom OpenAI-compatible endpoint only</option>
              <option value="manual">Manual / offline planning templates only</option>
            </select>
          </div>

          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Default Text Provider</label>
            <select
              value={settings.defaultTextProvider}
              onChange={(e) => updateSettings({ defaultTextProvider: e.target.value })}
              className="input-field"
            >
              <option value="gemini">Google Gemini API</option>
              <option value="groq">Groq API</option>
              <option value="openrouter">OpenRouter (openrouter/free)</option>
              <option value="custom-openai">Custom OpenAI-Compatible API</option>
            </select>
          </div>

          <label className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-3 cursor-pointer">
            <div>
              <p className="text-xs font-medium">Confirm before paid API usage</p>
              <p className="text-[11px] text-[var(--text-muted)]">Never trigger billable calls silently</p>
            </div>
            <input
              type="checkbox"
              checked={settings.confirmPaidActions}
              onChange={(e) => updateSettings({ confirmPaidActions: e.target.checked })}
              className="accent-violet-500 h-4 w-4"
            />
          </label>
        </MagicCard>

        {/* BYOK API Keys */}
        <MagicCard interactive={false} className="p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-violet-400" />
              <h2 className="text-sm font-semibold">API Keys (Browser-Only BYOK)</h2>
            </div>
            <ShimmerButton size="sm" variant="danger" onClick={clearApiKeys}>
              Clear All
            </ShimmerButton>
          </div>

          <HonestyCallout title="Security Notice" tone="warning">
            CreatorOS AI runs as a static Cloudflare Pages app with no backend database. Any key you paste here is stored <strong>only inside your own browser's localStorage</strong> — never in GitHub, never in the JS bundle, and automatically stripped from backup exports. Avoid pasting high-spend billing keys on shared devices.
          </HonestyCallout>

          <div className="space-y-3">
            {KEY_FIELDS.map((field) => {
              const val = settings.apiKeys[field.id] || '';
              const isShown = Boolean(revealed[field.id]);
              return (
                <div key={field.id}>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs text-[var(--text-secondary)]">{field.label}</label>
                    {val && <StatusBadge tone="green">Saved</StatusBadge>}
                  </div>
                  <div className="flex gap-1.5">
                    <input
                      type={isShown ? 'text' : 'password'}
                      value={val}
                      onChange={(e) => setApiKey(field.id, e.target.value)}
                      placeholder={field.placeholder}
                      className="input-field font-mono text-xs"
                      autoComplete="off"
                    />
                    <button
                      type="button"
                      onClick={() => setRevealed((r) => ({ ...r, [field.id]: !r[field.id] }))}
                      className="px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] cursor-pointer"
                      aria-label="Toggle key visibility"
                    >
                      {isShown ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[var(--border-subtle)]">
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Custom Endpoint URL</label>
              <input
                value={settings.customEndpoint}
                onChange={(e) => updateSettings({ customEndpoint: e.target.value })}
                placeholder="https://.../v1/chat/completions"
                className="input-field text-xs"
              />
            </div>
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Custom Model ID</label>
              <input
                value={settings.customModel}
                onChange={(e) => updateSettings({ customModel: e.target.value })}
                placeholder="gpt-4o-mini"
                className="input-field text-xs"
              />
            </div>
          </div>
        </MagicCard>
      </div>

      {/* Data Management & Cloudflare */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <MagicCard interactive={false} className="p-5 space-y-3">
          <h2 className="text-sm font-semibold">Data Management & Backup</h2>
          <p className="text-xs text-[var(--text-secondary)]">
            Export your channels, projects, workflows, calendar, and drafts as JSON anytime. API keys are automatically excluded.
          </p>
          <div className="flex flex-wrap gap-2">
            <ShimmerButton size="sm" onClick={handleExport}>
              <Download className="h-3.5 w-3.5" /> Export Backup JSON
            </ShimmerButton>
            <label className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium cursor-pointer hover:border-violet-500/40">
              <Upload className="h-3.5 w-3.5" /> Import Backup JSON
              <input type="file" accept="application/json" onChange={handleImport} className="hidden" />
            </label>
            <ShimmerButton
              size="sm"
              variant="danger"
              onClick={() => {
                if (confirm('Reset all local workspace data and clear API keys?')) {
                  resetAllWorkspaceData();
                }
              }}
            >
              <Trash2 className="h-3.5 w-3.5" /> Reset Workspace
            </ShimmerButton>
          </div>
        </MagicCard>

        <MagicCard interactive={false} className="p-5 space-y-2.5">
          <h2 className="text-sm font-semibold">Cloudflare Pages Deployment</h2>
          <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
            This app builds cleanly into a static <code className="font-mono text-violet-400">dist/</code> folder with SPA fallback (<code className="font-mono">public/_redirects</code>).
          </p>
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 p-3 font-mono text-[11px] text-[var(--text-primary)] space-y-1">
            <p>Build command: <span className="text-emerald-400">npm run build</span></p>
            <p>Output directory: <span className="text-emerald-400">dist</span></p>
            <p>ZIP upload: <span className="text-blue-400">Upload the built dist/ folder</span></p>
          </div>
        </MagicCard>
      </div>
    </div>
  );
};
