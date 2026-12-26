import React, { useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Edit3,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  EmptyState,
  MagicCard,
  Modal,
  PageHeader,
  ShimmerButton,
  StatusBadge,
} from '../components/ui/Primitives';
import { generateTextWithFallback, getActiveTextProvider } from '../lib/aiClient';
import { buildContentPackageTemplate } from '../lib/templates';
import { PLATFORMS, PROJECT_STATUSES, useAppStore } from '../store/useAppStore';
import type { Channel, Platform, Project, ProjectStatus } from '../types';

const FORMATS = [
  'YouTube long-form video',
  'YouTube Short',
  'TikTok video',
  'Facebook Reel',
  'Instagram Reel',
  'Educational video',
  'Faceless video',
  'Storytelling video',
  'Product affiliate video',
];

const PIPELINE_STEPS = [
  'Select platform',
  'Select niche',
  'Select content format',
  'Generate topic',
  'Generate hook',
  'Generate script',
  'Generate scenes',
  'Generate visual prompts',
  'Generate voiceover',
  'Generate video assets',
  'Assemble video',
  'Generate subtitles',
  'Generate thumbnail',
  'Prepare publishing info',
];

export const ContentStudioPage: React.FC = () => {
  const {
    channels,
    addChannel,
    updateChannel,
    deleteChannel,
    projects,
    addProject,
    updateProject,
    deleteProject,
    settings,
    pushToast,
  } = useAppStore();

  const [tab, setTab] = useState<'studio' | 'projects' | 'channels'>('studio');
  const [selectedChannelId, setSelectedChannelId] = useState(channels[0]?.id || '');
  const [platform, setPlatform] = useState<Platform>('YouTube');
  const [format, setFormat] = useState(FORMATS[0]);
  const [topic, setTopic] = useState('');
  const [angle, setAngle] = useState('');
  const [output, setOutput] = useState('');
  const [outputMode, setOutputMode] = useState<'local-template' | 'live-api'>('local-template');
  const [generating, setGenerating] = useState(false);

  // Channel Modal
  const [channelModalOpen, setChannelModalOpen] = useState(false);
  const [editingChannel, setEditingChannel] = useState<Channel | null>(null);
  const [chName, setChName] = useState('');
  const [chNiche, setChNiche] = useState('');
  const [chDesc, setChDesc] = useState('');
  const [chPlatform, setChPlatform] = useState<Platform>('YouTube');
  const [chUrl, setChUrl] = useState('');

  // Project Detail Modal
  const [viewingProject, setViewingProject] = useState<Project | null>(null);

  const activeProvider = getActiveTextProvider(settings);

  const openChannelModal = (ch?: Channel) => {
    setEditingChannel(ch || null);
    setChName(ch?.name || '');
    setChNiche(ch?.niche || '');
    setChDesc(ch?.description || '');
    setChPlatform(ch?.platform || 'YouTube');
    setChUrl(ch?.url || '');
    setChannelModalOpen(true);
  };

  const handleSaveChannel = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chName.trim()) return;
    if (editingChannel) {
      updateChannel(editingChannel.id, {
        name: chName.trim(),
        niche: chNiche.trim(),
        description: chDesc.trim(),
        platform: chPlatform,
        url: chUrl.trim() || undefined,
      });
    } else {
      addChannel({
        name: chName.trim(),
        niche: chNiche.trim(),
        description: chDesc.trim(),
        platform: chPlatform,
        url: chUrl.trim() || undefined,
      });
    }
    setChannelModalOpen(false);
  };

  const handleGenerate = async () => {
    if (!topic.trim()) {
      pushToast('Enter a video topic first.', 'warning');
      return;
    }
    const ch = channels.find((c) => c.id === selectedChannelId) || channels[0];
    const channelName = ch?.name || 'General Workspace';
    setGenerating(true);

    const res = await generateTextWithFallback(
      `Create a complete content production package.\nChannel: ${channelName}\nPlatform: ${platform}\nFormat: ${format}\nTopic: ${topic}\nAngle: ${angle || 'Clear, engaging, and useful'}\nInclude: 1. Hook, 2. Core Idea, 3. Story Structure, 4. Visual Direction, 5. 3 Title Options, 6. Thumbnail Concept, 7. Fact-Check Checklist, 8. CTA.`,
      'You are the Content Studio lead in CreatorOS AI. Be practical, accurate, and never fabricate statistics.',
      settings,
      () => buildContentPackageTemplate({ channelName, platform, format, topic, angle })
    );

    if (res.error) pushToast(`Fallback to template: ${res.error}`, 'warning');
    setOutput(res.text);
    setOutputMode(res.mode);
    setGenerating(false);
  };

  const handleSaveProject = () => {
    if (!output.trim() || !topic.trim()) {
      pushToast('Generate a content package first.', 'warning');
      return;
    }
    const ch = channels.find((c) => c.id === selectedChannelId) || channels[0];
    addProject({
      topic: topic.trim(),
      channelId: ch?.id,
      channelName: ch?.name || 'General Workspace',
      platform,
      format,
      status: 'Idea',
      content: output,
      source: outputMode === 'live-api' ? 'ai-api' : 'template',
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Central Production"
        title="Content Studio"
        description="Manage your channels, build complete content packages, and track every project from idea to publication. Existing legacy channels & projects are automatically preserved."
        actions={
          <ShimmerButton onClick={() => openChannelModal()}>
            <Plus className="h-4 w-4" />
            Add Channel
          </ShimmerButton>
        }
      />

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            ['studio', 'Package Builder'],
            ['projects', `Production Queue (${projects.length})`],
            ['channels', `Channels (${channels.length})`],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`rounded-xl px-4 py-2 text-xs font-semibold transition cursor-pointer ${
              tab === id
                ? 'bg-gradient-to-r from-[#8B5CF6] to-[#3B82F6] text-white shadow-md shadow-violet-500/20'
                : 'border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'studio' && (
        <div className="space-y-5">
          {/* 14-step Pipeline Strip */}
          <div className="overflow-x-auto pb-1">
            <div className="flex items-center gap-1.5 min-w-max">
              {PIPELINE_STEPS.map((step, i) => (
                <span
                  key={step}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-2.5 py-1 text-[10px] text-[var(--text-secondary)]"
                >
                  <span className="font-mono text-violet-400">{i + 1}</span>
                  {step}
                </span>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <MagicCard interactive={false} className="p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold">Content Brief</h2>
                <StatusBadge tone={activeProvider.hasKey ? 'green' : 'amber'}>
                  {activeProvider.hasKey ? activeProvider.name : 'Planning Template'}
                </StatusBadge>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-[var(--text-secondary)] mb-1.5">Channel</label>
                  <select
                    value={selectedChannelId}
                    onChange={(e) => setSelectedChannelId(e.target.value)}
                    className="input-field"
                  >
                    {channels.length === 0 ? (
                      <option value="">General Workspace (no channel yet)</option>
                    ) : (
                      channels.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} ({c.platform})
                        </option>
                      ))
                    )}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-[var(--text-secondary)] mb-1.5">Platform</label>
                  <select
                    value={platform}
                    onChange={(e) => setPlatform(e.target.value as Platform)}
                    className="input-field"
                  >
                    {PLATFORMS.map((p) => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs text-[var(--text-secondary)] mb-1.5">Content Format</label>
                <select
                  value={format}
                  onChange={(e) => setFormat(e.target.value)}
                  className="input-field"
                >
                  {FORMATS.map((f) => (
                    <option key={f} value={f}>{f}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs text-[var(--text-secondary)] mb-1.5">Video Topic</label>
                <input
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="e.g. Why humans get goosebumps"
                  className="input-field"
                />
              </div>

              <div>
                <label className="block text-xs text-[var(--text-secondary)] mb-1.5">Audience or Angle (optional)</label>
                <input
                  value={angle}
                  onChange={(e) => setAngle(e.target.value)}
                  placeholder="e.g. Curious viewers, clear science facts, dark humor"
                  className="input-field"
                />
              </div>

              <ShimmerButton disabled={generating} onClick={handleGenerate} className="w-full">
                <Sparkles className="h-4 w-4" />
                {generating ? 'Generating...' : 'Generate Content Package'}
              </ShimmerButton>
            </MagicCard>

            <MagicCard interactive={false} className="p-5 flex flex-col">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-sm font-semibold">Production Package</h2>
                {output && (
                  <StatusBadge tone={outputMode === 'live-api' ? 'green' : 'amber'}>
                    {outputMode === 'live-api' ? 'Live AI Output' : 'Template'}
                  </StatusBadge>
                )}
              </div>
              <textarea
                value={output}
                onChange={(e) => setOutput(e.target.value)}
                placeholder="Your generated content package will appear here. You can edit it directly before saving."
                className="input-field flex-1 min-h-[290px] font-sans text-xs leading-relaxed resize-y"
              />
              <div className="mt-3 flex flex-wrap gap-2">
                <ShimmerButton size="sm" onClick={handleSaveProject}>
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Save to Production
                </ShimmerButton>
                <ShimmerButton
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    if (!output) return;
                    navigator.clipboard?.writeText(output);
                    pushToast('Content package copied', 'success');
                  }}
                >
                  <Copy className="h-3.5 w-3.5" />
                  Copy
                </ShimmerButton>
              </div>
            </MagicCard>
          </div>
        </div>
      )}

      {tab === 'projects' && (
        <MagicCard interactive={false} className="p-5">
          {projects.length === 0 ? (
            <EmptyState
              icon={<Sparkles className="h-5 w-5" />}
              title="No production projects yet"
              description="Generate a content package in the Package Builder tab and save it here to track progress."
              action={<ShimmerButton size="sm" onClick={() => setTab('studio')}>Open Builder</ShimmerButton>}
            />
          ) : (
            <div className="divide-y divide-[var(--border-subtle)]">
              {projects.map((p) => (
                <div
                  key={p.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-3.5 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-sm font-semibold text-[var(--text-primary)]">{p.topic}</p>
                      {p.source === 'migrated' && <StatusBadge tone="blue">Migrated</StatusBadge>}
                    </div>
                    <p className="text-xs text-[var(--text-muted)]">
                      {p.channelName} · {p.platform} · {p.format}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      aria-label="Project status"
                      value={p.status}
                      onChange={(e) => {
                        updateProject(p.id, { status: e.target.value as ProjectStatus });
                        pushToast('Project status updated', 'success');
                      }}
                      className="input-field py-1.5 px-2.5 text-xs w-auto"
                    >
                      {PROJECT_STATUSES.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                    <ShimmerButton
                      size="sm"
                      variant="secondary"
                      onClick={() => setViewingProject(p)}
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      Edit
                    </ShimmerButton>
                    <ShimmerButton
                      size="sm"
                      variant="danger"
                      onClick={() => deleteProject(p.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </ShimmerButton>
                  </div>
                </div>
              ))}
            </div>
          )}
        </MagicCard>
      )}

      {tab === 'channels' && (
        <MagicCard interactive={false} className="p-5">
          {channels.length === 0 ? (
            <EmptyState
              icon={<Plus className="h-5 w-5" />}
              title="No channels yet"
              description="Add your YouTube, TikTok, Facebook, or Instagram channels to organize your content."
              action={<ShimmerButton size="sm" onClick={() => openChannelModal()}>Add first channel</ShimmerButton>}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {channels.map((c) => (
                <div
                  key={c.id}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-4 flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-semibold text-[var(--text-primary)]">{c.name}</h3>
                      <StatusBadge tone="violet">{c.platform}</StatusBadge>
                    </div>
                    <p className="mt-1 text-xs text-[var(--text-secondary)]">
                      {c.niche || 'No niche added'}
                    </p>
                    {c.description && (
                      <p className="mt-1.5 text-xs text-[var(--text-muted)] line-clamp-2">{c.description}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <ShimmerButton size="sm" variant="secondary" onClick={() => openChannelModal(c)}>
                      Edit
                    </ShimmerButton>
                    <ShimmerButton size="sm" variant="danger" onClick={() => deleteChannel(c.id)}>
                      Delete
                    </ShimmerButton>
                  </div>
                </div>
              ))}
            </div>
          )}
        </MagicCard>
      )}

      {/* Channel Add/Edit Modal */}
      <Modal
        open={channelModalOpen}
        onClose={() => setChannelModalOpen(false)}
        title={editingChannel ? 'Edit Channel' : 'Add Channel'}
        subtitle="Saved locally in your browser (mirrors legacy creatoros_channels)."
      >
        <form onSubmit={handleSaveChannel} className="space-y-3.5">
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Channel Name</label>
            <input
              required
              value={chName}
              onChange={(e) => setChName(e.target.value)}
              placeholder="e.g. EvoStick Labs"
              className="input-field"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Platform</label>
              <select
                value={chPlatform}
                onChange={(e) => setChPlatform(e.target.value as Platform)}
                className="input-field"
              >
                {PLATFORMS.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Niche</label>
              <input
                value={chNiche}
                onChange={(e) => setChNiche(e.target.value)}
                placeholder="e.g. Science explainers"
                className="input-field"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Channel URL (optional)</label>
            <input
              value={chUrl}
              onChange={(e) => setChUrl(e.target.value)}
              placeholder="https://youtube.com/@yourchannel"
              className="input-field"
            />
          </div>
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Description</label>
            <textarea
              rows={3}
              value={chDesc}
              onChange={(e) => setChDesc(e.target.value)}
              placeholder="What is this channel about?"
              className="input-field"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <ShimmerButton type="button" variant="secondary" onClick={() => setChannelModalOpen(false)}>
              Cancel
            </ShimmerButton>
            <ShimmerButton type="submit">Save Channel</ShimmerButton>
          </div>
        </form>
      </Modal>

      {/* Project Editor Modal */}
      <Modal
        open={Boolean(viewingProject)}
        onClose={() => setViewingProject(null)}
        title={viewingProject?.topic || 'Edit Project'}
        subtitle={viewingProject ? `${viewingProject.channelName} · ${viewingProject.platform}` : undefined}
        maxWidth="max-w-2xl"
      >
        {viewingProject && (
          <div className="space-y-3">
            <textarea
              rows={14}
              value={viewingProject.content}
              onChange={(e) => {
                const val = e.target.value;
                setViewingProject({ ...viewingProject, content: val });
                updateProject(viewingProject.id, { content: val });
              }}
              className="input-field text-xs leading-relaxed font-sans"
            />
            <div className="flex justify-end gap-2">
              <ShimmerButton
                size="sm"
                variant="secondary"
                onClick={() => {
                  navigator.clipboard?.writeText(viewingProject.content);
                  pushToast('Copied project content', 'success');
                }}
              >
                <Copy className="h-3.5 w-3.5" />
                Copy
              </ShimmerButton>
              <ShimmerButton size="sm" onClick={() => setViewingProject(null)}>
                Done
              </ShimmerButton>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
