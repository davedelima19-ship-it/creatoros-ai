import React, { useEffect, useMemo, useState } from 'react';
import {
  Copy,
  Download,
  ExternalLink,
  FileCode2,
  Film,
  Plus,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { ScenePromptTemplates } from '../components/ScenePromptTemplates';
import {
  HonestyCallout,
  MagicCard,
  Modal,
  PageHeader,
  ShimmerButton,
  StatusBadge,
} from '../components/ui/Primitives';
import {
  BUILTIN_CLAUDE_TEMPLATES,
  buildClaudeSkillPrompt,
  type ClaudeSkillTemplate,
} from '../data/claudeTemplates';
import { generateTextWithFallback, getActiveTextProvider } from '../lib/aiClient';
import { useAppStore } from '../store/useAppStore';

const CUSTOM_TEMPLATES_KEY = 'creatoros_claude_templates_v1';

interface SampleSlot {
  url?: string;
  fileName?: string;
  externalUrl?: string;
}

export const ClaudeTemplatesPage: React.FC = () => {
  const { settings, pushToast, addProject, channels } = useAppStore();
  const [activeTab, setActiveTab] = useState<'skills' | 'scenes'>('skills');
  const [customTemplates, setCustomTemplates] = useState<ClaudeSkillTemplate[]>(() => {
    try {
      const raw = localStorage.getItem(CUSTOM_TEMPLATES_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const allTemplates = useMemo(
    () => [...BUILTIN_CLAUDE_TEMPLATES, ...customTemplates],
    [customTemplates]
  );

  const [selectedId, setSelectedId] = useState<string>(BUILTIN_CLAUDE_TEMPLATES[0].id);
  const selected = allTemplates.find((t) => t.id === selectedId) || BUILTIN_CLAUDE_TEMPLATES[0];

  const [language, setLanguage] = useState<'English' | 'Tagalog'>('English');
  const [startMode, setStartMode] = useState<'ideas' | 'script' | 'voiceover'>('ideas');
  const [duration, setDuration] = useState(selected.durationOptions[0]);
  const [topic, setTopic] = useState('');
  const [scriptText, setScriptText] = useState('');
  const [voiceoverFileName, setVoiceoverFileName] = useState('');
  const [generatedIdeas, setGeneratedIdeas] = useState('');
  const [loadingIdeas, setLoadingIdeas] = useState(false);

  // Example video slots (English + Tagalog) per template (local preview or hosted URL)
  const [samples, setSamples] = useState<Record<string, { English?: SampleSlot; Tagalog?: SampleSlot }>>({});
  const [externalLinks, setExternalLinks] = useState<Record<string, { English?: string; Tagalog?: string }>>(() => {
    try {
      const raw = localStorage.getItem('creatoros_template_sample_links_v1');
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });

  // Custom template modal
  const [addOpen, setAddOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newAspect, setNewAspect] = useState<'9:16' | '16:9'>('9:16');
  const [newDesc, setNewDesc] = useState('');
  const [newSkillText, setNewSkillText] = useState('');
  const [newKitName, setNewKitName] = useState('');

  useEffect(() => {
    setDuration(selected.durationOptions[0]);
  }, [selected.id, selected.durationOptions]);

  useEffect(() => {
    try {
      localStorage.setItem(CUSTOM_TEMPLATES_KEY, JSON.stringify(customTemplates));
    } catch {
      // Ignore quota
    }
  }, [customTemplates]);

  useEffect(() => {
    try {
      localStorage.setItem('creatoros_template_sample_links_v1', JSON.stringify(externalLinks));
    } catch {
      // Ignore quota
    }
  }, [externalLinks]);

  const activeProvider = getActiveTextProvider(settings);

  const builtPrompt = useMemo(
    () =>
      buildClaudeSkillPrompt({
        template: selected,
        language,
        startMode,
        duration,
        topic,
        scriptText,
        hasVoiceoverNote: voiceoverFileName,
        englishSampleUrl: externalLinks[selected.id]?.English,
        tagalogSampleUrl: externalLinks[selected.id]?.Tagalog,
      }),
    [selected, language, startMode, duration, topic, scriptText, voiceoverFileName, externalLinks]
  );

  const handleSampleVideoUpload = (lang: 'English' | 'Tagalog', file?: File) => {
    if (!file) return;
    if (!file.type.startsWith('video/')) {
      pushToast('Please select a video file (.mp4, .mov, .webm).', 'warning');
      return;
    }
    const url = URL.createObjectURL(file);
    setSamples((prev) => ({
      ...prev,
      [selected.id]: {
        ...(prev[selected.id] || {}),
        [lang]: { url, fileName: file.name },
      },
    }));
    pushToast(`Loaded ${lang} example video preview: ${file.name}`, 'success');
  };

  const handleAutoDraftIdeas = async () => {
    setLoadingIdeas(true);
    const res = await generateTextWithFallback(
      `Using the "${selected.name}" (${selected.aspect}) template in ${language}, generate 10 original curiosity-driven video ideas${topic.trim() ? ` about "${topic.trim()}"` : ''}.\nFor each give: Title, Hook line (${language}), Twist/Payoff, and 2 visual moments.\nSay honestly whether each fact is documented history, science, or folklore — do NOT invent statistics.`,
      `You are pitching ideas for the ${selected.name} Claude template in ${language}. Keep everything original and accurate.`,
      settings,
      () =>
        `10 STARTER IDEA SLOTS (${selected.name} · ${language})\n` +
        `Mode: Local worksheet (no free AI API key configured in Settings yet)\n\n` +
        `To auto-generate 10 fresh ${language} ideas right here inside CreatorOS AI, either:\n` +
        `• Add a free Gemini / Groq / OpenRouter key in Settings, OR\n` +
        `• Tap "Copy Claude Prompt" below and paste into Claude to run the full SKILL directly!`
    );
    setGeneratedIdeas(res.text);
    setLoadingIdeas(false);
    pushToast(
      res.mode === 'live-api' ? `Generated 10 ${language} ideas via ${res.providerName}` : 'Created local idea worksheet',
      'success'
    );
  };

  const handleUploadSkillFile = (file?: File) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setNewSkillText(String(reader.result || ''));
      if (!newName.trim()) {
        setNewName(file.name.replace(/\.(md|txt)$/i, ''));
      }
      pushToast(`Loaded ${file.name}`, 'success');
    };
    reader.readAsText(file);
  };

  const handleCreateCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const slug = newName.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const created: ClaudeSkillTemplate = {
      id: `custom-${Date.now()}`,
      name: newName.trim(),
      slug,
      aspect: newAspect,
      resolution: newAspect === '9:16' ? '1080×1920 · 30 fps' : '1920×1080 · 30 fps',
      durationOptions: ['30 s', '60 s', '3 min', '5 min'],
      description: newDesc.trim() || 'Custom uploaded Claude SKILL template.',
      lookSummary: 'Defined by your uploaded SKILL.md instructions.',
      skillContent: newSkillText.trim(),
      kitFilename: newKitName.trim() || undefined,
      custom: true,
      stages: [
        'Stage 1: Intake & language choice (English / Tagalog)',
        'Stage 2: Generate ideas or accept your script',
        'Stage 3: Record or upload voiceover',
        'Stage 4: Hand off prompt + SKILL.md + kit to Claude to render MP4',
      ],
      wordRate: 'Follows your uploaded SKILL.md pacing rules',
      audioRule: 'Follows your uploaded SKILL.md audio mix rules',
      requirements: 'Upload your SKILL.md + optional kit files directly into Claude.',
    };
    setCustomTemplates((prev) => [created, ...prev]);
    setSelectedId(created.id);
    setNewName('');
    setNewDesc('');
    setNewSkillText('');
    setNewKitName('');
    setAddOpen(false);
    pushToast(`Added custom template "${created.name}"`, 'success');
  };

  const handleDeleteCustom = (id: string) => {
    setCustomTemplates((prev) => prev.filter((t) => t.id !== id));
    if (selectedId === id) setSelectedId(BUILTIN_CLAUDE_TEMPLATES[0].id);
    pushToast('Removed custom template', 'info');
  };

  const saveToQueue = () => {
    addProject({
      topic: `${topic.trim() || selected.name} (${language})`,
      channelName: channels[0]?.name || 'General Workspace',
      platform: selected.aspect === '9:16' ? 'YouTube Shorts' : 'YouTube',
      format: `${selected.name} (${language})`,
      status: 'Idea',
      content: `${builtPrompt}${generatedIdeas ? `\n\n--- IDEAS ---\n${generatedIdeas}` : ''}`,
      source: 'template',
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Claude Video Kits & Flow Prompts"
        title="Templates & Cloud Render"
        description="Use your uploaded Claude SKILL kits (English & Tagalog), generate 4-scene Google Flow / Gemini / ChatGPT prompts, or trigger free GitHub Actions MP4 rendering."
        actions={
          <ShimmerButton onClick={() => setAddOpen(true)}>
            <Plus className="h-4 w-4" /> Add Custom SKILL
          </ShimmerButton>
        }
      />

      {/* Mode Switcher */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setActiveTab('skills')}
          className={`rounded-xl px-4 py-2 text-xs font-semibold transition cursor-pointer ${
            activeTab === 'skills'
              ? 'bg-gradient-to-r from-[#8B5CF6] to-[#3B82F6] text-white shadow-md shadow-violet-500/20'
              : 'border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          Claude SKILL Kits ({allTemplates.length})
        </button>
        <button
          onClick={() => setActiveTab('scenes')}
          className={`rounded-xl px-4 py-2 text-xs font-semibold transition cursor-pointer ${
            activeTab === 'scenes'
              ? 'bg-gradient-to-r from-[#8B5CF6] to-[#3B82F6] text-white shadow-md shadow-violet-500/20'
              : 'border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          4-Scene Flow Prompts & Cloud Render
        </button>
      </div>

      {activeTab === 'scenes' ? (
        <ScenePromptTemplates />
      ) : (
      <>
      <HonestyCallout title="How Rendering Works (Honest Architecture)">
        Both <strong>cartoon-audio-short</strong> (Three.js + Playwright + ffmpeg) and <strong>reachmora-2d-longform</strong> (skia-python + sherpa-onnx + ffmpeg) need a full Python/Chromium/ffmpeg runtime — a static Cloudflare Pages browser tab cannot render those MP4s itself. CreatorOS AI <strong>hosts your SKILL & kit files for 1-tap download</strong>, drafts ideas/scripts automatically when an API key is connected, and hands a complete <strong>English or Tagalog</strong> launch prompt straight to <strong>Claude</strong> to render the finished MP4.
      </HonestyCallout>

      {/* Template Selector Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {allTemplates.map((tpl) => {
          const isActive = tpl.id === selected.id;
          return (
            <MagicCard
              key={tpl.id}
              onClick={() => setSelectedId(tpl.id)}
              className={`p-4 cursor-pointer flex flex-col gap-3 ${
                isActive ? 'border-violet-500/60 bg-violet-500/8' : ''
              }`}
            >
              {tpl.previewImageUrl && (
                <img
                  src={tpl.previewImageUrl}
                  alt={`${tpl.name} example stills`}
                  className="w-full h-36 object-cover rounded-xl border border-[var(--border-subtle)]"
                />
              )}
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h2 className="text-sm font-semibold text-[var(--text-primary)]">{tpl.name}</h2>
                  <p className="text-[11px] text-[var(--text-muted)]">
                    {tpl.aspect} · {tpl.resolution}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <StatusBadge tone={tpl.custom ? 'blue' : 'violet'}>
                    {tpl.custom ? 'Custom' : 'Installed'}
                  </StatusBadge>
                  {tpl.custom && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteCustom(tpl.id);
                      }}
                      className="text-red-400 cursor-pointer"
                      aria-label="Delete custom template"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
              <p className="text-xs text-[var(--text-secondary)] line-clamp-3 flex-1">{tpl.description}</p>
              {tpl.credit && (
                <p className="text-[10px] font-medium text-emerald-400">{tpl.credit}</p>
              )}
            </MagicCard>
          );
        })}
      </div>

      {/* Selected Template Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
        {/* Left: Controls, Downloads & Example Videos */}
        <div className="lg:col-span-2 space-y-4">
          <MagicCard interactive={false} className="p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold">{selected.name}</h2>
              <StatusBadge tone="violet">{selected.aspect}</StatusBadge>
            </div>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{selected.lookSummary}</p>

            {/* Download Kit & SKILL buttons */}
            {(selected.kitUrl || selected.skillUrl) && (
              <div className="flex flex-wrap gap-2">
                {selected.kitUrl && (
                  <a
                    href={selected.kitUrl}
                    download={selected.kitFilename}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#3B82F6] px-3.5 py-2 text-xs font-semibold text-white hover:brightness-110"
                  >
                    <Download className="h-3.5 w-3.5" /> Download Kit (.zip)
                  </a>
                )}
                {selected.skillUrl && (
                  <a
                    href={selected.skillUrl}
                    download={`${selected.slug}-SKILL.md`}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-violet-500/40"
                  >
                    <FileCode2 className="h-3.5 w-3.5 text-violet-400" /> Download SKILL.md
                  </a>
                )}
              </div>
            )}

            {/* Stages */}
            <div className="space-y-1.5 pt-2 border-t border-[var(--border-subtle)]">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Template Pipeline
              </p>
              {selected.stages.map((st) => (
                <p key={st} className="text-xs text-[var(--text-secondary)]">• {st}</p>
              ))}
              <p className="pt-1 text-[10px] text-[var(--text-muted)]">{selected.requirements}</p>
            </div>
          </MagicCard>

          {/* Example Videos (English & Tagalog Slots) */}
          <MagicCard interactive={false} className="p-5 space-y-4">
            <div>
              <h3 className="text-sm font-semibold">Example Videos (English & Tagalog)</h3>
              <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                No .mp4 video files were included in your last upload yet. Preview your English & Tagalog sample videos locally or save a hosted link for reference.
              </p>
            </div>

            {(['English', 'Tagalog'] as const).map((lang) => {
              const slot = samples[selected.id]?.[lang];
              return (
                <div key={lang} className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/55 p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
                      <Film className="h-3.5 w-3.5 text-violet-400" /> {lang} Example
                    </span>
                    <label className="text-[11px] font-medium text-violet-400 hover:underline cursor-pointer">
                      {slot?.fileName ? 'Change video' : 'Attach .mp4 preview'}
                      <input
                        type="file"
                        accept="video/*"
                        onChange={(e) => handleSampleVideoUpload(lang, e.target.files?.[0])}
                        className="hidden"
                      />
                    </label>
                  </div>
                  {slot?.url ? (
                    <video src={slot.url} controls className="w-full max-h-48 rounded-lg bg-black" />
                  ) : (
                    <input
                      value={externalLinks[selected.id]?.[lang] || ''}
                      onChange={(e) =>
                        setExternalLinks((prev) => ({
                          ...prev,
                          [selected.id]: {
                            ...(prev[selected.id] || {}),
                            [lang]: e.target.value,
                          },
                        }))
                      }
                      placeholder={`Optional: paste hosted ${lang} sample video link...`}
                      className="input-field text-[11px] py-1.5"
                    />
                  )}
                </div>
              );
            })}
          </MagicCard>
        </div>

        {/* Right: Language & Claude Prompt Builder */}
        <div className="lg:col-span-3 space-y-4">
          <MagicCard interactive={false} className="p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold">Generate & Hand Off to Claude</h2>
              <StatusBadge tone={activeProvider.hasKey ? 'green' : 'amber'}>
                {activeProvider.hasKey ? activeProvider.name : 'Handoff Ready'}
              </StatusBadge>
            </div>

            {/* Language switch */}
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1.5">Video Language</label>
              <div className="grid grid-cols-2 gap-2">
                {(['English', 'Tagalog'] as const).map((lang) => (
                  <button
                    key={lang}
                    onClick={() => setLanguage(lang)}
                    className={`rounded-xl border py-2.5 text-xs font-semibold transition cursor-pointer ${
                      language === lang
                        ? 'border-violet-500 bg-gradient-to-r from-violet-500/20 to-blue-500/15 text-[var(--text-primary)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {lang === 'English' ? 'English Template' : 'Tagalog / Filipino Template'}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-[var(--text-secondary)] mb-1">Starting Point</label>
                <select
                  value={startMode}
                  onChange={(e) => setStartMode(e.target.value as 'ideas' | 'script' | 'voiceover')}
                  className="input-field text-xs"
                >
                  <option value="ideas">Need 10 ideas + script</option>
                  <option value="script">I have a script (need voiceover)</option>
                  <option value="voiceover">Voiceover ready (build MP4 now)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-[var(--text-secondary)] mb-1">Target Length</label>
                <select
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                  className="input-field text-xs"
                >
                  {selected.durationOptions.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Topic / Niche (optional)</label>
              <input
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder={
                  language === 'Tagalog'
                    ? 'e.g. Bakit hindi na natutulog ang pating? o kwentong kasaysayan'
                    : 'e.g. Why ancient bridges lasted 2,000 years'
                }
                className="input-field"
              />
            </div>

            {startMode === 'script' && (
              <div>
                <label className="block text-xs text-[var(--text-secondary)] mb-1">Paste Your Script</label>
                <textarea
                  rows={4}
                  value={scriptText}
                  onChange={(e) => setScriptText(e.target.value)}
                  placeholder="Paste your narration script here..."
                  className="input-field text-xs"
                />
              </div>
            )}

            {startMode === 'voiceover' && (
              <div>
                <label className="block text-xs text-[var(--text-secondary)] mb-1">Voiceover Filename (reminder)</label>
                <input
                  value={voiceoverFileName}
                  onChange={(e) => setVoiceoverFileName(e.target.value)}
                  placeholder="e.g. tagalog-voiceover.mp3"
                  className="input-field text-xs"
                />
              </div>
            )}

            {/* Ready Claude Prompt */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-[var(--text-secondary)]">
                  Ready-to-Paste Claude Launch Prompt
                </label>
                <button
                  onClick={() => {
                    navigator.clipboard?.writeText(builtPrompt);
                    pushToast('Copied Claude launch prompt!', 'success');
                  }}
                  className="inline-flex items-center gap-1 text-xs text-violet-400 hover:underline cursor-pointer"
                >
                  <Copy className="h-3.5 w-3.5" /> Copy
                </button>
              </div>
              <textarea
                readOnly
                rows={10}
                value={builtPrompt}
                className="input-field font-mono text-[11px] leading-relaxed"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <ShimmerButton
                onClick={() => {
                  navigator.clipboard?.writeText(builtPrompt);
                  pushToast('Prompt copied — now attach your SKILL/kit + voiceover in Claude!', 'success');
                }}
              >
                <Copy className="h-4 w-4" /> Copy Claude Prompt
              </ShimmerButton>
              <a
                href="https://claude.ai/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#3B82F6] px-4 py-2.5 text-sm font-semibold text-white hover:brightness-110"
              >
                Open Claude <ExternalLink className="h-4 w-4" />
              </a>
              <ShimmerButton variant="secondary" disabled={loadingIdeas} onClick={handleAutoDraftIdeas}>
                <Sparkles className="h-4 w-4" /> {loadingIdeas ? 'Drafting...' : 'Draft 10 Ideas'}
              </ShimmerButton>
              <ShimmerButton variant="secondary" onClick={saveToQueue}>
                Save to Queue
              </ShimmerButton>
            </div>

            {generatedIdeas && (
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-violet-400">Drafted Ideas ({language})</span>
                  <button
                    onClick={() => {
                      navigator.clipboard?.writeText(generatedIdeas);
                      pushToast('Copied ideas', 'success');
                    }}
                    className="text-[11px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    Copy
                  </button>
                </div>
                <pre className="whitespace-pre-wrap text-xs text-[var(--text-primary)] font-sans max-h-60 overflow-y-auto leading-relaxed">
                  {generatedIdeas}
                </pre>
              </div>
            )}
          </MagicCard>
        </div>
      </div>
      </>
      )}

      {/* Add Custom SKILL Modal */}
      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Add Custom Claude SKILL Template"
        subtitle="Upload your SKILL.md (or paste it) to store it locally in CreatorOS AI."
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleCreateCustom} className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Template name..."
              className="input-field sm:col-span-2"
            />
            <select
              value={newAspect}
              onChange={(e) => setNewAspect(e.target.value as '9:16' | '16:9')}
              className="input-field"
            >
              <option value="9:16">9:16 Short</option>
              <option value="16:9">16:9 Long</option>
            </select>
          </div>
          <input
            value={newDesc}
            onChange={(e) => setNewDesc(e.target.value)}
            placeholder="Short description..."
            className="input-field"
          />
          <input
            value={newKitName}
            onChange={(e) => setNewKitName(e.target.value)}
            placeholder="Related kit filename (optional, e.g. my-kit.zip)"
            className="input-field text-xs"
          />
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs text-[var(--text-secondary)]">SKILL.md Content</label>
              <label className="inline-flex items-center gap-1 text-xs text-violet-400 hover:underline cursor-pointer">
                <Upload className="h-3.5 w-3.5" /> Load .md file
                <input type="file" accept=".md,.txt" onChange={(e) => handleUploadSkillFile(e.target.files?.[0])} className="hidden" />
              </label>
            </div>
            <textarea
              rows={7}
              value={newSkillText}
              onChange={(e) => setNewSkillText(e.target.value)}
              placeholder="Paste or load your SKILL.md instructions..."
              className="input-field font-mono text-xs"
            />
          </div>
          <div className="flex justify-end gap-2">
            <ShimmerButton type="button" variant="secondary" onClick={() => setAddOpen(false)}>Cancel</ShimmerButton>
            <ShimmerButton type="submit">Save Template</ShimmerButton>
          </div>
        </form>
      </Modal>
    </div>
  );
};
