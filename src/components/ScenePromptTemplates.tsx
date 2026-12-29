import React, { useMemo, useState } from 'react';
import { Copy, ExternalLink, PlayCircle, Sparkles } from 'lucide-react';
import {
  HonestyCallout,
  MagicCard,
  ShimmerButton,
  StatusBadge,
} from './ui/Primitives';
import { useAppStore } from '../store/useAppStore';

interface SceneTemplateDef {
  id: 'street-drama' | 'folklore-horror' | 'cartoon-fact';
  name: string;
  style: string;
  scenes: Array<{ beat: string; detail: string }>;
}

const SCENE_TEMPLATES: SceneTemplateDef[] = [
  {
    id: 'street-drama',
    name: 'Street drama',
    style: 'Warm cinematic realism, rainy Philippine street at night, wet asphalt reflections, natural handheld camera.',
    scenes: [
      { beat: 'Scene 1 — Problem appears', detail: 'Establish the urgent conflict clearly in a rainy Philippine street setting with expressive lighting.' },
      { beat: 'Scene 2 — A choice', detail: 'Show the main character hesitating before a difficult decision; tight medium close-up.' },
      { beat: 'Scene 3 — Surprising consequence', detail: 'Reveal the unexpected result of that choice in motion, shifting emotional tension.' },
      { beat: 'Scene 4 — Emotional ending', detail: 'Quiet lingering final frame delivering warmth, regret, or hope as rain softens.' },
    ],
  },
  {
    id: 'folklore-horror',
    name: 'Folklore horror',
    style: 'Moody moonlit realism, rural Philippines, bamboo trees swaying, warm oil lantern light cutting through deep blue shadows.',
    scenes: [
      { beat: 'Scene 1 — Something is wrong', detail: 'Subtle eerie detail in a quiet rural house or path under pale moonlight.' },
      { beat: 'Scene 2 — Follow a clue', detail: 'Over-the-shoulder tracking shot holding a lantern toward a strange sound or mark.' },
      { beat: 'Scene 3 — Creature almost seen', detail: 'Brief silhouette or shadow movement just beyond the lantern glow; tense framing.' },
      { beat: 'Scene 4 — Twist ending', detail: 'Sudden unsettling reveal close-up landing on the final beat.' },
    ],
  },
  {
    id: 'cartoon-fact',
    name: 'Cartoon fact story',
    style: 'Bright flat 2D cartoon with bold black ink outlines, clean vibrant backgrounds, expressive bean-head characters.',
    scenes: [
      { beat: 'Scene 1 — Surprising question', detail: 'Bold hook frame visually staging the paradox or weird question immediately.' },
      { beat: 'Scene 2 — How it starts', detail: 'Simple colorful establishing scene showing the origin or first step.' },
      { beat: 'Scene 3 — Key mechanism', detail: 'Clear visual analogy or animated diagram showing how it actually works.' },
      { beat: 'Scene 4 — Payoff and recap', detail: 'Memorable funny or satisfying payoff frame summarizing the twist.' },
    ],
  },
];

const TOOL_LINKS: Record<'Google Flow' | 'Gemini' | 'ChatGPT', string> = {
  'Google Flow': 'https://labs.google/fx/tools/flow',
  Gemini: 'https://gemini.google.com/',
  ChatGPT: 'https://chatgpt.com/',
};

