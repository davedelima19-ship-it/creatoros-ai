import React, { useEffect, useRef, useState } from 'react';
import { Copy, Download, Image as ImageIcon, Loader2, Sparkles, Trash2, Upload } from 'lucide-react';
import {
  HonestyCallout,
  MagicCard,
  PageHeader,
  ShimmerButton,
  StatusBadge,
} from '../components/ui/Primitives';
import { checkAiHordeJob, submitAiHordeImage } from '../lib/aiClient';
import { buildImagePrompt } from '../lib/templates';
import { useAppStore } from '../store/useAppStore';

const STYLES = [
  'Photorealistic',
  'Cinematic',
  'Anime',
  '3D',
  'Illustration',
  'Minimalist',
  'Product photography',
  'Social media graphics',
];

const ASPECTS: Array<{ label: string; w: number; h: number }> = [
  { label: '16:9', w: 640, h: 384 },
  { label: '9:16', w: 384, h: 640 },
  { label: '1:1', w: 512, h: 512 },
  { label: '4:5', w: 448, h: 576 },
];

export const ImageGeneratorPage: React.FC = () => {
  const { assets, addAsset, deleteAsset, settings, pushToast, logAgentRun } = useAppStore();
  const [subject, setSubject] = useState('');
  const [style, setStyle] = useState(STYLES[1]);
  const [aspect, setAspect] = useState(ASPECTS[0]);
  const [mood, setMood] = useState('dramatic high-contrast');
  const [negativePrompt, setNegativePrompt] = useState('blurry, low quality, distorted text, watermark');
  const [refPreview, setRefPreview] = useState<string | null>(null);
  const [compiledPrompt, setCompiledPrompt] = useState('');
  const [jobId, setJobId] = useState<string | null>(null);
  const [jobStatus, setJobStatus] = useState<string>('');
  const [generatedUrl, setGeneratedUrl] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const pollRef = useRef<number | null>(null);

  const imageHistory = assets.filter((a) => a.type === 'image' || a.type === 'image-prompt');

  useEffect(() => {
    return () => {
      if (pollRef.current) window.clearInterval(pollRef.current);
    };
  }, []);

  const compilePrompt = () => {
    if (!subject.trim()) {
      pushToast('Describe the image subject first.', 'warning');
      return '';
    }
    const p = buildImagePrompt({ subject, style, aspectRatio: aspect.label, mood });
    setCompiledPrompt(p);
    return p;
  };

  const handleSavePrompt = () => {
    const p = compiledPrompt || compilePrompt();
    if (!p) return;
    addAsset({
      type: 'image-prompt',
      title: subject.trim().slice(0, 48) || 'Image prompt',
      content: `${p}\n\nNegative: ${negativePrompt}`,
      meta: { style, aspect: aspect.label },
      mode: 'local-template',
    });
    pushToast('Saved prompt to history', 'success');
  };

  const handleGenerateAiHorde = async () => {
    const p = compiledPrompt.trim() || compilePrompt();
    if (!p) return;
    if (pollRef.current) window.clearInterval(pollRef.current);

    setSubmitting(true);
    setGeneratedUrl(null);
    setJobStatus('Submitting to AI Horde community queue (free)...');

    try {
      const id = await submitAiHordeImage(
        p,
        negativePrompt,
        aspect.w,
        aspect.h,
        settings.apiKeys['ai-horde']
      );
      setJobId(id);
      setJobStatus('Queued on AI Horde — waiting for a community GPU worker...');

      pollRef.current = window.setInterval(async () => {
        try {
          const check = await checkAiHordeJob(id);
          if (check.faulted) {
            if (pollRef.current) window.clearInterval(pollRef.current);
            setSubmitting(false);
            setJobStatus('Job faulted on AI Horde worker. Please retry.');
            logAgentRun('image-generation', {
              status: 'Failed',
              mode: 'live-api',
              provider: 'AI Horde',
              summary: `Faulted: ${subject.slice(0, 40)}`,
            });
            return;
          }
          if (!check.done) {
            setJobStatus(`Queue position: #${check.queuePosition} · Est. wait: ~${check.waitTime}s`);
            return;
          }
          if (pollRef.current) window.clearInterval(pollRef.current);
          setSubmitting(false);
          if (check.imageUrl) {
            setGeneratedUrl(check.imageUrl);
            setJobStatus('Image generated via AI Horde!');
            addAsset({
              type: 'image',
              title: subject.trim().slice(0, 48) || 'Generated image',
              content: p,
              meta: { style, aspect: aspect.label, provider: 'AI Horde' },
              dataUrl: check.imageUrl,
              mode: 'live-api',
            });
            logAgentRun('image-generation', {
              status: 'Completed',
              mode: 'live-api',
              provider: 'AI Horde',
              summary: `Generated ${aspect.label} image`,
            });
            pushToast('Image generated successfully!', 'success');
          } else {
            setJobStatus('Completed with no image returned.');
          }
        } catch (err) {
          if (pollRef.current) window.clearInterval(pollRef.current);
          setSubmitting(false);
          setJobStatus(err instanceof Error ? err.message : 'Error polling AI Horde');
        }
      }, 5000);
    } catch (err) {
      setSubmitting(false);
      const msg = err instanceof Error ? err.message : 'AI Horde submission failed';
      setJobStatus(msg);
      pushToast(msg, 'error');
    }
  };

  const handleRefFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      pushToast('Please select an image file.', 'warning');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setRefPreview(String(reader.result));
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Visual Studio"
        title="AI Image Generator"
        description="Craft style-consistent visual prompts and optionally generate free community-powered images through AI Horde (no paid card required)."
      />

      <HonestyCallout title="Free Image Generation">
        AI Horde uses free anonymous community GPU workers (key <code className="font-mono">0000000000</code> by default). Queue times typically run 20–90 seconds depending on demand. Reference image upload is kept locally for visual inspiration notes (not uploaded to anonymous queues).
      </HonestyCallout>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <MagicCard interactive={false} className="p-5 space-y-4">
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Image Subject / Scene</label>
            <textarea
              rows={3}
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g. A glowing futuristic glass studio overlooking a quiet night skyline, clean desk with microphone"
              className="input-field"
            />
          </div>

          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1.5">Style</label>
            <div className="flex flex-wrap gap-1.5">
              {STYLES.map((s) => (
                <button
                  key={s}
                  onClick={() => setStyle(s)}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition cursor-pointer ${
                    style === s
                      ? 'bg-violet-500 text-white'
                      : 'border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Aspect Ratio</label>
              <div className="grid grid-cols-4 gap-1.5">
                {ASPECTS.map((a) => (
                  <button
                    key={a.label}
                    onClick={() => setAspect(a)}
                    className={`rounded-lg py-2 text-xs font-medium cursor-pointer ${
                      aspect.label === a.label
                        ? 'bg-blue-500/20 border border-blue-500/40 text-blue-300'
                        : 'border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {a.label}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Lighting / Mood</label>
              <input
                value={mood}
                onChange={(e) => setMood(e.target.value)}
                className="input-field"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Negative Prompt</label>
            <input
              value={negativePrompt}
              onChange={(e) => setNegativePrompt(e.target.value)}
              className="input-field text-xs"
            />
          </div>

          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">
              Reference Image (local preview)
            </label>
            <label className="flex items-center gap-2 rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)]/50 px-3 py-2.5 text-xs text-[var(--text-secondary)] cursor-pointer hover:border-violet-500/40">
              <Upload className="h-4 w-4 text-violet-400" />
              <span>{refPreview ? 'Change reference image' : 'Choose reference image'}</span>
              <input type="file" accept="image/*" onChange={handleRefFile} className="hidden" />
            </label>
            {refPreview && (
              <img
                src={refPreview}
                alt="Reference preview"
                className="mt-2 h-24 w-auto rounded-lg object-cover border border-[var(--border-subtle)]"
              />
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            <ShimmerButton variant="secondary" onClick={compilePrompt}>
              Build Prompt
            </ShimmerButton>
            <ShimmerButton variant="secondary" onClick={handleSavePrompt}>
              Save Prompt
            </ShimmerButton>
            <ShimmerButton disabled={submitting} onClick={handleGenerateAiHorde} className="flex-1">
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              {submitting ? 'Generating...' : 'Generate Free (AI Horde)'}
            </ShimmerButton>
          </div>

          {compiledPrompt && (
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[11px] font-semibold text-violet-400">Compiled Prompt</span>
                <button
                  onClick={() => {
                    navigator.clipboard?.writeText(compiledPrompt);
                    pushToast('Prompt copied', 'success');
                  }}
                  className="inline-flex items-center gap-1 text-[11px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <Copy className="h-3 w-3" /> Copy
                </button>
              </div>
              <p className="text-xs text-[var(--text-primary)] leading-relaxed">{compiledPrompt}</p>
            </div>
          )}
        </MagicCard>

        {/* Preview */}
        <MagicCard interactive={false} className="p-5 flex flex-col">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold">Preview</h2>
            {jobId && <StatusBadge tone={submitting ? 'amber' : generatedUrl ? 'green' : 'neutral'}>{submitting ? 'Queue Active' : 'Done'}</StatusBadge>}
          </div>

          <div className="flex-1 min-h-[290px] rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] flex flex-col items-center justify-center p-4 overflow-hidden">
            {generatedUrl ? (
              <img
                src={generatedUrl}
                alt={subject || 'Generated AI image'}
                className="max-h-[420px] w-auto rounded-xl object-contain shadow-lg"
              />
            ) : submitting ? (
              <div className="text-center space-y-2">
                <Loader2 className="h-8 w-8 animate-spin text-violet-400 mx-auto" />
                <p className="text-xs text-[var(--text-primary)] font-medium">{jobStatus}</p>
                <p className="text-[11px] text-[var(--text-muted)]">Checking every 5s...</p>
              </div>
            ) : (
              <div className="text-center space-y-2">
                <ImageIcon className="h-9 w-9 text-[var(--text-muted)] mx-auto" />
                <p className="text-xs text-[var(--text-secondary)]">
                  {jobStatus || 'Your AI Horde image preview will appear here.'}
                </p>
              </div>
            )}
          </div>

          {generatedUrl && (
            <div className="mt-3 flex flex-wrap gap-2">
              <a
                href={generatedUrl}
                download={`creatoros-image-${Date.now()}.webp`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#3B82F6] px-4 py-2 text-xs font-semibold text-white"
              >
                <Download className="h-3.5 w-3.5" />
                Open / Download Image
              </a>
            </div>
          )}
        </MagicCard>
      </div>

      {/* History */}
      <MagicCard interactive={false} className="p-5">
        <h2 className="text-sm font-semibold mb-3">Saved Prompts & Images ({imageHistory.length})</h2>
        {imageHistory.length === 0 ? (
          <p className="text-xs text-[var(--text-muted)]">No saved prompts or images yet.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {imageHistory.map((item) => (
              <div
                key={item.id}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-3 space-y-2"
              >
                {item.dataUrl && (
                  <img
                    src={item.dataUrl}
                    alt={item.title}
                    className="w-full h-36 object-cover rounded-lg"
                  />
                )}
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold truncate">{item.title}</p>
                    <p className="text-[10px] text-[var(--text-muted)]">
                      {item.meta.style} · {item.meta.aspect} ·{' '}
                      {item.mode === 'live-api' ? 'Generated' : 'Prompt'}
                    </p>
                  </div>
                  <button
                    onClick={() => deleteAsset(item.id)}
                    className="text-red-400 hover:text-red-300 cursor-pointer"
                    aria-label="Delete item"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <p className="text-[11px] text-[var(--text-secondary)] line-clamp-2">{item.content}</p>
              </div>
            ))}
          </div>
        )}
      </MagicCard>
    </div>
  );
};
