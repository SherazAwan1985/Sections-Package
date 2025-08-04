import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { Frame } from '@shopify/polaris';
import { useAppBridge } from '@shopify/app-bridge-react';
import { Redirect } from '@shopify/app-bridge/actions';
import { useAuthContext } from './contexts/AuthContext';
import { Navigation } from './components/Navigation';
import { LoadingPage } from './components/LoadingPage';
import { Dashboard } from './pages/Dashboard';
import { Sections } from './pages/Sections';
import { SectionEditor } from './pages/SectionEditor';
import { Packages } from './pages/Packages';
import { PackageEditor } from './pages/PackageEditor';
import { Themes } from './pages/Themes';
import { Settings } from './pages/Settings';
import { AuthProvider } from './contexts/AuthContext';

function AppContent() {
  const app = useAppBridge();
  const { user, loading, error } = useAuthContext();

  // Handle authentication errors
  React.useEffect(() => {
    if (error && error.includes('authentication')) {
      const redirect = Redirect.create(app);
      redirect.dispatch(Redirect.Action.REMOTE, '/install');
    }
  }, [app, error]);

  if (loading) {
    return <LoadingPage />;
  }

  if (!user) {
    return <LoadingPage message="Authenticating..." />;
  }

  return (
    <Frame navigation={<Navigation />}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/sections" element={<Sections />} />
        <Route path="/sections/new" element={<SectionEditor />} />
        <Route path="/sections/:id/edit" element={<SectionEditor />} />
        <Route path="/packages" element={<Packages />} />
        <Route path="/packages/new" element={<PackageEditor />} />
        <Route path="/packages/:id/edit" element={<PackageEditor />} />
        <Route path="/themes" element={<Themes />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </Frame>
  );
}

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App;
