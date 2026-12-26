import React, { useMemo, useState } from 'react';
import { ExternalLink, KeyRound, Search, ShieldCheck } from 'lucide-react';
import {
  HonestyCallout,
  MagicCard,
  PageHeader,
  ShimmerButton,
  StatusBadge,
} from '../components/ui/Primitives';
import { PROVIDER_CATALOG } from '../data/providers';
import { useAppStore } from '../store/useAppStore';
import type { ProviderCategory } from '../types';

const CATEGORIES: Array<{ id: 'all' | ProviderCategory; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'text', label: 'Text' },
  { id: 'image', label: 'Image' },
  { id: 'video', label: 'Video' },
  { id: 'voice', label: 'Voice' },
  { id: 'music', label: 'Music' },
  { id: 'editing', label: 'Video Editing' },
  { id: 'automation', label: 'Automation' },
  { id: 'hosting', label: 'Storage & Hosting' },
];

export const ProvidersPage: React.FC = () => {
  const { settings, setActivePage } = useAppStore();
  const [cat, setCat] = useState<'all' | ProviderCategory>('all');
  const [freeOnly, setFreeOnly] = useState(false);
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    return PROVIDER_CATALOG.filter((p) => {
      if (cat !== 'all' && p.category !== cat) return false;
      if (freeOnly && !p.freeTierAvailable) return false;
      const q = query.trim().toLowerCase();
      if (q && !p.name.toLowerCase().includes(q) && !p.verifiedLimit.toLowerCase().includes(q)) return false;
      return true;
    }).sort((a, b) => Number(b.freeTierAvailable) - Number(a.freeTierAvailable));
  }, [cat, freeOnly, query]);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Free-First AI Ecosystem"
        title="AI Tools & Integrations"
        description="Explore verified free-tier, open-source, and optional paid providers across text, image, video, voice, music, editing, automation, and hosting."
        actions={
          <ShimmerButton onClick={() => setActivePage('settings')}>
            <KeyRound className="h-4 w-4" /> Configure API Keys
          </ShimmerButton>
        }
      />

      <HonestyCallout title="Verified Free-Tier Policy">
        Every provider below lists its checked status and <strong>last verification date (2026-12-22)</strong>. Quotas change often — always confirm current limits on the official provider page before relying on them. Paid services remain 100% optional.
      </HonestyCallout>

      {/* Filters */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((c) => (
            <button
              key={c.id}
              onClick={() => setCat(c.id)}
              className={`rounded-full px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                cat === c.id
                  ? 'bg-violet-500 text-white'
                  : 'border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5 sm:items-center justify-between">
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[var(--text-muted)]" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search providers..."
              className="input-field pl-8 py-2 text-xs"
            />
          </div>
          <label className="inline-flex items-center gap-2 text-xs text-[var(--text-secondary)] cursor-pointer">
            <input
              type="checkbox"
              checked={freeOnly}
              onChange={(e) => setFreeOnly(e.target.checked)}
              className="accent-emerald-500 h-4 w-4"
            />
            Free tier / open-source only
          </label>
        </div>
      </div>

      {/* Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filtered.map((p) => {
          const hasKey = Boolean(settings.apiKeys[p.id]?.trim());
          return (
            <MagicCard key={p.id} className="p-5 flex flex-col h-full">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-[var(--text-primary)]">{p.name}</h3>
                  <p className="text-[11px] uppercase tracking-wider text-[var(--text-muted)] mt-0.5">
                    {p.category}
                  </p>
                </div>
                <StatusBadge
                  tone={
                    p.freeTierAvailable
                      ? p.tier === 'free'
                        ? 'green'
                        : 'violet'
                      : 'amber'
                  }
                >
                  {p.freeTierAvailable
                    ? p.tier === 'free'
                      ? 'Free'
                      : p.tier === 'open-source'
                        ? 'Open Source'
                        : 'Free Tier'
                    : 'Paid'}
                </StatusBadge>
              </div>

              <p className="mt-3 text-xs text-[var(--text-secondary)] leading-relaxed flex-1">
                {p.verifiedLimit}
              </p>

              <div className="mt-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-2.5 text-[11px] text-[var(--text-secondary)]">
                <span className="font-semibold text-[var(--text-primary)]">Setup: </span>
                {p.setupSteps}
              </div>

              {p.paidPricingNote && (
                <p className="mt-2 text-[10px] text-amber-400/90">Optional upgrade: {p.paidPricingNote}</p>
              )}

              <div className="mt-4 pt-3 border-t border-[var(--border-subtle)] flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-1.5 text-[10px] text-[var(--text-muted)]">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                  Verified {p.lastVerified}
                </div>
                <div className="flex items-center gap-2">
                  {hasKey && <StatusBadge tone="green">Key Added</StatusBadge>}
                  {p.integrationStatus === 'ready-byok' && (
                    <button
                      onClick={() => setActivePage('settings')}
                      className="text-xs font-medium text-violet-400 hover:underline cursor-pointer"
                    >
                      Configure
                    </button>
                  )}
                  {p.website.startsWith('http') && (
                    <a
                      href={p.website}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium text-blue-400 hover:underline"
                    >
                      Official <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </div>
            </MagicCard>
          );
        })}
      </div>
    </div>
  );
};
