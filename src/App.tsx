import React from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AuthModal } from './components/AuthModal';
import { ConsentBanner } from './components/ConsentBanner';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Layout } from './components/Layout';
import { AppProvider } from './context/AppContext';
import { AnalyzeView } from './pages/AnalyzeView';
import { BenchmarkView } from './pages/BenchmarkView';
import { BrilliantsView } from './pages/BrilliantsView';
import { DominationView } from './pages/DominationView';
import { DownloadView } from './pages/DownloadView';
import { EditorView } from './pages/EditorView';
import { HomeView } from './pages/HomeView';
import { ImportView } from './pages/ImportView';
import { MistakesView } from './pages/MistakesView';
import { NotFoundView } from './pages/NotFoundView';
import { OpeningsView } from './pages/OpeningsView';
import { PlayView } from './pages/PlayView';
import { PrivacyView } from './pages/PrivacyView';
import { SettingsView } from './pages/SettingsView';
import { TermsView } from './pages/TermsView';

export const App: React.FC = () => {
  return (
    <ErrorBoundary>
      <AppProvider>
        <BrowserRouter basename={import.meta.env.BASE_URL}>
          <Layout>
            <Routes>
              <Route path="/" element={<HomeView />} />
              <Route path="/import" element={<ImportView />} />
              <Route path="/analyze" element={<AnalyzeView />} />
              <Route path="/mistakes" element={<MistakesView />} />
              <Route path="/brilliants" element={<BrilliantsView />} />
              <Route path="/benchmark" element={<BenchmarkView />} />
              <Route path="/openings" element={<OpeningsView />} />
              <Route path="/play" element={<PlayView />} />
              <Route path="/editor" element={<EditorView />} />
              <Route path="/domination" element={<DominationView />} />
              <Route path="/settings" element={<SettingsView />} />
              <Route path="/download" element={<DownloadView />} />
              <Route path="/privacy" element={<PrivacyView />} />
              <Route path="/terms" element={<TermsView />} />
              <Route path="*" element={<NotFoundView />} />
            </Routes>
          </Layout>
          <AuthModal />
          <ConsentBanner />
        </BrowserRouter>
      </AppProvider>
    </ErrorBoundary>
  );
};

export default App;