export const ScenePromptTemplates: React.FC = () => {
  const { pushToast } = useAppStore();
  const [templateId, setTemplateId] = useState<SceneTemplateDef['id']>('street-drama');
  const [format, setFormat] = useState<'9:16' | '16:9'>('9:16');
  const [language, setLanguage] = useState<'Tagalog' | 'English'>('Tagalog');
  const [tool, setTool] = useState<'Google Flow' | 'Gemini' | 'ChatGPT'>('Google Flow');
  const [topic, setTopic] = useState('');
  const [generated, setGenerated] = useState(false);

  const activeTemplate = SCENE_TEMPLATES.find((t) => t.id === templateId) || SCENE_TEMPLATES[0];
  const cleanTopic = topic.trim() || (language === 'Tagalog' ? 'isang hindi malilimutang gabi sa kanto' : 'a surprising late-night discovery');

  const scenePrompts = useMemo(
    () =>
      activeTemplate.scenes.map((sc, idx) => ({
        beat: sc.beat,
        prompt: `${format} ${activeTemplate.style}\nTopic: ${cleanTopic}\n${sc.beat}: ${sc.detail}\nFrame duration: ~8 seconds, clean composition, no text watermarks, no mirrored signage.${tool === 'Google Flow' && idx < 2 ? ' (Priority clip for free daily Flow credits.)' : ''}`,
      })),
    [activeTemplate, format, cleanTopic, tool]
  );

  const narrationRequest = useMemo(
    () =>
      language === 'Tagalog'
        ? `Sumulat ng maikli at natural na Tagalog voiceover narration (~30–40 segundo, walang stage directions) para sa isang ${activeTemplate.name} na video (${format}) tungkol sa: "${cleanTopic}". Hatiin sa 4 na malinaw na beat na tugma sa mga eksena: (1) Problema/Hook, (2) Desisyon/Clue, (3) Resulta/Twist, (4) Payoff/Ending. Handa para i-paste sa ElevenLabs.`
        : `Write a tight, natural spoken English voiceover narration (~30–40 seconds, no stage directions) for a ${activeTemplate.name} video (${format}) about: "${cleanTopic}". Match the 4 scene beats: (1) ${activeTemplate.scenes[0].beat}, (2) ${activeTemplate.scenes[1].beat}, (3) ${activeTemplate.scenes[2].beat}, (4) ${activeTemplate.scenes[3].beat}. Ready to paste into ElevenLabs.`,
    [language, activeTemplate, format, cleanTopic]
  );

  const copy = (text: string, label: string) => {
    navigator.clipboard?.writeText(text);
    pushToast(`Copied ${label}`, 'success');
  };

  return (
    <div className="space-y-5">
      <HonestyCallout title="Google Login & Safety Note">
        Sign in to Google directly in your browser (in ElevenLabs, choose <strong>Continue with Google</strong> with the same account). CreatorOS <strong>cannot</strong> see or move your Google login — never enter your Gmail password here. Prompts below come from structured fixed templates so you can copy each scene safely without risky browser automation bots.
      </HonestyCallout>

      <MagicCard interactive={false} className="p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {SCENE_TEMPLATES.map((tpl) => {
            const active = tpl.id === templateId;
            return (
              <button
                key={tpl.id}
                onClick={() => {
                  setTemplateId(tpl.id);
                  setGenerated(false);
                }}
                className={`rounded-xl border p-3.5 text-left transition cursor-pointer ${
                  active
                    ? 'border-violet-500/60 bg-violet-500/12'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 hover:border-violet-500/35'
                }`}
              >
                <p className="text-sm font-semibold text-[var(--text-primary)]">{tpl.name}</p>
                <p className="mt-1 text-[11px] text-[var(--text-secondary)] line-clamp-2">{tpl.style}</p>
                <StatusBadge tone="violet" className="mt-2">4 scenes</StatusBadge>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Format</label>
            <div className="grid grid-cols-2 gap-1.5">
              {(['9:16', '16:9'] as const).map((f) => (
                <button
                  key={f}
                  onClick={() => setFormat(f)}
                  className={`rounded-lg py-2 text-xs font-medium cursor-pointer ${
                    format === f
                      ? 'bg-violet-500 text-white'
                      : 'border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Language</label>
            <div className="grid grid-cols-2 gap-1.5">
              {(['Tagalog', 'English'] as const).map((l) => (
                <button
                  key={l}
                  onClick={() => setLanguage(l)}
                  className={`rounded-lg py-2 text-xs font-medium cursor-pointer ${
                    language === l
                      ? 'bg-blue-500 text-white'
                      : 'border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                  }`}
                >
                  {l}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Target Tool</label>
            <select
              value={tool}
              onChange={(e) => setTool(e.target.value as 'Google Flow' | 'Gemini' | 'ChatGPT')}
              className="input-field text-xs py-2"
            >
              <option value="Google Flow">Google Flow</option>
              <option value="Gemini">Gemini</option>
              <option value="ChatGPT">ChatGPT</option>
            </select>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <input
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder={
              language === 'Tagalog'
                ? 'Type your topic (e.g. ang lumang parol sa baryo)...'
                : 'Type your topic (e.g. why sailors feared the red moon)...'
            }
            className="input-field flex-1"
          />
          <ShimmerButton onClick={() => setGenerated(true)}>
            <Sparkles className="h-4 w-4" /> Make prompts
          </ShimmerButton>
        </div>
      </MagicCard>

      {generated && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {scenePrompts.map((sc) => (
              <MagicCard key={sc.beat} interactive={false} className="p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-violet-400">{sc.beat}</p>
                  <StatusBadge tone="neutral">{format}</StatusBadge>
                </div>
                <pre className="whitespace-pre-wrap rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-[11px] leading-relaxed font-sans text-[var(--text-primary)]">
                  {sc.prompt}
                </pre>
                <div className="flex flex-wrap gap-2">
                  <ShimmerButton size="sm" variant="secondary" onClick={() => copy(sc.prompt, sc.beat)}>
                    <Copy className="h-3.5 w-3.5" /> Copy
                  </ShimmerButton>
                  <a
                    href={TOOL_LINKS[tool]}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-[#8B5CF6] to-[#3B82F6] px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    Open {tool} <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </MagicCard>
            ))}
          </div>

          <MagicCard interactive={false} className="p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold">Narration Request (ChatGPT → ElevenLabs)</h3>
              <StatusBadge tone="blue">{language}</StatusBadge>
            </div>
            <pre className="whitespace-pre-wrap rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-xs leading-relaxed font-sans text-[var(--text-primary)]">
              {narrationRequest}
            </pre>
            <div className="flex flex-wrap gap-2">
              <ShimmerButton size="sm" variant="secondary" onClick={() => copy(narrationRequest, 'narration request')}>
                <Copy className="h-3.5 w-3.5" /> Copy Request
              </ShimmerButton>
              <a
                href="https://chatgpt.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-violet-500/40"
              >
                Open ChatGPT <ExternalLink className="h-3 w-3" />
              </a>
              <a
                href="https://elevenlabs.io/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-[#8B5CF6] to-[#3B82F6] px-3 py-1.5 text-xs font-semibold text-white"
              >
                Open ElevenLabs <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </MagicCard>
        </div>
      )}

      {/* GitHub Actions Cloud MP4 Render Card */}
      <MagicCard interactive={false} className="p-5 space-y-3 border-emerald-500/25">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <PlayCircle className="h-5 w-5 text-emerald-400" />
            <h3 className="text-sm font-semibold">Cloud MP4 Rendering (GitHub Actions Installed)</h3>
          </div>
          <StatusBadge tone="green">render.yml ready</StatusBadge>
        </div>
        <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
          Your <code className="font-mono text-violet-400">creatoros-render-kit</code> is installed in this repository (<code className="font-mono">.github/workflows/render.yml</code>, <code className="font-mono">render.sh</code>, <code className="font-mono">engine-kit/</code>, and Tagalog sample job <code className="font-mono">jobs/test-tl/</code>). Run it straight from your phone on GitHub Actions to render real MP4 videos for free and download the finished artifact!
        </p>
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 p-3 font-mono text-[11px] space-y-1 text-[var(--text-primary)]">
          <p>1. Open Actions → <span className="text-emerald-400">render-video</span> → Run workflow</p>
          <p>2. job: <span className="text-violet-400">test-tl</span> &nbsp;|&nbsp; language: <span className="text-blue-400">tl</span> (or <span className="text-blue-400">en</span>)</p>
          <p>3. Download artifact: <span className="text-emerald-400">video-test-tl</span> (.mp4)</p>
        </div>
        <a
          href="https://github.com/davedelima19-ship-it/creatoros-ai/actions/workflows/render.yml"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-4 py-2 text-xs font-semibold text-white transition"
        >
          Open GitHub Actions render-video <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </MagicCard>
    </div>
  );
};
