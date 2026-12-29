export interface ClaudeSkillTemplate {
  id: string;
  name: string;
  slug: string;
  aspect: '9:16' | '16:9';
  resolution: string;
  durationOptions: string[];
  description: string;
  credit?: string;
  lookSummary: string;
  skillUrl?: string;
  kitUrl?: string;
  kitFilename?: string;
  previewImageUrl?: string;
  skillContent?: string;
  custom?: boolean;
  englishVideoUrl?: string;
  tagalogVideoUrl?: string;
  stages: string[];
  wordRate: string;
  audioRule: string;
  requirements: string;
}

export const BUILTIN_CLAUDE_TEMPLATES: ClaudeSkillTemplate[] = [
  {
    id: 'cartoon-audio-short',
    name: 'Cartoon Audio Short',
    slug: 'cartoon-audio-short',
    aspect: '9:16',
    resolution: '1080×1920 · 30 fps',
    durationOptions: ['20–30 s (Default)', '45–60 s'],
    description:
      'Vertical animated cartoon short using flat 2D bean-head canvas characters inside a colorful 3D inked world (Three.js + Playwright + ffmpeg). Offers 10 ideas, writes the script, then syncs animation & sound to your voiceover.',
    lookSummary:
      'Flat 2D bean-head cartoon cards with plum outlines in a 3D world with black ink outlines, painted textures, depth-of-field, and gliding cameras.',
    skillUrl: '/templates/cartoon-audio-short-SKILL.md',
    kitUrl: '/templates/cartoon-short-kit.zip',
    kitFilename: 'cartoon-short-kit.zip',
    previewImageUrl: '/templates/cartoon-short-example.jpg',
    stages: [
      'Stage 1: Intake (voiceover ready, script ready, or need ideas)',
      'Stage 2: 10 original curiosity-driven story ideas',
      'Stage 3: Spoken narration script (~3.7 words/s) + visual plan + recording tips',
      'Stage 4: Claude builds 3D world, cast cards, timing, music/SFX mix (-6 dB), stills check, and renders MP4',
    ],
    wordRate: '~3.7 words/s (20 s ≈ 75 words, 30 s ≈ 110, 60 s ≈ 220)',
    audioRule: 'Voiceover unchanged. Music bed & SFX sit at 50% of voice level (−6 dB, gated RMS) via mix.py.',
    requirements: 'Run inside Claude with Node 22.6+, Python 3 (numpy + Pillow), ffmpeg, and Playwright Chromium.',
  },
  {
    id: 'reachmora-2d-longform',
    name: 'ReachMora 2D Long-Form',
    slug: 'reachmora-2d-longform',
    aspect: '16:9',
    resolution: '1920×1080 (or 720p) · 30 fps',
    durationOptions: ['3 min', '5 min', '10 min', '15 min'],
    description:
      'Long-form 2D animated YouTube videos for faceless channels in a flat ink-on-paper cartoon style. Generates a story.json storyboard aligned word-by-word to your voiceover and renders with skia-python + ffmpeg.',
    credit: 'Made by ReachMora',
    lookSummary:
      'Flat cel-shaded round-head puppets with uniform #18161B ink outlines, navy night or cream-paper day sets, hand-lettered pop-in labels, stamps, charts, counters, maps, chapter cards, and a polaroid ending.',
    skillUrl: '/templates/reachmora-2d-longform-SKILL.md',
    kitUrl: '/templates/reachmora-2d-longform.zip',
    kitFilename: 'reachmora-2d-longform.zip',
    stages: [
      'Stage 1: 10 numbered faceless YouTube ideas with hook, payoff, length & fact status',
      'Stage 2: Choose length (3, 5, 10, or 15 min)',
      'Stage 3: Script (~150 wpm) with re-hooks every 60–90 s, chapter titles & recording tips',
      'Stage 4: Claude aligns voiceover, writes story.json, checks contact sheets, renders MP4 + music/SFX',
    ],
    wordRate: '~150 words/min (3 min ≈ 450, 5 min ≈ 750, 10 min ≈ 1,500, 15 min ≈ 2,250)',
    audioRule: 'Voice untouched. Synthesized mood music ducked ~−18 to −21 dB during speech + event SFX.',
    requirements: 'Run inside Claude with skia-python, numpy, scipy, soundfile, sherpa-onnx (~460 MB model), and ffmpeg.',
  },
];

export function buildClaudeSkillPrompt(params: {
  template: ClaudeSkillTemplate;
  language: 'English' | 'Tagalog';
  startMode: 'ideas' | 'script' | 'voiceover';
  duration: string;
  topic: string;
  scriptText?: string;
  hasVoiceoverNote?: string;
  englishSampleUrl?: string;
  tagalogSampleUrl?: string;
}): string {
  const { template, language, startMode, duration, topic, scriptText, hasVoiceoverNote } = params;
  const langRule =
    language === 'Tagalog'
      ? `LANGUAGE: Tagalog (natural conversational Filipino/Tagalog — keep phrasing punchy, easy to narrate, and avoid stiff literal translations). Write numbers as Tagalog spoken words where natural.`
      : `LANGUAGE: English (plain spoken conversational English, contractions, ~8–15 words per sentence, numbers written as words).`;

  const startBlock =
    startMode === 'voiceover'
      ? `STARTING POINT: Voiceover ready (${hasVoiceoverNote || 'attached in this chat'}). Skip straight to Stage 4 and build the full video using the attached SKILL/kit files.`
      : startMode === 'script'
        ? `STARTING POINT: Script ready (below). Tighten only if needed, give recording tips for ${language}, then wait for my voiceover upload to build Stage 4.`
        : `STARTING POINT: Need 10 original video ideas first (Stage 1/2), then write the script for my chosen number before building the video.`;

  const scriptBlock = scriptText?.trim()
    ? `\nSCRIPT TEXT:\n"""\n${scriptText.trim()}\n"""\n`
    : '';

  const sampleNote =
    language === 'Tagalog' && params.tagalogSampleUrl
      ? `REFERENCE EXAMPLE (Tagalog): ${params.tagalogSampleUrl} (match pacing, tone, and visual energy — keep story 100% original).`
      : language === 'English' && params.englishSampleUrl
        ? `REFERENCE EXAMPLE (English): ${params.englishSampleUrl} (match pacing, tone, and visual energy — keep story 100% original).`
        : `REFERENCE EXAMPLE: Match the ${template.name} style (${language}) — keep story, characters, and shots 100% original.`;

  return `Use the attached SKILL "${template.slug}"${template.kitFilename ? ` and kit archive "${template.kitFilename}"` : ''} to create a video with me.
${template.credit ? `CREDIT: ${template.credit}\n` : ''}
TEMPLATE: ${template.name} (${template.aspect}, ${template.resolution})
TARGET LENGTH: ${duration}
TOPIC / NICHE: ${topic.trim() || '(Pick 10 engaging, original topics)'}
${langRule}
${startBlock}
${sampleNote}

FORMAT RULES:
- Word rate: ${template.wordRate}
- Audio rule: ${template.audioRule}
- Never recreate another creator's video shot-for-shot. Verify factual claims before presenting them as true.
- Send a stills contact sheet for visual check before starting the full render.
${scriptBlock}${template.skillContent ? `\n--- EMBEDDED SKILL.md ---\n${template.skillContent}\n` : ''}`;
}
