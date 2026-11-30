import { Link, Route, Routes } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import Layout from './components/Layout';
import { useApp } from './context/AppContext';
import Dashboard from './pages/Dashboard';
import InterviewSetup from './pages/InterviewSetup';
import ResumeSetup from './pages/ResumeSetup';
import LiveInterview from './pages/LiveInterview';
import Results from './pages/Results';
import History from './pages/History';
import Analytics from './pages/Analytics';
import Settings from './pages/Settings';

function ThemedToaster() {
  const { theme } = useApp();
  const dark = theme === 'dark';
  return (
    <Toaster
      position="top-right"
      toastOptions={{
        duration: 4000,
        style: {
          background: dark ? '#15212a' : '#ffffff',
          color: dark ? '#e2e8f0' : '#0f172a',
          border: `1px solid ${dark ? '#1e2d38' : '#e2e8f0'}`,
          borderRadius: '12px',
          fontSize: '14px',
        },
      }}
    />
  );
}

function NotFound() {
  return (
    <div className="card mx-auto mt-10 max-w-md p-10 text-center">
      <p className="font-display text-5xl font-extrabold text-brand-700 dark:text-brand-300">404</p>
      <h1 className="mt-2 text-xl font-bold">That page does not exist</h1>
      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">The link may be old or mistyped.</p>
      <Link to="/" className="btn-primary mt-6">
        Back to dashboard
      </Link>
    </div>
  );
}

export default function App() {
  return (
    <>
      <ThemedToaster />
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Dashboard />} />
          <Route path="setup" element={<InterviewSetup />} />
          <Route path="resume" element={<ResumeSetup />} />
          <Route path="interview/:id" element={<LiveInterview />} />
          <Route path="report/:id" element={<Results />} />
          <Route path="history" element={<History />} />
          <Route path="analytics" element={<Analytics />} />
          <Route path="settings" element={<Settings />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </>
  );
}
