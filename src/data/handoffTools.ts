import type { HandoffToolId } from '../types';

export interface HandoffTool {
  id: HandoffToolId;
  name: string;
  url: string;
  job: string;
  freeLimit: string;
  instructions: string;
  note?: string;
  acceptedUpload: string;
}

export const HANDOFF_TOOLS: Record<HandoffToolId, HandoffTool> = {
  'google-flow': {
    id: 'google-flow',
    name: 'Google Flow',
    url: 'https://labs.google/fx/tools/flow',
    job: 'Video clips & higher-quality images',
    freeLimit: '50 credits/day, no rollover',
    instructions: 'Tap Copy Prompt, tap Open Google Flow, paste into Flow, generate the most important scenes first, download the clip, then attach or mark done back here.',
    note: 'Free video can be unavailable at peak hours and costs can change. An 8-second Omni Flash clip is listed at 24 credits in 720p (~2/day) or ~6/day at 360p.',
    acceptedUpload: 'video/*,image/*',
  },
  'chatgpt-free': {
    id: 'chatgpt-free',
    name: 'ChatGPT Free',
    url: 'https://chatgpt.com/',
    job: 'Extra writing & review',
    freeLimit: 'Free app usage limits (separate from paid API)',
    instructions: 'Tap Copy Prompt, open ChatGPT Free in a new tab, paste and refine your draft, then paste the polished text back into this step.',
    note: 'ChatGPT API is billed separately from the free web/mobile app.',
    acceptedUpload: '.txt,.md,text/*',
  },
  'claude-free': {
    id: 'claude-free',
    name: 'Claude Free',
    url: 'https://claude.ai/',
    job: 'Extra writing, editing & fact-check review',
    freeLimit: 'Free app usage limits (separate from paid API)',
    instructions: 'Tap Copy Prompt, open Claude Free in a new tab, paste to polish or review, then copy the result back here.',
    note: 'Claude API is billed separately from the free web/mobile app.',
    acceptedUpload: '.txt,.md,text/*',
  },
  elevenlabs: {
    id: 'elevenlabs',
    name: 'ElevenLabs',
    url: 'https://elevenlabs.io/',
    job: 'Voiceover narration',
    freeLimit: 'Free monthly credits (non-commercial with attribution)',
    instructions: 'Copy the narration script, open ElevenLabs in a new tab (or use the Voice Generator page with a BYOK key), generate and download the MP3, then attach it here.',
    acceptedUpload: 'audio/*',
  },
  capcut: {
    id: 'capcut',
    name: 'CapCut',
    url: 'https://www.capcut.com/',
    job: 'Mobile video assembly, captions & final export',
    freeLimit: 'Free mobile tier available (check for pro-locked effects)',
    instructions: 'Import your downloaded video clips, voiceover audio, and exported SRT/thumbnail into CapCut on your phone to finish and export.',
    acceptedUpload: 'video/*',
  },
};

export const HANDOFF_TOOL_LIST: HandoffTool[] = Object.values(HANDOFF_TOOLS);
