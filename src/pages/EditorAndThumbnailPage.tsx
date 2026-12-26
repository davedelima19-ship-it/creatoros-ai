import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Download,
  Film,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  HonestyCallout,
  MagicCard,
  PageHeader,
  ShimmerButton,
} from '../components/ui/Primitives';
import { buildSrtFromText } from '../lib/templates';
import { useAppStore } from '../store/useAppStore';

/* ================= VIDEO EDITOR (LIGHTWEIGHT) ================= */
interface TimelineClip {
  id: string;
  label: string;
  durationSec: number;
  overlayText: string;
  transition: string;
}

export const VideoEditorPage: React.FC = () => {
  const { pushToast } = useAppStore();
  const [videoSrc, setVideoSrc] = useState<string | null>(null);
  const [audioSrc, setAudioSrc] = useState<string | null>(null);
  const [musicNote, setMusicNote] = useState('Ambient lo-fi bed at -18 dB (YouTube Audio Library)');
  const [subtitleInput, setSubtitleInput] = useState(
    'Most creators miss this simple editing rhythm.\nCut every 4 seconds to keep attention.\nAdd clean, high-contrast captions.'
  );
  const [srtOutput, setSrtOutput] = useState('');
  const [exportPreset, setExportPreset] = useState('1080×1920 · 30fps · 9:16 (Shorts/TikTok)');
  const [clips, setClips] = useState<TimelineClip[]>([
    { id: 'c1', label: 'Hook Clip', durationSec: 4, overlayText: 'WAIT FOR IT', transition: 'Hard cut' },
    { id: 'c2', label: 'Main Point 1', durationSec: 12, overlayText: 'Step 1', transition: 'Whip pan' },
    { id: 'c3', label: 'Outro / CTA', durationSec: 6, overlayText: 'Follow for Part 2', transition: 'Fade out' },
  ]);

  const totalSec = clips.reduce((s, c) => s + Number(c.durationSec || 0), 0);

  const handleVideoFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setVideoSrc(URL.createObjectURL(f));
    pushToast(`Loaded video preview: ${f.name}`, 'success');
  };

  const handleAudioFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setAudioSrc(URL.createObjectURL(f));
    pushToast(`Loaded audio preview: ${f.name}`, 'success');
  };

  const moveClip = (idx: number, dir: -1 | 1) => {
    const next = [...clips];
    const target = idx + dir;
    if (target < 0 || target >= next.length) return;
    [next[idx], next[target]] = [next[target], next[idx]];
    setClips(next);
  };

  const generateSrt = () => {
    const srt = buildSrtFromText(subtitleInput, 4);
    setSrtOutput(srt);
    pushToast('Generated SRT captions', 'success');
  };

  const downloadFile = (content: string, filename: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Assembly & Captions"
        title="Video Editor (Lightweight)"
        description="Import local video/audio for preview, arrange scene timelines, edit overlays, and export standard SRT subtitles & timeline JSON for CapCut or VN on Android."
      />

      <HonestyCallout title="Browser Editor Capabilities">
        This mobile-friendly editor handles real local media preview, scene sequencing, overlay planning, and valid `.srt` subtitle export directly in your browser. Final MP4 rendering is exported cleanly to your mobile editor (e.g. CapCut / VN) to avoid crashing smartphone memory.
      </HonestyCallout>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <MagicCard interactive={false} className="p-5 space-y-4">
          <h2 className="text-sm font-semibold">Local Media Preview</h2>
          <div className="flex flex-wrap gap-2">
            <label className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 py-2 text-xs font-medium cursor-pointer hover:border-violet-500/40">
              <Upload className="h-3.5 w-3.5 text-violet-400" /> Import Video
              <input type="file" accept="video/*" onChange={handleVideoFile} className="hidden" />
            </label>
            <label className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 py-2 text-xs font-medium cursor-pointer hover:border-blue-500/40">
              <Upload className="h-3.5 w-3.5 text-blue-400" /> Import Audio
              <input type="file" accept="audio/*" onChange={handleAudioFile} className="hidden" />
            </label>
          </div>

          <div className="rounded-2xl border border-[var(--border-subtle)] bg-black/50 min-h-[200px] flex items-center justify-center overflow-hidden">
            {videoSrc ? (
              <video src={videoSrc} controls className="w-full max-h-[300px]" />
            ) : (
              <div className="text-center p-6 space-y-1.5">
                <Film className="h-8 w-8 text-[var(--text-muted)] mx-auto" />
                <p className="text-xs text-[var(--text-secondary)]">Import a clip from your phone or computer to preview it.</p>
              </div>
            )}
          </div>

          {audioSrc && <audio src={audioSrc} controls className="w-full" />}

          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Background Music Note</label>
            <input value={musicNote} onChange={(e) => setMusicNote(e.target.value)} className="input-field text-xs" />
          </div>

          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Export Target Preset</label>
            <select value={exportPreset} onChange={(e) => setExportPreset(e.target.value)} className="input-field text-xs">
              <option>1080×1920 · 30fps · 9:16 (Shorts/TikTok)</option>
              <option>1920×1080 · 30fps · 16:9 (YouTube Long-form)</option>
              <option>1080×1080 · 30fps · 1:1 (Feed)</option>
            </select>
          </div>
        </MagicCard>

        <MagicCard interactive={false} className="p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">SRT Subtitle Builder</h2>
            <ShimmerButton size="sm" onClick={generateSrt}>Generate SRT</ShimmerButton>
          </div>
          <textarea
            rows={5}
            value={subtitleInput}
            onChange={(e) => setSubtitleInput(e.target.value)}
            placeholder="Type one caption line per sentence..."
            className="input-field text-xs"
          />
          {srtOutput && (
            <>
              <textarea
                rows={7}
                value={srtOutput}
                onChange={(e) => setSrtOutput(e.target.value)}
                className="input-field font-mono text-[11px]"
              />
              <div className="flex flex-wrap gap-2">
                <ShimmerButton
                  size="sm"
                  onClick={() => downloadFile(srtOutput, 'creatoros-captions.srt', 'text/plain;charset=utf-8')}
                >
                  <Download className="h-3.5 w-3.5" /> Download .srt
                </ShimmerButton>
                <ShimmerButton
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    navigator.clipboard?.writeText(srtOutput);
                    pushToast('SRT copied', 'success');
                  }}
                >
                  <Copy className="h-3.5 w-3.5" /> Copy
                </ShimmerButton>
              </div>
            </>
          )}
        </MagicCard>
      </div>

      {/* Scene Timeline */}
      <MagicCard interactive={false} className="p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold">Storyboard Timeline ({totalSec}s total)</h2>
            <p className="text-xs text-[var(--text-muted)]">Reorder scenes, customize text overlays, and export edit plan JSON</p>
          </div>
          <div className="flex gap-2">
            <ShimmerButton
              size="sm"
              variant="secondary"
              onClick={() =>
                setClips((prev) => [
                  ...prev,
                  { id: String(Date.now()), label: `Scene ${prev.length + 1}`, durationSec: 5, overlayText: '', transition: 'Hard cut' },
                ])
              }
            >
              <Plus className="h-3.5 w-3.5" /> Add Clip
            </ShimmerButton>
            <ShimmerButton
              size="sm"
              onClick={() =>
                downloadFile(
                  JSON.stringify({ exportPreset, musicNote, clips }, null, 2),
                  'creatoros-timeline.json',
                  'application/json'
                )
              }
            >
              <Download className="h-3.5 w-3.5" /> Export JSON
            </ShimmerButton>
          </div>
        </div>

        <div className="space-y-2.5">
          {clips.map((c, idx) => (
            <div
              key={c.id}
              className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-3"
            >
              <input
                value={c.label}
                onChange={(e) => setClips((prev) => prev.map((x) => (x.id === c.id ? { ...x, label: e.target.value } : x)))}
                className="input-field py-1.5 text-xs sm:col-span-3"
              />
              <input
                type="number"
                min={1}
                value={c.durationSec}
                onChange={(e) =>
                  setClips((prev) =>
                    prev.map((x) => (x.id === c.id ? { ...x, durationSec: Math.max(1, Number(e.target.value)) } : x))
                  )
                }
                className="input-field py-1.5 text-xs sm:col-span-2"
                aria-label="Seconds"
              />
              <input
                value={c.overlayText}
                onChange={(e) => setClips((prev) => prev.map((x) => (x.id === c.id ? { ...x, overlayText: e.target.value } : x)))}
                placeholder="Text overlay..."
                className="input-field py-1.5 text-xs sm:col-span-3"
              />
              <select
                value={c.transition}
                onChange={(e) => setClips((prev) => prev.map((x) => (x.id === c.id ? { ...x, transition: e.target.value } : x)))}
                className="input-field py-1.5 text-xs sm:col-span-2"
              >
                <option>Hard cut</option>
                <option>Cross dissolve</option>
                <option>Whip pan</option>
                <option>Zoom punch</option>
                <option>Fade out</option>
              </select>
              <div className="flex items-center justify-end gap-1 sm:col-span-2">
                <button onClick={() => moveClip(idx, -1)} className="p-1.5 rounded-lg hover:bg-[var(--bg-card)] cursor-pointer"><ArrowUp className="h-3.5 w-3.5" /></button>
                <button onClick={() => moveClip(idx, 1)} className="p-1.5 rounded-lg hover:bg-[var(--bg-card)] cursor-pointer"><ArrowDown className="h-3.5 w-3.5" /></button>
                <button onClick={() => setClips((prev) => prev.filter((x) => x.id !== c.id))} className="p-1.5 rounded-lg text-red-400 hover:bg-red-500/10 cursor-pointer"><Trash2 className="h-3.5 w-3.5" /></button>
              </div>
            </div>
          ))}
        </div>
      </MagicCard>
    </div>
  );
};

