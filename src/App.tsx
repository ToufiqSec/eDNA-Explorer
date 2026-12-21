/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { Suspense, lazy, useEffect } from 'react';
import { MotionConfig } from 'motion/react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { useNavigation } from './hooks/useNavigation';
import { DashboardLayout, DashboardSection } from './layouts/DashboardLayout';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';

const AdminDashboardPage = lazy(() =>
  import('./pages/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage }))
);
const BiodiversityView = lazy(() =>
  import('./pages/dashboard/BiodiversityView').then((m) => ({ default: m.BiodiversityView }))
);
const DnaAnalysisView = lazy(() =>
  import('./pages/dashboard/DnaAnalysisView').then((m) => ({ default: m.DnaAnalysisView }))
);
const HelpSupportView = lazy(() =>
  import('./pages/dashboard/HelpSupportView').then((m) => ({ default: m.HelpSupportView }))
);
const MyDatasetsView = lazy(() =>
  import('./pages/dashboard/MyDatasetsView').then((m) => ({ default: m.MyDatasetsView }))
);
const OverviewView = lazy(() =>
  import('./pages/dashboard/OverviewView').then((m) => ({ default: m.OverviewView }))
);
const ProfileSettingsView = lazy(() =>
  import('./pages/dashboard/ProfileSettingsView').then((m) => ({ default: m.ProfileSettingsView }))
);
const ReportsView = lazy(() =>
  import('./pages/dashboard/ReportsView').then((m) => ({ default: m.ReportsView }))
);
const TaxonomyResultsView = lazy(() =>
  import('./pages/dashboard/TaxonomyResultsView').then((m) => ({ default: m.TaxonomyResultsView }))
);
const UploadDatasetView = lazy(() =>
  import('./pages/dashboard/UploadDatasetView').then((m) => ({ default: m.UploadDatasetView }))
);
const VisualisationsView = lazy(() =>
  import('./pages/dashboard/VisualisationsView').then((m) => ({ default: m.VisualisationsView }))
);

function RouteLoader() {
  return (
    <div className="min-h-[240px] flex items-center justify-center p-6">
      <div className="text-sm text-slate-500 font-mono">Loading workspace module...</div>
    </div>
  );
}

function resolveDashboardSection(pathname: string): DashboardSection {
  if (pathname === '/dashboard/upload') return 'upload';
  if (pathname === '/dashboard/datasets') return 'datasets';
  if (pathname === '/dashboard/analysis') return 'analysis';
  if (pathname === '/dashboard/taxonomy') return 'taxonomy';
  if (pathname === '/dashboard/biodiversity') return 'biodiversity';
  if (pathname === '/dashboard/visualisations') return 'visualisations';
  if (pathname === '/dashboard/reports') return 'reports';
  if (pathname === '/dashboard/profile') return 'profile';
  if (pathname === '/dashboard/help') return 'help';
  return 'overview';
}

function AppRouter() {
  const { pathname, navigate } = useNavigation();
  const { user, loading } = useAuth();

  const isDashboardRoute = pathname === '/dashboard' || pathname.startsWith('/dashboard/');

  useEffect(() => {
    if (!loading && isDashboardRoute && !user) {
      navigate('/login');
    } else if (!loading && user && (pathname === '/login' || pathname === '/register')) {
      navigate('/dashboard');
    }
  }, [loading, isDashboardRoute, user, pathname, navigate]);

  if (pathname === '/admin') {
    return (
      <Suspense fallback={<RouteLoader />}>
        <AdminDashboardPage onNavigate={navigate} />
      </Suspense>
    );
  }

  if (pathname === '/login') {
    if (!loading && user) {
      return null;
    }
    return <LoginPage onNavigate={navigate} />;
  }

  if (pathname === '/register') {
    if (!loading && user) {
      return null;
    }
    return <RegisterPage onNavigate={navigate} />;
  }

  if (isDashboardRoute) {
    if (loading || !user) {
      return (
        <div className="min-h-screen bg-[#061426] flex items-center justify-center p-6">
          <div className="text-sm text-[#A9B7C9] font-mono">Loading researcher workspace...</div>
        </div>
      );
    }

    const section = resolveDashboardSection(pathname);

    return (
      <DashboardLayout activeSection={section} onNavigate={navigate}>
        <Suspense fallback={<RouteLoader />}>
          {section === 'overview' && <OverviewView onNavigate={navigate} />}
          {section === 'upload' && <UploadDatasetView onNavigate={navigate} />}
          {section === 'datasets' && <MyDatasetsView onNavigate={navigate} />}
          {section === 'analysis' && <DnaAnalysisView onNavigate={navigate} />}
          {section === 'taxonomy' && <TaxonomyResultsView onNavigate={navigate} />}
          {section === 'biodiversity' && <BiodiversityView onNavigate={navigate} />}
          {section === 'visualisations' && <VisualisationsView onNavigate={navigate} />}
          {section === 'reports' && <ReportsView onNavigate={navigate} />}
          {section === 'profile' && <ProfileSettingsView onNavigate={navigate} />}
          {section === 'help' && <HelpSupportView />}
        </Suspense>
      </DashboardLayout>
    );
  }

  return <LandingPage onNavigate={navigate} />;
}

export default function App() {
  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <ThemeProvider>
          <AuthProvider>
            <AppRouter />
          </AuthProvider>
        </ThemeProvider>
      </MotionConfig>
    </ErrorBoundary>
  );
}
