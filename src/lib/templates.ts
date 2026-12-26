import type { Platform } from '../types';

export function buildContentPackageTemplate(params: {
  channelName: string;
  platform: Platform;
  format: string;
  topic: string;
  angle?: string;
}): string {
  const { channelName, platform, format, topic, angle } = params;
  return `CHANNEL: ${channelName}
PLATFORM: ${platform}
FORMAT: ${format}
TOPIC: ${topic}
ANGLE: ${angle?.trim() || 'Make the topic clear, engaging, and useful.'}

1. HOOK
Open with a surprising question, striking fact, or relatable moment about "${topic}". Promise a clear payoff within the first 5–10 seconds.

2. CORE IDEA
Explain the main idea in simple language. Define unfamiliar terms before using them.

3. STORY STRUCTURE
• Setup: establish why "${topic}" matters to your viewer.
• Discovery: introduce 3 key facts or examples (verify with credible sources).
• Explanation: connect the facts and answer the central question.
• Payoff: deliver the most memorable takeaway.

4. VISUAL DIRECTION
Use relevant footage, simple diagrams, close-ups, on-screen keywords, and pattern changes every 4–8 seconds. Avoid visuals that make unsupported claims.

5. TITLE OPTIONS
• The Truth About ${topic}
• Why ${topic} Happens (And What It Means)
• What Most People Miss About ${topic}

6. THUMBNAIL CONCEPT
One clear focal subject, strong dark/light contrast, expressive visual, and 2–4 short words.

7. FACT-CHECK CHECKLIST
Verify every factual claim with reliable sources. Check dates, context, statistics, image rights, and platform safety guidelines before publishing.

8. CALL TO ACTION
Ask viewers one specific question related to "${topic}".

NOTE: Local planning template (not live AI output or verified research). Add a free Gemini/Groq/OpenRouter API key in Settings for live AI generation.`;
}

export function buildScriptTemplate(params: {
  topic: string;
  audience: string;
  platform: Platform;
  duration: string;
  tone: string;
  language: string;
  format: string;
  structure: string;
}): string {
  const { topic, audience, platform, duration, tone, language, format, structure } = params;
  return `TITLE: ${topic} — ${format} Script
PLATFORM: ${platform} | DURATION: ${duration} | TONE: ${tone} | LANGUAGE: ${language}
TARGET AUDIENCE: ${audience}
STRUCTURE: ${structure}
MODE: Local structured script template

---
[00:00 - HOOK]
VISUAL: High-contrast opening shot representing "${topic}". Bold 3-word caption on screen.
VOICEOVER: "Most people think they understand ${topic} — but almost everyone misses the one detail that changes everything."

[00:08 - SETUP & CONTEXT]
VISUAL: Quick cut to clean diagram or relatable real-world B-roll.
VOICEOVER: "Here's why this matters if you're ${audience.toLowerCase()}. Over the next ${duration}, we're breaking down how ${topic} actually works."

[ACT 1 - CORE FACT #1]
VISUAL: Animated highlight card / close-up footage.
VOICEOVER: "[Insert verified fact #1 with source date and real example about ${topic}.]"

[ACT 2 - CORE FACT #2]
VISUAL: Side-by-side comparison or visual metaphor.
VOICEOVER: "[Insert verified fact #2 explaining the cause-and-effect behind ${topic}.]"

[ACT 3 - THE SURPRISING CONNECTION]
VISUAL: Pattern interrupt — zoom/music shift.
VOICEOVER: "When you put those two pieces together, you see why ${topic} behaves the way it does: [insert verified takeaway]."

[OUTRO & CTA]
VISUAL: Clean summary frame + end-screen pointer.
VOICEOVER: "Which part of ${topic} surprised you most? Let me know below — and if you want part two, subscribe so you don't miss it."

---
FACT-CHECK REQUIRED: Replace all bracketed notes with verified facts and sources before recording or publishing.`;
}

export function buildSrtFromText(rawText: string, secondsPerLine = 4): string {
  const lines = rawText
    .split(/\n+/)
    .flatMap((line) => line.split(/(?<=[.!?])\s+/))
    .map((s) => s.trim())
    .filter(Boolean);

  const fmt = (sec: number) => {
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = Math.floor(sec % 60);
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')},000`;
  };

  return lines
    .map((text, i) => {
      const start = i * secondsPerLine;
      const end = start + secondsPerLine;
      return `${i + 1}\n${fmt(start)} --> ${fmt(end)}\n${text}\n`;
    })
    .join('\n');
}

export function buildNicheTemplate(params: {
  interests: string;
  audience: string;
  format: string;
  competition: string;
  monetization: string;
  platform: Platform;
}): string {
  return `NICHE DISCOVERY FRAMEWORK (${params.platform})
MODE: Structured planning worksheet (no fabricated market metrics)

INPUTS:
• Interests: ${params.interests || 'General creator topics'}
• Target audience: ${params.audience || 'Broad curious viewers'}
• Format: ${params.format}
• Preferred competition level: ${params.competition}
• Monetization goal: ${params.monetization}

SUGGESTED SUB-NICHE ANGLES TO VALIDATE:
1. "${params.interests || 'Your niche'} for Beginners" — step-by-step explainers and common mistakes.
2. "Case Studies & Breakdowns" — analyze real, documented examples (cite sources).
3. "Myths vs Reality" — quick fact-checked videos debunking common misconceptions.
4. "Mobile / Budget Workflow Guides" — practical how-to series focused on low-cost tools.
5. "Tool & Product Comparisons" — transparent side-by-side tests (disclose affiliate links).

HOW TO VALIDATE MANUALLY (NO FAKE STATS):
• Search ${params.platform} for 5 videos uploaded in the last 30 days in this angle.
• Check comment sections for repeated unanswered questions.
• Confirm you can realistically script and produce 10 consecutive videos.
• Verify advertiser/affiliate policy compliance before committing.

NOTE: To generate tailored niche angles with AI, add a free Gemini, Groq, or OpenRouter API key in Settings.`;
}

export function buildImagePrompt(params: {
  subject: string;
  style: string;
  aspectRatio: string;
  mood: string;
}): string {
  const styleModifiers: Record<string, string> = {
    Photorealistic: 'ultra-detailed photograph, natural lens optics, authentic skin and material texture, 35mm photography',
    Cinematic: 'cinematic film still, dramatic volumetric lighting, subtle depth of field, rich color grading',
    Anime: 'clean modern anime illustration, expressive linework, atmospheric cel shading, vibrant focal palette',
    '3D': 'polished 3D render, soft global illumination, tactile matte and glass shaders, clean studio framing',
    Illustration: 'editorial digital illustration, crisp vector-inspired shapes, bold composition, cohesive palette',
    Minimalist: 'minimalist modern graphic design, generous negative space, geometric clarity, high contrast',
    'Product photography': 'commercial studio product photography, softbox rim lighting, crisp reflections, clean surface',
    'Social media graphics': 'eye-catching social media visual, strong focal hierarchy, clean space for headline text',
  };

  return `${params.subject.trim()}, ${styleModifiers[params.style] || params.style}, ${params.mood} atmosphere, aspect ratio ${params.aspectRatio}, clean composition, sharp focus`;
}