/* ================= THUMBNAIL STUDIO (REAL CANVAS EXPORT) ================= */
const THUMB_PRESETS = [
  { id: 'yt', label: 'YouTube (1280×720)', w: 1280, h: 720 },
  { id: 'short', label: 'Shorts / TikTok (1080×1920)', w: 1080, h: 1920 },
  { id: 'fb', label: 'Facebook Cover (1200×630)', w: 1200, h: 630 },
];

const BG_TEMPLATES = [
  { name: 'Violet Nebula', c1: '#1E1B4B', c2: '#7C3AED', accent: '#3B82F6' },
  { name: 'Midnight Blue', c1: '#09090B', c2: '#1D4ED8', accent: '#38BDF8' },
  { name: 'Crimson Alert', c1: '#09090B', c2: '#B91C1C', accent: '#F59E0B' },
  { name: 'Emerald Tech', c1: '#052E16', c2: '#059669', accent: '#34D399' },
];

export const ThumbnailStudioPage: React.FC = () => {
  const { pushToast, addAsset } = useAppStore();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [preset, setPreset] = useState(THUMB_PRESETS[0]);
  const [bgTemplate, setBgTemplate] = useState(BG_TEMPLATES[0]);
  const [headline, setHeadline] = useState('STOP DOING THIS');
  const [subline, setSubline] = useState('CREATOR GUIDE 2026');
  const [textColor, setTextColor] = useState('#FFFFFF');
  const [accentColor, setAccentColor] = useState('#FACC15');
  const [fontFamily, setFontFamily] = useState('Inter, system-ui, sans-serif');
  const [layout, setLayout] = useState<'center' | 'left'>('center');
  const [bgImage, setBgImage] = useState<HTMLImageElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = preset.w;
    canvas.height = preset.h;

    // Background
    if (bgImage) {
      const scale = Math.max(preset.w / bgImage.width, preset.h / bgImage.height);
      const dw = bgImage.width * scale;
      const dh = bgImage.height * scale;
      ctx.drawImage(bgImage, (preset.w - dw) / 2, (preset.h - dh) / 2, dw, dh);
      ctx.fillStyle = 'rgba(9, 9, 11, 0.45)';
      ctx.fillRect(0, 0, preset.w, preset.h);
    } else {
      const grad = ctx.createLinearGradient(0, 0, preset.w, preset.h);
      grad.addColorStop(0, bgTemplate.c1);
      grad.addColorStop(0.65, bgTemplate.c2);
      grad.addColorStop(1, bgTemplate.accent);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, preset.w, preset.h);

      // Subtle glow circle
      const rad = ctx.createRadialGradient(
        preset.w * 0.78,
        preset.h * 0.25,
        20,
        preset.w * 0.78,
        preset.h * 0.25,
        preset.w * 0.45
      );
      rad.addColorStop(0, 'rgba(255,255,255,0.18)');
      rad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = rad;
      ctx.fillRect(0, 0, preset.w, preset.h);
    }

    // Badge
    const padX = layout === 'center' ? preset.w / 2 : Math.round(preset.w * 0.08);
    ctx.textAlign = layout === 'center' ? 'center' : 'left';
    ctx.textBaseline = 'middle';

    const subSize = Math.round(Math.min(preset.w, preset.h) * 0.06);
    if (subline.trim()) {
      ctx.font = `800 ${subSize}px ${fontFamily}`;
      ctx.fillStyle = accentColor;
      ctx.shadowColor = 'rgba(0,0,0,0.55)';
      ctx.shadowBlur = 16;
      ctx.fillText(subline.toUpperCase(), padX, preset.h * 0.34);
    }

    // Main Headline
    const headSize = Math.round(Math.min(preset.w, preset.h) * 0.145);
    ctx.font = `900 ${headSize}px ${fontFamily}`;
    ctx.fillStyle = textColor;
    ctx.shadowColor = 'rgba(0,0,0,0.7)';
    ctx.shadowBlur = 24;

    const words = headline.toUpperCase().split(/\s+/).filter(Boolean);
    const lines: string[] = [];
    let current = '';
    const maxW = preset.w * (layout === 'center' ? 0.86 : 0.78);
    for (const w of words) {
      const test = current ? `${current} ${w}` : w;
      if (ctx.measureText(test).width > maxW && current) {
        lines.push(current);
        current = w;
      } else {
        current = test;
      }
    }
    if (current) lines.push(current);

    const lineH = headSize * 1.08;
    const startY = preset.h * 0.56 - ((lines.length - 1) * lineH) / 2;
    lines.slice(0, 4).forEach((ln, i) => {
      ctx.fillText(ln, padX, startY + i * lineH);
    });
    ctx.shadowBlur = 0;
  }, [preset, bgTemplate, headline, subline, textColor, accentColor, fontFamily, layout, bgImage]);

  const handleUploadBg = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      setBgImage(img);
      pushToast('Background image loaded', 'success');
    };
    img.src = url;
  };

  const exportPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `creatoros-thumbnail-${preset.id}.png`;
    a.click();
    addAsset({
      type: 'thumbnail',
      title: headline || 'Thumbnail',
      content: `${preset.label} · ${subline}`,
      meta: { preset: preset.label },
      mode: 'canvas-export',
    });
    pushToast(`Exported ${preset.label} PNG`, 'success');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="CTR Packaging"
        title="Thumbnail Studio"
        description="Design bold YouTube thumbnails, Shorts covers, TikTok covers, and Facebook thumbnails right in your browser with instant full-resolution PNG export."
      />

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
        <MagicCard interactive={false} className="lg:col-span-2 p-5 space-y-3.5">
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Platform Size</label>
            <select
              value={preset.id}
              onChange={(e) => setPreset(THUMB_PRESETS.find((p) => p.id === e.target.value) || THUMB_PRESETS[0])}
              className="input-field"
            >
              {THUMB_PRESETS.map((p) => (
                <option key={p.id} value={p.id}>{p.label}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Headline Text (2–4 words work best)</label>
            <input value={headline} onChange={(e) => setHeadline(e.target.value)} className="input-field" />
          </div>

          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Top Kicker / Badge Text</label>
            <input value={subline} onChange={(e) => setSubline(e.target.value)} className="input-field" />
          </div>

          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1.5">Background Template</label>
            <div className="grid grid-cols-2 gap-2">
              {BG_TEMPLATES.map((t) => (
                <button
                  key={t.name}
                  onClick={() => {
                    setBgImage(null);
                    setBgTemplate(t);
                  }}
                  className={`rounded-lg p-2 text-[11px] font-medium text-white border cursor-pointer ${
                    !bgImage && bgTemplate.name === t.name ? 'border-white' : 'border-transparent'
                  }`}
                  style={{ background: `linear-gradient(135deg, ${t.c1}, ${t.c2}, ${t.accent})` }}
                >
                  {t.name}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <label className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 py-2 text-xs cursor-pointer">
              <Upload className="h-3.5 w-3.5 text-violet-400" /> Upload Background
              <input type="file" accept="image/*" onChange={handleUploadBg} className="hidden" />
            </label>
            {bgImage && (
              <ShimmerButton size="sm" variant="ghost" onClick={() => setBgImage(null)}>
                Clear Image
              </ShimmerButton>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Headline Color</label>
              <input type="color" value={textColor} onChange={(e) => setTextColor(e.target.value)} className="h-9 w-full rounded-lg bg-transparent cursor-pointer" />
            </div>
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Accent Color</label>
              <input type="color" value={accentColor} onChange={(e) => setAccentColor(e.target.value)} className="h-9 w-full rounded-lg bg-transparent cursor-pointer" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Font</label>
              <select value={fontFamily} onChange={(e) => setFontFamily(e.target.value)} className="input-field text-xs">
                <option value="Inter, system-ui, sans-serif">Inter Bold</option>
                <option value="Impact, Haettenschweiler, sans-serif">Impact Punch</option>
                <option value="Georgia, serif">Editorial Serif</option>
                <option value="monospace">Tech Mono</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Layout</label>
              <select value={layout} onChange={(e) => setLayout(e.target.value as 'center' | 'left')} className="input-field text-xs">
                <option value="center">Centered</option>
                <option value="left">Left Aligned</option>
              </select>
            </div>
          </div>

          <ShimmerButton onClick={exportPng} className="w-full">
            <Download className="h-4 w-4" /> Export Full-Res PNG ({preset.w}×{preset.h})
          </ShimmerButton>
        </MagicCard>

        <MagicCard interactive={false} className="lg:col-span-3 p-5 flex flex-col items-center justify-center">
          <div className="w-full flex items-center justify-center rounded-2xl bg-black/50 p-3 border border-[var(--border-subtle)] overflow-hidden">
            <canvas
              ref={canvasRef}
              className="max-w-full max-h-[520px] h-auto w-auto rounded-lg shadow-2xl"
            />
          </div>
          <p className="mt-3 text-[11px] text-[var(--text-muted)]">
            Live HTML5 Canvas preview · Exports crisp {preset.w}×{preset.h} PNG directly on your device.
          </p>
        </MagicCard>
      </div>
    </div>
  );
};
