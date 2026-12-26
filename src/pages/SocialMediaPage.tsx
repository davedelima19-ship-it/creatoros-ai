import React, { useState } from 'react';
import { CalendarPlus, Copy, Sparkles, Trash2 } from 'lucide-react';
import {
  EmptyState,
  HonestyCallout,
  MagicCard,
  PageHeader,
  ShimmerButton,
  StatusBadge,
} from '../components/ui/Primitives';
import { generateTextWithFallback } from '../lib/aiClient';
import { PLATFORMS, useAppStore } from '../store/useAppStore';
import type { Platform } from '../types';

export const SocialMediaPage: React.FC = () => {
  const { socialDrafts, addSocialDraft, updateSocialDraft, deleteSocialDraft, addCalendarItem, settings, pushToast } = useAppStore();
  const [platform, setPlatform] = useState<Platform>('YouTube');
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [caption, setCaption] = useState('');
  const [hashtags, setHashtags] = useState('');
  const [scheduledFor, setScheduledFor] = useState(new Date().toISOString().slice(0, 10));
  const [loading, setLoading] = useState(false);

  const generateCaption = async () => {
    if (!title.trim()) {
      pushToast('Enter a post/video title first.', 'warning');
      return;
    }
    setLoading(true);
    const res = await generateTextWithFallback(
      `Write a concise, engaging ${platform} caption and 5–8 relevant hashtags for:\nTitle: ${title}\nSummary: ${summary || 'N/A'}\nSeparate the caption and hashtags clearly.`,
      'You are a social media assistant. Avoid clickbait lies and never claim live reach statistics.',
      settings,
      () =>
        `${title.trim()}\n\n${summary.trim() || 'Breaking this down clearly so you can apply it right away.'}\n\nWhat do you think? Drop your question below!`
    );
    setCaption(res.text);
    const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '');
    setHashtags(
      `#${platform.replace(/\s+/g, '')} #${slug.slice(0, 18) || 'creator'} #contentcreator #creatoros #howto`
    );
    setLoading(false);
  };

  const handleSaveDraft = () => {
    if (!title.trim() || !caption.trim()) {
      pushToast('Add a title and caption first.', 'warning');
      return;
    }
    addSocialDraft({
      platform,
      title: title.trim(),
      caption: caption.trim(),
      hashtags: hashtags.trim(),
      status: 'Ready to Post',
      scheduledFor,
    });
    setTitle('');
    setSummary('');
    setCaption('');
    setHashtags('');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Multi-Platform Prep"
        title="Social Media Management"
        description="Draft platform-formatted captions, hashtags, and publishing queues for YouTube, Shorts, TikTok, Facebook, and Instagram."
      />

      <HonestyCallout title="Official Publishing Required">
        Direct auto-posting to YouTube, TikTok, Facebook, or Instagram requires official OAuth app verification and backend tokens. CreatorOS AI prepares copy-ready drafts and local calendar reminders — it never claims a post was published externally.
      </HonestyCallout>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <MagicCard interactive={false} className="p-5 space-y-3.5">
          <h2 className="text-sm font-semibold">Caption & Hashtag Studio</h2>

          <div className="flex flex-wrap gap-1.5">
            {PLATFORMS.map((p) => (
              <button
                key={p}
                onClick={() => setPlatform(p)}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-medium cursor-pointer ${
                  platform === p
                    ? 'bg-violet-500 text-white'
                    : 'border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                }`}
              >
                {p}
              </button>
            ))}
          </div>

          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Video or post title..."
            className="input-field"
          />
          <textarea
            rows={2}
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder="Short summary of what the viewer learns..."
            className="input-field text-xs"
          />
          <ShimmerButton disabled={loading} size="sm" onClick={generateCaption}>
            <Sparkles className="h-3.5 w-3.5" />
            {loading ? 'Drafting...' : 'Draft Caption & Hashtags'}
          </ShimmerButton>

          <textarea
            rows={5}
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="Final caption..."
            className="input-field text-xs"
          />
          <input
            value={hashtags}
            onChange={(e) => setHashtags(e.target.value)}
            placeholder="#hashtags"
            className="input-field text-xs"
          />
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="date"
              value={scheduledFor}
              onChange={(e) => setScheduledFor(e.target.value)}
              className="input-field w-auto text-xs py-2"
            />
            <ShimmerButton size="sm" onClick={handleSaveDraft}>Save Draft</ShimmerButton>
            <ShimmerButton
              size="sm"
              variant="secondary"
              onClick={() => {
                navigator.clipboard?.writeText(`${caption}\n\n${hashtags}`.trim());
                pushToast('Caption + hashtags copied', 'success');
              }}
            >
              <Copy className="h-3.5 w-3.5" /> Copy
            </ShimmerButton>
          </div>
        </MagicCard>

        <MagicCard interactive={false} className="p-5">
          <h2 className="text-sm font-semibold mb-3">Saved Publishing Queue ({socialDrafts.length})</h2>
          {socialDrafts.length === 0 ? (
            <EmptyState
              icon={<CalendarPlus className="h-5 w-5" />}
              title="No drafts yet"
              description="Draft a caption and save it here to organize your cross-platform release queue."
            />
          ) : (
            <div className="space-y-3 max-h-[460px] overflow-y-auto pr-1">
              {socialDrafts.map((d) => (
                <div
                  key={d.id}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-3.5 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold truncate">{d.title}</p>
                      <div className="mt-1 flex items-center gap-1.5 flex-wrap">
                        <StatusBadge tone="violet">{d.platform}</StatusBadge>
                        <StatusBadge tone={d.status === 'Scheduled (Local)' ? 'green' : 'blue'}>{d.status}</StatusBadge>
                        {d.scheduledFor && (
                          <span className="text-[10px] text-[var(--text-muted)]">{d.scheduledFor}</span>
                        )}
                      </div>
                    </div>
                    <button onClick={() => deleteSocialDraft(d.id)} className="text-red-400 cursor-pointer">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <p className="text-[11px] text-[var(--text-secondary)] line-clamp-3 whitespace-pre-wrap">{d.caption}</p>
                  {d.hashtags && <p className="text-[11px] text-blue-400 truncate">{d.hashtags}</p>}
                  <div className="flex flex-wrap gap-2 pt-1">
                    <ShimmerButton
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        navigator.clipboard?.writeText(`${d.caption}\n\n${d.hashtags}`.trim());
                        pushToast('Copied draft', 'success');
                      }}
                    >
                      Copy
                    </ShimmerButton>
                    <ShimmerButton
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        addCalendarItem({
                          title: d.title,
                          platform: d.platform,
                          date: d.scheduledFor || new Date().toISOString().slice(0, 10),
                          status: 'Scheduled',
                          notes: d.caption,
                        });
                        updateSocialDraft(d.id, { status: 'Scheduled (Local)' });
                      }}
                    >
                      <CalendarPlus className="h-3.5 w-3.5" /> Send to Calendar
                    </ShimmerButton>
                  </div>
                </div>
              ))}
            </div>
          )}
        </MagicCard>
      </div>
    </div>
  );
};
