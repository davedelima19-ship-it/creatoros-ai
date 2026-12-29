import type { CommandName, CommandRun, CommandRunStep, WorkflowTemplate } from '../types';

const uid = (prefix: string) =>
  `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

export interface ParsedCommand {
  rawInput: string;
  command: CommandName;
  subType?: string;
  subject: string;
  matchedWorkflow?: WorkflowTemplate;
  summary: string;
}

export const COMMAND_EXAMPLES = [
  { label: '/genesis funny what-if', value: '/genesis funny what-if' },
  { label: 'Automate everything', value: 'Automate everything: why cats purr' },
  { label: '/create script black hole story', value: '/create script black hole story' },
  { label: '/create hook phone battery myths', value: '/create hook phone battery myths' },
  { label: '/create image glowing retro studio', value: '/create image glowing retro studio' },
  { label: '/execute daily-short', value: '/execute daily-short' },
  { label: '/automate daily-short', value: '/automate daily-short' },
  { label: '/launch new-channel', value: '/launch new-channel' },
  { label: '/orchestrate daily-short', value: '/orchestrate daily-short' },
];

export function parseCommand(raw: string, workflows: WorkflowTemplate[]): ParsedCommand | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  // Natural language trigger from Blueprint: Typing "Automate everything" runs /genesis
  const lower = trimmed.toLowerCase();
  if (lower.startsWith('automate everything')) {
    const rest = trimmed.slice('automate everything'.length).replace(/^[:\s-]+/, '').trim();
    return {
      rawInput: trimmed,
      command: 'genesis',
      subject: rest || 'trending educational short',
      summary: 'End-to-end /genesis workflow (Auto + Handoff steps).',
    };
  }

  // Slash commands
  if (trimmed.startsWith('/')) {
    const match = trimmed.match(/^\/([a-zA-Z]+)(?:\s+(.*))?$/);
    if (!match) return null;
    const cmd = match[1].toLowerCase();
    const rest = (match[2] || '').trim();

    if (cmd === 'genesis') {
      return {
        rawInput: trimmed,
        command: 'genesis',
        subject: rest || 'viral explainer idea',
        summary: 'End-to-end: niche, topic, hook, script, prompts, images, video handoff, voice/CapCut, caption & review.',
      };
    }

    if (cmd === 'create') {
      const types = ['idea', 'hook', 'script', 'prompt', 'image'];
      const parts = rest.split(/\s+/).filter(Boolean);
      const maybeType = parts[0]?.toLowerCase() || '';
      const hasType = types.includes(maybeType);
      const subType = hasType ? maybeType : 'script';
      const subject = hasType ? parts.slice(1).join(' ').trim() : rest;
      return {
        rawInput: trimmed,
        command: 'create',
        subType,
        subject: subject || 'creative content idea',
        summary: `Makes one asset (${subType}) and saves it immediately.`,
      };
    }

    if (cmd === 'execute' || cmd === 'automate' || cmd === 'orchestrate') {
      const needle = rest.toLowerCase().replace(/[-_]/g, ' ');
      const matched =
        workflows.find((w) => w.name.toLowerCase().includes(needle)) ||
        workflows.find((w) => w.category.toLowerCase().includes(needle)) ||
        (needle.includes('short')
          ? workflows.find((w) => w.category === 'YouTube Shorts')
          : needle.includes('tiktok')
            ? workflows.find((w) => w.category === 'TikTok Affiliate')
            : needle.includes('facebook')
              ? workflows.find((w) => w.category === 'Facebook')
              : undefined) ||
        workflows[0];

      return {
        rawInput: trimmed,
        command: cmd,
        subject: rest || matched?.name || 'daily-short',
        matchedWorkflow: matched,
        summary:
          cmd === 'execute'
            ? `Runs saved workflow "${matched?.name || rest}".`
            : cmd === 'automate'
              ? `Saves steps as repeatable workflow "${rest || 'daily-short'}".`
              : `Lets you pick which AI agent or tool runs each step in "${matched?.name || rest}".`,
      };
    }

    if (cmd === 'launch') {
      return {
        rawInput: trimmed,
        command: 'launch',
        subject: rest || 'new-channel',
        summary: `Starts project "${rest || 'new-channel'}" with channel folder, starter tasks, calendar entry, and first workflow.`,
      };
    }
  }

  // Fallback: treat plain text as /create idea
  return {
    rawInput: trimmed,
    command: 'create',
    subType: 'idea',
    subject: trimmed,
    summary: 'Interpreted as /create idea. Start with /genesis, /create, /execute, /automate, /launch, or /orchestrate for specific flows.',
  };
}

export function buildCommandRun(parsed: ParsedCommand): CommandRun {
  const now = new Date().toISOString();
  const s = parsed.subject;
  let steps: CommandRunStep[] = [];

  if (parsed.command === 'genesis') {
    steps = [
      {
        id: uid('st'),
        title: '1. Niche, Topic, Hooks & Script',
        description: 'Choose the sharpest niche angle, topic promise, 3 opening hooks, and a full spoken script.',
        kind: 'auto',
        agentId: 'scriptwriting',
        toolLabel: 'Gemini / Workers AI (Auto)',
        promptTemplate: `For the creator concept "${s}", produce:\n1. Best niche & target audience\n2. One strong, verifiable topic title\n3. 3 scroll-stopping hooks (first 3–5 seconds)\n4. A tight 45–60 second voiceover script with hook, body, payoff, and CTA.\nDo NOT fabricate live views or trend statistics.`,
        status: 'pending',
      },
      {
        id: uid('st'),
        title: '2. Split Into Scenes & Write Prompts',
        description: 'Break the script into 4–6 scenes with both image prompts and camera-ready video prompts.',
        kind: 'auto',
        agentId: 'image-generation',
        toolLabel: 'Gemini / Workers AI (Auto)',
        promptTemplate: `Split the script for "${s}" into 4–6 visual scenes.\nFor each scene output:\n- Scene # and duration\n- Matching narration line\n- Detailed image generation prompt (9:16 vertical, clean framing)\n- Video motion prompt with camera movement (ready for Google Flow).`,
        status: 'pending',
      },
      {
        id: uid('st'),
        title: '3. Generate Scene Images',
        description: 'Auto-generate a key scene image via free AI Horde (or your configured free image endpoint). Pauses cleanly if free limit is reached.',
        kind: 'auto',
        agentId: 'image-generation',
        toolLabel: 'AI Horde / Free Image (Auto)',
        handoffToolId: 'google-flow',
        promptTemplate: `Vertical 9:16 cinematic scene illustrating "${s}", crisp lighting, high contrast focal subject, no text watermarks`,
        status: 'pending',
      },
      {
        id: uid('st'),
        title: '4. Generate Video Clips in Google Flow',
        description: 'Handoff: copy the scene video prompts, open Google Flow (50 free credits/day, no rollover — prioritize the 2 most important scenes first).',
        kind: 'handoff',
        agentId: 'video-generation',
        toolLabel: 'Google Flow (Handoff)',
        handoffToolId: 'google-flow',
        promptTemplate: `Create 9:16 8-second cinematic clips for "${s}" (prioritize Scene 1 hook and climax scene first to stay within the 50 credits/day free limit).`,
        status: 'pending',
      },
      {
        id: uid('st'),
        title: '5a. Make Voiceover in ElevenLabs',
        description: 'Handoff: copy narration script, open ElevenLabs to generate your voiceover audio, download MP3, and attach it here.',
        kind: 'handoff',
        agentId: 'voice-generation',
        toolLabel: 'ElevenLabs (Handoff)',
        handoffToolId: 'elevenlabs',
        promptTemplate: `Paste the finished voiceover narration for "${s}" into ElevenLabs, select a clear narrator voice, generate and download the MP3.`,
        status: 'pending',
      },
      {
        id: uid('st'),
        title: '5b. Edit & Export in CapCut',
        description: 'Handoff: assemble your Google Flow clips, ElevenLabs voiceover, and captions inside CapCut on your phone.',
        kind: 'handoff',
        agentId: 'video-editing',
        toolLabel: 'CapCut (Handoff)',
        handoffToolId: 'capcut',
        promptTemplate: `Assemble "${s}" in CapCut (1080×1920, 30fps). Cut every 2–4 seconds, add bold readable captions, level music softly under voiceover, and export.`,
        status: 'pending',
      },
      {
        id: uid('st'),
        title: '6. Write Title, Caption & Hashtags',
        description: 'Draft ready-to-paste publishing title options, caption copy, and relevant hashtags.',
        kind: 'auto',
        agentId: 'seo-optimization',
        toolLabel: 'Gemini / Workers AI (Auto)',
        promptTemplate: `Write a publishing pack for "${s}":\n- 3 catchy, honest title options\n- Short engaging description/caption\n- 6–8 relevant hashtags\n- 1 comment-sparking pinned comment question.`,
        status: 'pending',
      },
      {
        id: uid('st'),
        title: '7. Review & Publish',
        description: 'Final human checkpoint: fact-check claims, disclosures, image/music rights, and publish when ready.',
        kind: 'review',
        agentId: 'publishing-assistant',
        toolLabel: 'You (Final Approval)',
        promptTemplate: `Verify facts, captions, thumbnail readability, and audio levels for "${s}" before publishing.`,
        status: 'pending',
      },
    ];
  } else if (parsed.command === 'create') {
    const t = parsed.subType || 'script';
    const isImage = t === 'image';
    steps = [
      {
        id: uid('st'),
        title: `Create ${t}: ${s}`,
        description: isImage
          ? 'Generates a free image via AI Horde (or hands off to Google Flow if you prefer higher quality).'
          : `Generates a single focused ${t} for "${s}" and saves it to your workspace.`,
        kind: 'auto',
        agentId:
          t === 'hook'
            ? 'viral-hook'
            : t === 'image' || t === 'prompt'
              ? 'image-generation'
              : t === 'idea'
                ? 'trend-research'
                : 'scriptwriting',
        toolLabel: isImage ? 'AI Horde (Auto)' : 'Gemini / Workers AI (Auto)',
        handoffToolId: isImage ? 'google-flow' : undefined,
        promptTemplate: isImage
          ? `${s}, cinematic composition, crisp lighting, sharp focus, no watermarks`
          : `Create a high-quality ${t} for the topic: "${s}". Make it immediately usable for a mobile-first creator. Do not fabricate statistics.`,
        status: 'pending',
      },
      ...(t === 'script'
        ? [
            {
              id: uid('st'),
              title: 'Optional Polish in Claude / ChatGPT Free',
              description: 'Handoff: copy your generated draft to refine tone or verify flow in a free chat app.',
              kind: 'handoff' as const,
              agentId: 'scriptwriting',
              toolLabel: 'Claude Free (Handoff)',
              handoffToolId: 'claude-free' as const,
              promptTemplate: `Tighten pacing and strengthen the opening hook of this script about "${s}" while keeping every factual claim accurate.`,
              status: 'pending' as const,
            },
          ]
        : []),
    ];
  } else if (parsed.command === 'launch') {
    steps = [
      {
        id: uid('st'),
        title: `Initialize Project "${s}"`,
        description: 'Creates a channel folder, starter production project, and initial content calendar task.',
        kind: 'auto',
        agentId: 'content-strategist',
        toolLabel: 'CreatorOS Workspace (Auto)',
        promptTemplate: `Create a launch blueprint for channel/project "${s}":\n- Clear positioning statement\n- 3 content pillars\n- First 5 video ideas\n- Realistic weekly posting schedule for a solo mobile creator.`,
        status: 'pending',
      },
      {
        id: uid('st'),
        title: 'Write First Video Package',
        description: 'Draft hook, script outline, and visual direction for episode #1.',
        kind: 'auto',
        agentId: 'scriptwriting',
        toolLabel: 'Gemini / Workers AI (Auto)',
        promptTemplate: `Draft the first starter video package for "${s}": title, 3 hooks, outline, and thumbnail concept.`,
        status: 'pending',
      },
      {
        id: uid('st'),
        title: 'Review Launch Plan',
        description: 'Approve your channel direction before starting production.',
        kind: 'review',
        agentId: 'workflow-manager',
        toolLabel: 'You (Final Approval)',
        promptTemplate: `Review channel name, niche focus, and first video idea for "${s}".`,
        status: 'pending',
      },
    ];
  } else {
    // execute / automate / orchestrate from workflow
    const wf = parsed.matchedWorkflow;
    if (wf && wf.steps.length > 0) {
      steps = wf.steps
        .filter((st) => st.enabled)
        .map((st) => {
          const isVideo = st.agentId === 'video-generation';
          const isVoice = st.agentId === 'voice-generation';
          const isEdit = st.agentId === 'video-editing';
          const isPublish = st.agentId === 'publishing-assistant' || st.requiresApproval;
          const handoffToolId = isVideo
            ? 'google-flow'
            : isVoice
              ? 'elevenlabs'
              : isEdit
                ? 'capcut'
                : undefined;

          return {
            id: uid('st'),
            title: st.title,
            description: st.description,
            kind: handoffToolId ? 'handoff' : isPublish && st.requiresApproval ? 'review' : 'auto',
            agentId: st.agentId,
            toolLabel: handoffToolId
              ? `${handoffToolId === 'google-flow' ? 'Google Flow' : handoffToolId === 'elevenlabs' ? 'ElevenLabs' : 'CapCut'} (Handoff)`
              : st.requiresApproval
                ? 'You (Review)'
                : 'Gemini / Workers AI (Auto)',
            handoffToolId,
            promptTemplate: `Workflow "${wf.name}" — Step "${st.title}" for "${s}": ${st.description}`,
            status: 'pending',
          };
        });
    } else {
      steps = [
        {
          id: uid('st'),
          title: 'Plan Steps',
          description: `Outline repeatable steps for "${s}".`,
          kind: 'auto',
          agentId: 'workflow-manager',
          toolLabel: 'Gemini / Workers AI (Auto)',
          promptTemplate: `Outline a repeatable mobile-first creator workflow for "${s}".`,
          status: 'pending',
        },
      ];
    }
  }

  return {
    id: uid('run'),
    rawInput: parsed.rawInput,
    command: parsed.command,
    subject: s,
    subType: parsed.subType,
    status: 'ready',
    steps,
    createdAt: now,
    updatedAt: now,
  };
}
