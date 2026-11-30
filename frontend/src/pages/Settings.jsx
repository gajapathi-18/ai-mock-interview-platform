import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { CheckCircle2, Moon, Sun, Trash2, Volume2, XCircle } from 'lucide-react';
import { api, getClientId, resetClientId } from '../lib/api';
import { useApi } from '../hooks/useApi';
import { useApp } from '../context/AppContext';
import { useSpeechSynthesis } from '../hooks/useSpeechSynthesis';
import { useSpeechRecognition } from '../hooks/useSpeechRecognition';
import { PageHeader, Segmented, Skeleton, Toggle } from '../components/ui';
import { ConfirmDialog } from '../components/Modal';

function Section({ title, children }) {
  return (
    <section className="card p-5 sm:p-6">
      <h2 className="mb-4 text-base font-bold">{title}</h2>
      <div className="space-y-5">{children}</div>
    </section>
  );
}

export default function Settings() {
  const navigate = useNavigate();
  const { theme, setTheme, prefs, setPrefs } = useApp();
  const { speak, supported: ttsSupported } = useSpeechSynthesis(prefs.speechRate);
  const { supported: micSupported } = useSpeechRecognition();
  const { data: health, loading, error } = useApi(() => api.health(), []);
  const [confirm, setConfirm] = useState(null); // 'delete' | 'reset'
  const [busy, setBusy] = useState(false);

  async function run() {
    setBusy(true);
    try {
      if (confirm === 'delete') {
        await api.deleteAllInterviews();
        toast.success('All interviews deleted');
      } else {
        resetClientId();
        toast.success('Started a fresh anonymous profile');
      }
      setConfirm(null);
      navigate('/');
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader title="Settings" subtitle="Everything is stored in this browser and your local database. There is no account." />

      <Section title="Appearance">
        <Segmented
          name="Theme"
          value={theme}
          onChange={setTheme}
          options={[{ value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }]}
        />
        <p className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          {theme === 'dark' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />} Your choice is remembered on this device.
        </p>
      </Section>

      <Section title="Voice">
        <Toggle checked={prefs.autoSpeak} onChange={(v) => setPrefs({ autoSpeak: v })} label="Read questions aloud" description="Voice-mode interviews always read questions aloud." />
        <div>
          <label htmlFor="rate" className="mb-1 block text-sm font-semibold text-slate-800 dark:text-slate-100">Speaking speed: {prefs.speechRate.toFixed(1)}x</label>
          <input id="rate" type="range" min="0.7" max="1.4" step="0.1" value={prefs.speechRate} onChange={(e) => setPrefs({ speechRate: Number(e.target.value) })} className="w-full accent-brand-600" />
          <button type="button" className="btn-secondary mt-2" disabled={!ttsSupported} onClick={() => speak('Tell me about the difference between an interface and an abstract class.')}>
            <Volume2 className="h-4 w-4" /> Test voice
          </button>
          {!ttsSupported && <p className="mt-2 text-xs text-amber-700 dark:text-amber-300">Text-to-speech is not supported in this browser.</p>}
        </div>
        <div>
          <label htmlFor="lang" className="mb-1 block text-sm font-semibold text-slate-800 dark:text-slate-100">Dictation language</label>
          <select id="lang" className="input" value={prefs.recognitionLang} onChange={(e) => setPrefs({ recognitionLang: e.target.value })} disabled={!micSupported}>
            <option value="en-US">English (US)</option>
            <option value="en-IN">English (India)</option>
            <option value="en-GB">English (UK)</option>
          </select>
          {!micSupported && <p className="mt-2 text-xs text-amber-700 dark:text-amber-300">Speech-to-text needs Chrome or Edge.</p>}
        </div>
      </Section>

      <Section title="Server status">
        {loading ? <Skeleton className="h-10" /> : error ? (
          <p className="flex items-center gap-2 text-sm text-rose-600 dark:text-rose-400"><XCircle className="h-5 w-5" /> {error.message}</p>
        ) : (
          <ul className="space-y-2 text-sm">
            <li className="flex items-center gap-2"><CheckCircle2 className="h-5 w-5 text-emerald-500" /> Backend is running</li>
            <li className="flex items-center gap-2">
              {health.aiConfigured ? <CheckCircle2 className="h-5 w-5 text-emerald-500" /> : <XCircle className="h-5 w-5 text-rose-500" />}
              {health.aiConfigured ? `Gemini connected (model ${health.model})` : 'Gemini API key missing. Set GEMINI_API_KEY in backend/.env and restart.'}
            </li>
          </ul>
        )}
      </Section>

      <Section title="Your data">
        <p className="text-xs text-slate-500 dark:text-slate-400">Anonymous profile id: <code className="rounded bg-slate-100 px-1.5 py-0.5 dark:bg-ink-700">{getClientId().slice(0, 8)}...</code></p>
        <div className="flex flex-wrap gap-3">
          <button type="button" className="btn-secondary" onClick={() => setConfirm('reset')}>Start a fresh profile</button>
          <button type="button" className="btn-danger" onClick={() => setConfirm('delete')}><Trash2 className="h-4 w-4" /> Delete all interviews</button>
        </div>
      </Section>

      <ConfirmDialog
        open={Boolean(confirm)}
        danger
        title={confirm === 'delete' ? 'Delete all interviews?' : 'Start a fresh profile?'}
        message={confirm === 'delete'
          ? 'Every interview, answer and report saved for this browser will be permanently removed.'
          : 'This browser gets a new anonymous id, so your dashboard starts empty. Old interviews stay in the database but you will no longer see them.'}
        confirmLabel={confirm === 'delete' ? 'Delete everything' : 'Start fresh'}
        loading={busy}
        onConfirm={run}
        onCancel={() => setConfirm(null)}
      />
    </div>
  );
}
