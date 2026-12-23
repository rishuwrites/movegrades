import React from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AuthModal } from './components/AuthModal';
import { ConsentBanner } from './components/ConsentBanner';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Layout } from './components/Layout';
import { AppProvider } from './context/AppContext';
import { LanguageProvider } from './i18n/LanguageContext';
import { AnalyzeView } from './pages/AnalyzeView';
import { BenchmarkView } from './pages/BenchmarkView';
import { BrilliantsView } from './pages/BrilliantsView';
import { DominationView } from './pages/DominationView';
import { DownloadView } from './pages/DownloadView';
import { EditorView } from './pages/EditorView';
import { FaqView } from './pages/FaqView';
import { FeaturesView } from './pages/FeaturesView';
import { HomeView } from './pages/HomeView';
import { HowItWorksView } from './pages/HowItWorksView';
import { ImportView } from './pages/ImportView';
import { LearnView } from './pages/LearnView';
import { MistakesView } from './pages/MistakesView';
import { NotFoundView } from './pages/NotFoundView';
import { OpeningsView } from './pages/OpeningsView';
import { PlayView } from './pages/PlayView';
import { PrivacyView } from './pages/PrivacyView';
import { SettingsView } from './pages/SettingsView';
import { SupportView } from './pages/SupportView';
import { TermsView } from './pages/TermsView';

export const App: React.FC = () => {
  return (
    <ErrorBoundary>
      <LanguageProvider>
        <AppProvider>
        <BrowserRouter basename={import.meta.env.BASE_URL}>
          <Layout>
            <Routes>
              <Route path="/" element={<HomeView />} />
              <Route path="/features" element={<FeaturesView />} />
              <Route path="/how-it-works" element={<HowItWorksView />} />
              <Route path="/import" element={<ImportView />} />
              <Route path="/learn" element={<LearnView />} />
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
              <Route path="/faq" element={<FaqView />} />
              <Route path="/support" element={<SupportView />} />
              <Route path="/privacy" element={<PrivacyView />} />
              <Route path="/terms" element={<TermsView />} />
              <Route path="*" element={<NotFoundView />} />
            </Routes>
          </Layout>
          <AuthModal />
          <ConsentBanner />
        </BrowserRouter>
        </AppProvider>
      </LanguageProvider>
    </ErrorBoundary>
  );
};

export default App;
