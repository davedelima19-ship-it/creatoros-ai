import React, { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  HonestyCallout,
  MagicCard,
  NumberTicker,
  PageHeader,
} from '../components/ui/Primitives';
import { PROJECT_STATUSES, useAppStore } from '../store/useAppStore';

const COLORS = ['#8B5CF6', '#3B82F6', '#22C55E', '#F59E0B', '#EC4899', '#14B8A6', '#71717A'];

export const AnalyticsPage: React.FC = () => {
  const { projects, assets, workflows, calendar, agents } = useAppStore();

  const statusData = useMemo(
    () =>
      PROJECT_STATUSES.map((s) => ({
        name: s,
        count: projects.filter((p) => p.status === s).length,
      })).filter((d) => d.count > 0 || projects.length === 0),
    [projects]
  );

  const assetData = useMemo(() => {
    const map: Record<string, number> = {};
    for (const a of assets) {
      map[a.type] = (map[a.type] || 0) + 1;
    }
    return Object.entries(map).map(([name, value]) => ({ name, value }));
  }, [assets]);

  const totalRuns = agents.reduce((sum, a) => sum + a.history.length, 0);
  const completedWorkflowSteps = workflows.reduce(
    (sum, wf) => sum + wf.steps.filter((s) => s.status === 'completed').length,
    0
  );

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Workspace Telemetry"
        title="Analytics"
        description="Track real content production velocity, completed workflow steps, saved assets, and calendar activity inside CreatorOS AI."
      />

      <HonestyCallout title="No Invented Platform Metrics">
        External YouTube views, TikTok engagement, watch time, and revenue are <strong>never fabricated</strong>. Charts below visualize only your actual saved CreatorOS AI workspace data. Connect official platform APIs in a future backend phase to pull live external analytics.
      </HonestyCallout>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <MagicCard className="p-4">
          <p className="text-xs text-[var(--text-secondary)]">Total Projects</p>
          <p className="mt-1.5 text-2xl font-bold"><NumberTicker value={projects.length} /></p>
        </MagicCard>
        <MagicCard className="p-4">
          <p className="text-xs text-[var(--text-secondary)]">Saved Media Assets</p>
          <p className="mt-1.5 text-2xl font-bold"><NumberTicker value={assets.length} /></p>
        </MagicCard>
        <MagicCard className="p-4">
          <p className="text-xs text-[var(--text-secondary)]">Agent Runs Logged</p>
          <p className="mt-1.5 text-2xl font-bold"><NumberTicker value={totalRuns} /></p>
        </MagicCard>
        <MagicCard className="p-4">
          <p className="text-xs text-[var(--text-secondary)]">Workflow Steps Done</p>
          <p className="mt-1.5 text-2xl font-bold text-emerald-400">
            <NumberTicker value={completedWorkflowSteps} />
          </p>
        </MagicCard>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <MagicCard interactive={false} className="p-5">
          <h2 className="text-sm font-semibold mb-1">Projects by Pipeline Status</h2>
          <p className="text-xs text-[var(--text-muted)] mb-4">
            {projects.length === 0 ? 'Add projects in Content Studio to populate this chart.' : 'Live breakdown of your current production queue'}
          </p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={statusData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(113,113,122,0.2)" />
                <XAxis dataKey="name" tick={{ fill: '#A1A1AA', fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fill: '#A1A1AA', fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    background: '#15151A',
                    border: '1px solid rgba(255,255,255,0.12)',
                    borderRadius: '10px',
                    color: '#FAFAFA',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="count" radius={[6, 6, 0, 0]} fill="#8B5CF6" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </MagicCard>

        <MagicCard interactive={false} className="p-5">
          <h2 className="text-sm font-semibold mb-1">Saved Assets Distribution</h2>
          <p className="text-xs text-[var(--text-muted)] mb-4">
            {assetData.length === 0 ? 'Save scripts, prompts, images, or thumbnails to see your mix.' : 'Breakdown by content asset type'}
          </p>
          {assetData.length === 0 ? (
            <div className="h-64 flex items-center justify-center rounded-xl border border-dashed border-[var(--border-strong)] text-xs text-[var(--text-muted)]">
              No saved assets yet (0 data points)
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={assetData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={86}
                    label
                  >
                    {assetData.map((_, i) => (
                      <Cell key={i} fill={COLORS[i % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      background: '#15151A',
                      border: '1px solid rgba(255,255,255,0.12)',
                      borderRadius: '10px',
                      color: '#FAFAFA',
                      fontSize: '12px',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </MagicCard>
      </div>

      <MagicCard interactive={false} className="p-5">
        <h2 className="text-sm font-semibold mb-2">Calendar Readiness</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          {(['Planned', 'Draft', 'Scheduled', 'Published'] as const).map((st) => (
            <div key={st} className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-3">
              <p className="text-[var(--text-muted)]">{st}</p>
              <p className="mt-1 text-xl font-bold text-[var(--text-primary)]">
                {calendar.filter((c) => c.status === st).length}
              </p>
            </div>
          ))}
        </div>
      </MagicCard>
    </div>
  );
};
