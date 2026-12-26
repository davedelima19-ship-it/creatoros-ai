import React, { useState } from 'react';
import { Compass, Copy, Plus, Sparkles, Target } from 'lucide-react';
import {
  HonestyCallout,
  MagicCard,
  PageHeader,
  ShimmerButton,
  StatusBadge,
} from '../components/ui/Primitives';
import { generateTextWithFallback, getActiveTextProvider } from '../lib/aiClient';
import { buildNicheTemplate } from '../lib/templates';
import { PLATFORMS, useAppStore } from '../store/useAppStore';
import type { Platform } from '../types';

export const DiscoveryPage: React.FC<{ mode: 'discovery' | 'niche' }> = ({ mode }) => {
  const { settings, addProject, channels, pushToast, logAgentRun, setActivePage } = useAppStore();
  const [platform, setPlatform] = useState<Platform>('YouTube');
  const [interests, setInterests] = useState('');
  const [audience, setAudience] = useState('');
  const [format, setFormat] = useState('Educational / Explainer');
  const [competition, setCompetition] = useState('Medium (balanced)');
  const [monetization, setMonetization] = useState('Ad revenue + Sponsorships');
  const [researchTab, setResearchTab] = useState<'niche' | 'topic' | 'trend' | 'competitor' | 'keywords'>('niche');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ text: string; mode: 'live-api' | 'local-template'; provider: string } | null>(null);

  const activeProvider = getActiveTextProvider(settings);

  const handleGenerate = async () => {
    if (!interests.trim()) {
      pushToast('Enter your interests, topic, or niche keywords first.', 'warning');
      return;
    }
    setLoading(true);
    const prompt =
      mode === 'niche'
        ? `Platform: ${platform}\nInterests: ${interests}\nTarget audience: ${audience || 'General'}\nFormat: ${format}\nCompetition preference: ${competition}\nMonetization goal: ${monetization}\nSuggest 5 structured sub-niche opportunities and a manual validation checklist. Do NOT fabricate search volumes, RPMs, or trend percentages.`
        : `Research tab: ${researchTab}\nPlatform: ${platform}\nSeed topic/keywords: ${interests}\nTarget audience: ${audience || 'General'}\nFormat: ${format}\nGenerate structured content ideas, angles, and keyword clusters. Clearly label AI-generated suggestions vs verified facts. Do NOT fabricate live trend stats or competitor metrics.`;

    const res = await generateTextWithFallback(
      prompt,
      'You are an honest content strategist inside CreatorOS AI. Never fabricate search volumes, views, competitor numbers, or live trend rankings.',
      settings,
      () =>
        buildNicheTemplate({
          interests,
          audience,
          format,
          competition,
          monetization,
          platform,
        })
    );

    if (res.error) pushToast(`Fallback to template: ${res.error}`, 'warning');
    logAgentRun(mode === 'niche' ? 'niche-research' : 'trend-research', {
      status: res.mode === 'live-api' ? 'Completed' : 'Template',
      mode: res.mode,
      provider: res.providerName,
      summary: `${platform} · ${interests.slice(0, 45)}`,
    });
    setResult({ text: res.text, mode: res.mode, provider: res.providerName });
    setLoading(false);
  };

  const saveAsIdea = () => {
    if (!result) return;
    addProject({
      topic: `${interests.trim()} (${mode === 'niche' ? 'Niche Plan' : researchTab})`,
      channelName: channels[0]?.name || 'Unassigned',
      platform,
      format,
      status: 'Research',
      content: result.text,
      source: result.mode === 'live-api' ? 'ai-api' : 'template',
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={mode === 'niche' ? 'Profitable Positioning' : 'Topic & Angle Radar'}
        title={mode === 'niche' ? 'Niche Research' : 'Content Discovery'}
        description={
          mode === 'niche'
            ? 'Structure and validate content niches based on your interests, format, competition comfort, and monetization model.'
            : 'Explore topic angles, hooks, keyword clusters, and competitor review checklists across YouTube, TikTok, Facebook, and Instagram.'
        }
        actions={
          <ShimmerButton
            variant="secondary"
            onClick={() => setActivePage(mode === 'niche' ? 'discovery' : 'niche')}
          >
            {mode === 'niche' ? <Compass className="h-4 w-4" /> : <Target className="h-4 w-4" />}
            Switch to {mode === 'niche' ? 'Content Discovery' : 'Niche Research'}
          </ShimmerButton>
        }
      />

      <HonestyCallout title="No Fabricated Trends or Stats">
        Live YouTube/TikTok search volume and competitor view metrics require official platform APIs. Output below clearly separates structured suggestions from facts you validate directly on {platform}.
      </HonestyCallout>

      {mode === 'discovery' && (
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ['niche', 'Niche Discovery'],
              ['topic', 'Topic Research'],
              ['trend', 'Trend Analysis'],
              ['competitor', 'Competitor Notes'],
              ['keywords', 'Keyword Clusters'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              onClick={() => setResearchTab(id)}
              className={`rounded-full px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                researchTab === id
                  ? 'bg-violet-500 text-white'
                  : 'border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <MagicCard interactive={false} className="p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">Research Parameters</h2>
            <StatusBadge tone={activeProvider.hasKey ? 'green' : 'amber'}>
              {activeProvider.hasKey ? activeProvider.name : 'Worksheet Mode'}
            </StatusBadge>
          </div>

          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1.5">Target Platform</label>
            <div className="flex flex-wrap gap-1.5">
              {PLATFORMS.filter((p) => p !== 'YouTube Shorts').map((p) => (
                <button
                  key={p}
                  onClick={() => setPlatform(p)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                    platform === p
                      ? 'bg-gradient-to-r from-[#8B5CF6] to-[#3B82F6] text-white'
                      : 'border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1.5">
              {mode === 'niche' ? 'Your Interests / Skills' : 'Seed Topic / Keywords'}
            </label>
            <input
              value={interests}
              onChange={(e) => setInterests(e.target.value)}
              placeholder="e.g. Budget Android filmmaking, history mysteries, AI tools"
              className="input-field"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1.5">Target Audience</label>
              <input
                value={audience}
                onChange={(e) => setAudience(e.target.value)}
                placeholder="e.g. Beginners on a budget"
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1.5">Content Format</label>
              <select
                value={format}
                onChange={(e) => setFormat(e.target.value)}
                className="input-field"
              >
                <option>Educational / Explainer</option>
                <option>Faceless Storytelling</option>
                <option>Shorts / Reels</option>
                <option>Product Affiliate Review</option>
                <option>Tutorial / Walkthrough</option>
                <option>Documentary</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1.5">Competition Level</label>
              <select
                value={competition}
                onChange={(e) => setCompetition(e.target.value)}
                className="input-field"
              >
                <option>Low (micro-niche)</option>
                <option>Medium (balanced)</option>
                <option>High (broad audience)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1.5">Monetization Goal</label>
              <select
                value={monetization}
                onChange={(e) => setMonetization(e.target.value)}
                className="input-field"
              >
                <option>Ad revenue + Sponsorships</option>
                <option>TikTok / Product Affiliates</option>
                <option>Digital Products / Courses</option>
                <option>Services / Lead Gen</option>
              </select>
            </div>
          </div>

          <ShimmerButton disabled={loading} onClick={handleGenerate} className="w-full">
            <Sparkles className="h-4 w-4" />
            {loading
              ? 'Generating...'
              : mode === 'niche'
                ? 'Generate Niche Framework'
                : 'Generate Discovery Brief'}
          </ShimmerButton>
        </MagicCard>

        <MagicCard interactive={false} className="p-5 flex flex-col">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold">Structured Results</h2>
            {result && (
              <StatusBadge tone={result.mode === 'live-api' ? 'green' : 'amber'}>
                {result.mode === 'live-api' ? 'AI Suggestion (BYOK)' : 'Local Worksheet'}
              </StatusBadge>
            )}
          </div>
          <div className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 min-h-[260px] max-h-[460px] overflow-y-auto">
            {result ? (
              <pre className="whitespace-pre-wrap text-xs leading-relaxed text-[var(--text-primary)] font-sans">
                {result.text}
              </pre>
            ) : (
              <p className="text-xs text-[var(--text-muted)] text-center py-16">
                Fill out your parameters and click generate to build a structured brief.
              </p>
            )}
          </div>
          {result && (
            <div className="mt-3 flex flex-wrap gap-2">
              <ShimmerButton size="sm" onClick={saveAsIdea}>
                <Plus className="h-3.5 w-3.5" />
                Save to Content Studio
              </ShimmerButton>
              <ShimmerButton
                size="sm"
                variant="secondary"
                onClick={() => {
                  navigator.clipboard?.writeText(result.text);
                  pushToast('Copied research brief', 'success');
                }}
              >
                <Copy className="h-3.5 w-3.5" />
                Copy
              </ShimmerButton>
            </div>
          )}
        </MagicCard>
      </div>
    </div>
  );
};
