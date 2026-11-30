import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Keyboard, Mic, Play } from 'lucide-react';
import { api } from '../lib/api';
import { CATEGORIES, DIFFICULTIES, QUESTION_COUNTS, categoryMeta, difficultyLabel } from '../lib/constants';
import { PageHeader, Segmented } from '../components/ui';
import LoadingOverlay from '../components/LoadingOverlay';
import { useSpeechRecognition } from '../hooks/useSpeechRecognition';

export default function InterviewSetup() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { supported: micSupported } = useSpeechRecognition();

  const initialCategory = CATEGORIES.some((c) => c.key === params.get('category')) ? params.get('category') : 'JAVA';
  const initialDifficulty = DIFFICULTIES.some((d) => d.key === params.get('difficulty')) ? params.get('difficulty') : 'BEGINNER';
  const initialCount = QUESTION_COUNTS.includes(Number(params.get('count'))) ? Number(params.get('count')) : 5;

  const [category, setCategory] = useState(initialCategory);
  const [difficulty, setDifficulty] = useState(initialDifficulty);
  const [count, setCount] = useState(initialCount);
  const [mode, setMode] = useState('TEXT');
  const [starting, setStarting] = useState(false);

  async function start() {
    setStarting(true);
    try {
      const session = await api.startInterview({ category, difficulty, numberOfQuestions: count, mode });
      navigate(`/interview/${session.id}`);
    } catch (e) {
      toast.error(e.message);
      setStarting(false);
    }
  }

  const meta = categoryMeta(category);

  return (
    <div>
      <LoadingOverlay open={starting} messages={['Setting up your interview...', 'Your interviewer is thinking of a first question...']} />
      <PageHeader title="Set up your interview" subtitle="Choose what you want to be asked. You can finish early any time and still get a report." />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <section>
            <h2 className="mb-3 text-base font-bold">1. Interview category</h2>
            <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Interview category">
              {CATEGORIES.map((c) => {
                const active = c.key === category;
                const Icon = c.icon;
                return (
                  <button
                    key={c.key}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setCategory(c.key)}
                    className={`card flex items-center gap-3 p-3.5 text-left transition focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 ${
                      active ? '!border-brand-600 bg-brand-50/60 ring-1 ring-brand-600 dark:!border-brand-400 dark:bg-brand-500/10 dark:ring-brand-400' : 'card-interactive'
                    }`}
                  >
                    <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${c.tone}`}>
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold text-slate-900 dark:text-white">{c.label}</span>
                      <span className="block truncate text-xs text-slate-500 dark:text-slate-400">{c.desc}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="grid gap-6 sm:grid-cols-2">
            <div>
              <h2 className="mb-3 text-base font-bold">2. Difficulty</h2>
              <Segmented
                name="Difficulty"
                value={difficulty}
                onChange={setDifficulty}
                options={DIFFICULTIES.map((d) => ({ value: d.key, label: d.label }))}
              />
              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">{DIFFICULTIES.find((d) => d.key === difficulty)?.desc}</p>
            </div>
            <div>
              <h2 className="mb-3 text-base font-bold">3. Number of questions</h2>
              <Segmented
                name="Number of questions"
                value={count}
                onChange={setCount}
                options={QUESTION_COUNTS.map((n) => ({ value: n, label: `${n} questions` }))}
              />
              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">You get 3 minutes per question.</p>
            </div>
          </section>

          <section>
            <h2 className="mb-3 text-base font-bold">4. Interview mode</h2>
            <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Interview mode">
              {[
                { key: 'TEXT', icon: Keyboard, title: 'Text mode', desc: 'Type your answers. Questions can be read aloud if you turn that on.' },
                { key: 'VOICE', icon: Mic, title: 'Voice mode', desc: 'Questions are spoken and you answer with your microphone.' },
              ].map((m) => {
                const active = mode === m.key;
                const Icon = m.icon;
                return (
                  <button
                    key={m.key}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setMode(m.key)}
                    className={`card flex items-start gap-3 p-4 text-left transition focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 ${
                      active ? '!border-brand-600 bg-brand-50/60 ring-1 ring-brand-600 dark:!border-brand-400 dark:bg-brand-500/10 dark:ring-brand-400' : 'card-interactive'
                    }`}
                  >
                    <Icon className="mt-0.5 h-5 w-5 shrink-0 text-brand-700 dark:text-brand-300" />
                    <span>
                      <span className="block text-sm font-semibold text-slate-900 dark:text-white">{m.title}</span>
                      <span className="block text-xs text-slate-500 dark:text-slate-400">{m.desc}</span>
                    </span>
                  </button>
                );
              })}
            </div>
            {mode === 'VOICE' && !micSupported && (
              <p className="mt-3 rounded-xl bg-amber-50 p-3 text-xs text-amber-800 dark:bg-amber-500/10 dark:text-amber-300">
                This browser does not support speech recognition. Use Chrome or Edge for the microphone, or type your answers.
              </p>
            )}
          </section>
        </div>

        {/* Summary */}
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="card p-5">
            <h2 className="text-base font-bold">Your interview</h2>
            <div className="mt-4 flex items-center gap-3">
              <span className={`flex h-12 w-12 items-center justify-center rounded-xl ${meta.tone}`}>
                <meta.icon className="h-6 w-6" />
              </span>
              <div>
                <p className="font-semibold text-slate-900 dark:text-white">{meta.label}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">{difficultyLabel(difficulty)}</p>
              </div>
            </div>
            <dl className="mt-5 space-y-2 border-t border-slate-200 pt-4 text-sm dark:border-ink-700">
              <div className="flex justify-between"><dt className="text-slate-500 dark:text-slate-400">Questions</dt><dd className="font-semibold">{count}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-500 dark:text-slate-400">Time limit</dt><dd className="font-semibold">{count * 3} min</dd></div>
              <div className="flex justify-between"><dt className="text-slate-500 dark:text-slate-400">Mode</dt><dd className="font-semibold">{mode === 'TEXT' ? 'Text' : 'Voice'}</dd></div>
            </dl>
            <button type="button" className="btn-primary mt-6 w-full" onClick={start} disabled={starting}>
              <Play className="h-4 w-4" /> Start interview
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
