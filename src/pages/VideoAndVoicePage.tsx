import React, { useEffect, useState } from 'react';
import {
  Copy,
  Download,
  Loader2,
  Mic,
  Play,
  Plus,
  Square,
  Trash2,
  Video,
  Volume2,
} from 'lucide-react';
import {
  HonestyCallout,
  MagicCard,
  PageHeader,
  ShimmerButton,
  StatusBadge,
} from '../components/ui/Primitives';
import { generateElevenLabsAudio } from '../lib/aiClient';
import { useAppStore } from '../store/useAppStore';

/* ================= VIDEO GENERATOR ================= */
interface SceneShot {
  id: string;
  sceneNumber: number;
  duration: string;
  visualPrompt: string;
  cameraMove: string;
  voiceoverLine: string;
}

export const VideoGeneratorPage: React.FC = () => {
  const { addAsset, assets, deleteAsset, pushToast, logAgentRun } = useAppStore();
  const [mode, setMode] = useState<'text-to-video' | 'image-to-video'>('text-to-video');
  const [aspect, setAspect] = useState<'16:9' | '9:16' | '1:1'>('9:16');
  const [videoStyle, setVideoStyle] = useState('Cinematic B-roll');
  const [title, setTitle] = useState('');
  const [scenes, setScenes] = useState<SceneShot[]>([
    {
      id: '1',
      sceneNumber: 1,
      duration: '4s',
      visualPrompt: 'Dramatic wide opening shot establishing the main subject with crisp lighting',
      cameraMove: 'Slow push-in dolly',
      voiceoverLine: 'Opening hook line...',
    },
    {
      id: '2',
      sceneNumber: 2,
      duration: '5s',
      visualPrompt: 'Close-up detail shot illustrating the core idea clearly',
      cameraMove: 'Subtle pan right',
      voiceoverLine: 'Main insight line...',
    },
  ]);

  const savedVideos = assets.filter((a) => a.type === 'video-prompt');

  const addScene = () => {
    const num = scenes.length + 1;
    setScenes((prev) => [
      ...prev,
      {
        id: String(Date.now()),
        sceneNumber: num,
        duration: '5s',
        visualPrompt: '',
        cameraMove: 'Static tripod lock',
        voiceoverLine: '',
      },
    ]);
  };

  const updateScene = (id: string, patch: Partial<SceneShot>) => {
    setScenes((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  };

  const removeScene = (id: string) => {
    setScenes((prev) => prev.filter((s) => s.id !== id).map((s, i) => ({ ...s, sceneNumber: i + 1 })));
  };

  const buildSpec = () =>
    `CREATOROS VIDEO SHOT LIST (${mode.toUpperCase()} | ${aspect} | ${videoStyle})\nTITLE: ${title || 'Untitled Video'}\n\n` +
    scenes
      .map(
        (s) =>
          `SCENE ${s.sceneNumber} (${s.duration})\nCamera: ${s.cameraMove}\nPrompt: ${s.visualPrompt}\nVoiceover: ${s.voiceoverLine}`
      )
      .join('\n\n');

  const handleSave = () => {
    const spec = buildSpec();
    addAsset({
      type: 'video-prompt',
      title: title.trim() || `Shot list (${scenes.length} scenes)`,
      content: spec,
      meta: { aspect, mode, style: videoStyle },
      mode: 'local-template',
    });
    logAgentRun('video-generation', {
      status: 'Template',
      mode: 'local-template',
      provider: 'Scene Shot-List Builder',
      summary: `${aspect} · ${scenes.length} scenes`,
    });
    pushToast('Saved video shot list', 'success');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Motion & Scenes"
        title="AI Video Generator"
        description="Plan scene-by-scene text-to-video and image-to-video production packages with camera movement, aspect ratios, and narration sync."
      />

      <HonestyCallout title="Transparent Video Rendering Status" tone="warning">
        No live video-rendering API key is connected inside this static Cloudflare Pages build. CreatorOS AI builds complete shot-list prompt packs you can copy directly into your preferred free-tier video tool — it will never pretend a video file was rendered when it was not.
      </HonestyCallout>

      <MagicCard interactive={false} className="p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="sm:col-span-2">
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Project / Video Title</label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. 3 Science Facts About Deep Sea Light"
              className="input-field"
            />
          </div>
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Workflow Mode</label>
            <select
              value={mode}
              onChange={(e) => setMode(e.target.value as 'text-to-video' | 'image-to-video')}
              className="input-field"
            >
              <option value="text-to-video">Text-to-Video</option>
              <option value="image-to-video">Image-to-Video</option>
            </select>
          </div>
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Aspect Ratio</label>
            <div className="grid grid-cols-3 gap-1.5">
              {(['16:9', '9:16', '1:1'] as const).map((r) => (
                <button
                  key={r}
                  onClick={() => setAspect(r)}
                  className={`rounded-lg py-2 text-xs font-medium cursor-pointer ${
                    aspect === r
                      ? 'bg-violet-500 text-white'
                      : 'border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div>
          <label className="block text-xs text-[var(--text-secondary)] mb-1">Visual Style</label>
          <input
            value={videoStyle}
            onChange={(e) => setVideoStyle(e.target.value)}
            className="input-field sm:max-w-xs"
          />
        </div>

        <div className="space-y-3">
          {scenes.map((s) => (
            <div
              key={s.id}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/50 p-3.5 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <StatusBadge tone="violet">Scene {s.sceneNumber}</StatusBadge>
                  <input
                    value={s.duration}
                    onChange={(e) => updateScene(s.id, { duration: e.target.value })}
                    className="input-field w-20 py-1 px-2 text-xs"
                    aria-label="Duration"
                  />
                </div>
                {scenes.length > 1 && (
                  <button
                    onClick={() => removeScene(s.id)}
                    className="text-red-400 hover:text-red-300 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                <textarea
                  rows={2}
                  value={s.visualPrompt}
                  onChange={(e) => updateScene(s.id, { visualPrompt: e.target.value })}
                  placeholder="Visual prompt for this scene..."
                  className="input-field text-xs"
                />
                <div className="space-y-2">
                  <select
                    value={s.cameraMove}
                    onChange={(e) => updateScene(s.id, { cameraMove: e.target.value })}
                    className="input-field text-xs py-1.5"
                  >
                    <option>Slow push-in dolly</option>
                    <option>Slow pull-out reveal</option>
                    <option>Subtle pan right</option>
                    <option>Orbit around subject</option>
                    <option>Static tripod lock</option>
                    <option>Handheld kinetic tracking</option>
                  </select>
                  <input
                    value={s.voiceoverLine}
                    onChange={(e) => updateScene(s.id, { voiceoverLine: e.target.value })}
                    placeholder="Matching voiceover line..."
                    className="input-field text-xs py-1.5"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap gap-2">
          <ShimmerButton variant="secondary" size="sm" onClick={addScene}>
            <Plus className="h-3.5 w-3.5" /> Add Scene
          </ShimmerButton>
          <ShimmerButton size="sm" onClick={handleSave}>
            <Video className="h-3.5 w-3.5" /> Save Shot List
          </ShimmerButton>
          <ShimmerButton
            size="sm"
            variant="secondary"
            onClick={() => {
              navigator.clipboard?.writeText(buildSpec());
              pushToast('Copied full shot list', 'success');
            }}
          >
            <Copy className="h-3.5 w-3.5" /> Copy All Prompts
          </ShimmerButton>
        </div>
      </MagicCard>

      {savedVideos.length > 0 && (
        <MagicCard interactive={false} className="p-5">
          <h2 className="text-sm font-semibold mb-3">Saved Shot Lists ({savedVideos.length})</h2>
          <div className="space-y-2">
            {savedVideos.map((v) => (
              <div
                key={v.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-3"
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold truncate">{v.title}</p>
                  <p className="text-[10px] text-[var(--text-muted)]">
                    {v.meta.aspect} · {v.meta.mode} · {new Date(v.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <ShimmerButton
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      navigator.clipboard?.writeText(v.content);
                      pushToast('Shot list copied', 'success');
                    }}
                  >
                    Copy
                  </ShimmerButton>
                  <button
                    onClick={() => deleteAsset(v.id)}
                    className="text-red-400 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </MagicCard>
      )}
    </div>
  );
};

/* ================= VOICE GENERATOR ================= */
const ELEVENLABS_VOICES = [
  { id: 'JBFqnCBsd6RMkjVDRZzb', name: 'George (Warm Narrative)' },
  { id: 'EXAVITQu4vr4xnSDxMaL', name: 'Sarah (Clear Explainer)' },
  { id: 'onwK4e9ZLuTAKqWW03F9', name: 'Daniel (Documentary)' },
  { id: 'XB0fDUnXU5powFXDhCwa', name: 'Charlotte (Conversational)' },
];

export const VoiceGeneratorPage: React.FC = () => {
  const { settings, pushToast, logAgentRun, setActivePage } = useAppStore();
  const [text, setText] = useState('');
  const [speed, setSpeed] = useState(1.0);
  const [stability, setStability] = useState(0.5);
  const [voiceId, setVoiceId] = useState(ELEVENLABS_VOICES[0].id);
  const [browserVoices, setBrowserVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedBrowserVoice, setSelectedBrowserVoice] = useState('');
  const [speaking, setSpeaking] = useState(false);
  const [generatingAudio, setGeneratingAudio] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);

  const hasElevenLabsKey = Boolean(settings.apiKeys.elevenlabs?.trim());

  useEffect(() => {
    const loadVoices = () => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
      const list = window.speechSynthesis.getVoices();
      setBrowserVoices(list);
      if (list.length && !selectedBrowserVoice) {
        setSelectedBrowserVoice(list[0].name);
      }
    };
    loadVoices();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }
  }, [selectedBrowserVoice]);

  const handleBrowserSpeak = () => {
    if (!text.trim()) {
      pushToast('Enter narration text first.', 'warning');
      return;
    }
    if (!('speechSynthesis' in window)) {
      pushToast('Web Speech API is not supported in this browser.', 'error');
      return;
    }
    window.speechSynthesis.cancel();
    const utt = new SpeechSynthesisUtterance(text);
    const chosen = browserVoices.find((v) => v.name === selectedBrowserVoice);
    if (chosen) utt.voice = chosen;
    utt.rate = speed;
    utt.onend = () => setSpeaking(false);
    utt.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(utt);
  };

  const handleStopSpeak = () => {
    window.speechSynthesis?.cancel();
    setSpeaking(false);
  };

  const handleGenerateMp3 = async () => {
    if (!text.trim()) {
      pushToast('Enter narration text first.', 'warning');
      return;
    }
    if (!hasElevenLabsKey) {
      pushToast('Add your ElevenLabs API key in Settings to generate downloadable MP3 audio.', 'warning');
      setActivePage('settings');
      return;
    }
    setGeneratingAudio(true);
    try {
      const { blobUrl } = await generateElevenLabsAudio(
        text,
        voiceId,
        settings.apiKeys.elevenlabs,
        stability
      );
      setAudioUrl(blobUrl);
      logAgentRun('voice-generation', {
        status: 'Completed',
        mode: 'live-api',
        provider: 'ElevenLabs API',
        summary: `Generated MP3 (${text.length} chars)`,
      });
      pushToast('Full MP3 audio ready to play & download!', 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'ElevenLabs generation failed';
      pushToast(msg, 'error');
    } finally {
      setGeneratingAudio(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Audio & Narration"
        title="AI Voice Generator"
        description="Test pacing with built-in browser read-aloud, or connect your ElevenLabs key to generate full playable and downloadable MP3 narration directly inside CreatorOS AI."
      />

      <HonestyCallout title="Audio Playback Honesty">
        Browser Web Speech is clearly labeled as a free <strong>preview-only</strong> read-aloud tool (no downloadable file). When you configure an ElevenLabs key (10,000–20,000 free monthly chars on their free tier), CreatorOS AI plays and downloads the complete generated MP3 file right here — never redirecting you to paid audio apps.
      </HonestyCallout>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <MagicCard interactive={false} className="p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">Narration Script</h2>
            <span className="text-[11px] text-[var(--text-muted)]">{text.length} chars</span>
          </div>
          <textarea
            rows={7}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Paste your voiceover script here..."
            className="input-field"
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">
                Speed: {speed.toFixed(2)}×
              </label>
              <input
                type="range"
                min={0.7}
                max={1.4}
                step={0.05}
                value={speed}
                onChange={(e) => setSpeed(Number(e.target.value))}
                className="w-full accent-violet-500"
              />
            </div>
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">
                Stability (ElevenLabs): {stability.toFixed(2)}
              </label>
              <input
                type="range"
                min={0.1}
                max={1}
                step={0.05}
                value={stability}
                onChange={(e) => setStability(Number(e.target.value))}
                className="w-full accent-blue-500"
              />
            </div>
          </div>

          <div className="border-t border-[var(--border-subtle)] pt-3 space-y-3">
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">
                Free Preview Voice (Browser Web Speech)
              </label>
              <select
                value={selectedBrowserVoice}
                onChange={(e) => setSelectedBrowserVoice(e.target.value)}
                className="input-field text-xs"
              >
                {browserVoices.length === 0 ? (
                  <option>Default device voice</option>
                ) : (
                  browserVoices.slice(0, 40).map((v) => (
                    <option key={v.name} value={v.name}>
                      {v.name} ({v.lang})
                    </option>
                  ))
                )}
              </select>
            </div>
            <div className="flex flex-wrap gap-2">
              {!speaking ? (
                <ShimmerButton variant="secondary" size="sm" onClick={handleBrowserSpeak}>
                  <Play className="h-3.5 w-3.5" /> Preview Read-Aloud (Free)
                </ShimmerButton>
              ) : (
                <ShimmerButton variant="danger" size="sm" onClick={handleStopSpeak}>
                  <Square className="h-3.5 w-3.5" /> Stop Preview
                </ShimmerButton>
              )}
            </div>
          </div>
        </MagicCard>

        <MagicCard interactive={false} className="p-5 space-y-4 flex flex-col">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">Full Audio Generation (ElevenLabs BYOK)</h2>
            <StatusBadge tone={hasElevenLabsKey ? 'green' : 'amber'}>
              {hasElevenLabsKey ? 'Key Configured' : 'Key Required'}
            </StatusBadge>
          </div>

          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Voice Preset</label>
            <select
              value={voiceId}
              onChange={(e) => setVoiceId(e.target.value)}
              className="input-field"
            >
              {ELEVENLABS_VOICES.map((v) => (
                <option key={v.id} value={v.id}>{v.name}</option>
              ))}
            </select>
          </div>

          <ShimmerButton disabled={generatingAudio} onClick={handleGenerateMp3}>
            {generatingAudio ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mic className="h-4 w-4" />}
            {generatingAudio ? 'Generating MP3...' : 'Generate Complete Audio File'}
          </ShimmerButton>

          <div className="flex-1 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-5 flex flex-col items-center justify-center min-h-[180px]">
            {audioUrl ? (
              <div className="w-full space-y-4">
                <div className="flex items-center gap-2 text-emerald-400 text-xs font-medium">
                  <Volume2 className="h-4 w-4" /> Full generated MP3 ready
                </div>
                <audio controls src={audioUrl} className="w-full" />
                <a
                  href={audioUrl}
                  download={`creatoros-voiceover-${Date.now()}.mp3`}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#3B82F6] px-4 py-2 text-xs font-semibold text-white"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download MP3
                </a>
              </div>
            ) : (
              <div className="text-center space-y-1.5">
                <Mic className="h-8 w-8 text-[var(--text-muted)] mx-auto" />
                <p className="text-xs text-[var(--text-secondary)]">
                  Complete generated MP3 player appears here.
                </p>
                {!hasElevenLabsKey && (
                  <button
                    onClick={() => setActivePage('settings')}
                    className="text-xs text-violet-400 hover:underline cursor-pointer"
                  >
                    Configure ElevenLabs key in Settings →
                  </button>
                )}
              </div>
            )}
          </div>
        </MagicCard>
      </div>
    </div>
  );
};
