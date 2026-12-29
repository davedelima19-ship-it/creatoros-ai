import React, { Suspense, lazy } from 'react';
import { AppShell } from './components/AppShell';
import { AgentsPage } from './pages/AgentsPage';
import { CalendarPage } from './pages/CalendarPage';
import { ClaudeTemplatesPage } from './pages/ClaudeTemplatesPage';
import { CommandCenterPage } from './pages/CommandCenterPage';
import { ContentStudioPage } from './pages/ContentStudioPage';
import { DashboardPage } from './pages/DashboardPage';
import { DiscoveryPage } from './pages/DiscoveryAndNichePage';
import { ThumbnailStudioPage, VideoEditorPage } from './pages/EditorAndThumbnailPage';
import { ImageGeneratorPage } from './pages/ImageGeneratorPage';
import { ProvidersPage } from './pages/ProvidersPage';
import { ScriptGeneratorPage } from './pages/ScriptGeneratorPage';
import { SettingsPage } from './pages/SettingsPage';
import { SocialMediaPage } from './pages/SocialMediaPage';
import { VideoGeneratorPage, VoiceGeneratorPage } from './pages/VideoAndVoicePage';
import { WorkflowsPage } from './pages/WorkflowsPage';
import { AppProvider, useAppStore } from './store/useAppStore';

const AnalyticsPage = lazy(() =>
  import('./pages/AnalyticsPage').then((m) => ({ default: m.AnalyticsPage }))
);

class RouteErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="rounded-2xl border border-red-500/25 bg-[var(--bg-card)] p-8 text-center space-y-3">
          <p className="text-sm font-semibold text-[var(--text-primary)]">
            Could not load this module.
          </p>
          <p className="text-xs text-[var(--text-secondary)]">
            Check your connection and retry.
          </p>
          <button
            onClick={() => this.setState({ hasError: false })}
            className="rounded-xl bg-violet-500 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
          >
            Retry
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

const PageRouter: React.FC = () => {
  const { activePage } = useAppStore();

  switch (activePage) {
    case 'dashboard': return <DashboardPage />;
    case 'commands': return <CommandCenterPage />;
    case 'templates': return <ClaudeTemplatesPage />;
    case 'agents': return <AgentsPage />;
    case 'discovery': return <DiscoveryPage mode="discovery" />;
    case 'niche': return <DiscoveryPage mode="niche" />;
    case 'studio': return <ContentStudioPage />;
    case 'scripts': return <ScriptGeneratorPage />;
    case 'images': return <ImageGeneratorPage />;
    case 'videos': return <VideoGeneratorPage />;
    case 'voice': return <VoiceGeneratorPage />;
    case 'editor': return <VideoEditorPage />;
    case 'thumbnails': return <ThumbnailStudioPage />;
    case 'social': return <SocialMediaPage />;
    case 'workflows': return <WorkflowsPage />;
    case 'calendar': return <CalendarPage />;
    case 'analytics':
      return (
        <RouteErrorBoundary>
          <Suspense fallback={<div className="p-8 text-center text-sm text-[var(--text-muted)]">Loading analytics charts...</div>}>
            <AnalyticsPage />
          </Suspense>
        </RouteErrorBoundary>
      );
    case 'providers': return <ProvidersPage />;
    case 'settings': return <SettingsPage />;
    default: return <DashboardPage />;
  }
};

export const App: React.FC = () => (
  <AppProvider>
    <AppShell>
      <PageRouter />
    </AppShell>
  </AppProvider>
);

export default App;
