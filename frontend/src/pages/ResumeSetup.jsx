import { useState, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  FileText, Upload, CheckCircle2, XCircle, Keyboard, Mic, Play, RotateCcw,
} from 'lucide-react';
import { api } from '../lib/api';
import { DIFFICULTIES } from '../lib/constants';
import { PageHeader, Segmented } from '../components/ui';
import LoadingOverlay from '../components/LoadingOverlay';
import { useSpeechRecognition } from '../hooks/useSpeechRecognition';

const QUESTION_COUNTS = [5, 10, 15];

/* ─── States ───────────────────────────────────────────────────────────── */
const S = { IDLE: 'idle', UPLOADING: 'uploading', READY: 'ready' };

export default function ResumeSetup() {
  const navigate = useNavigate();
  const { supported: micSupported } = useSpeechRecognition();

  const [uploadState, setUploadState] = useState(S.IDLE);
  const [fileName, setFileName]       = useState('');
  const [resumeText, setResumeText]   = useState('');
  const [charCount, setCharCount]     = useState(0);
  const [dragging, setDragging]       = useState(false);

  const [difficulty, setDifficulty]   = useState('INTERMEDIATE');
  const [count, setCount]             = useState(5);
  const [mode, setMode]               = useState('TEXT');
  const [starting, setStarting]       = useState(false);

  const inputRef = useRef(null);

  /* ─── File handling ──────────────────────────────────────────────────── */
  async function handleFile(file) {
    if (!file) return;
    if (file.type !== 'application/pdf') {
      toast.error('Please upload a PDF file.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('PDF must be smaller than 5 MB.');
      return;
    }
    setFileName(file.name);
    setUploadState(S.UPLOADING);
    try {
      const result = await api.parseResume(file);
      setResumeText(result.text);
      setCharCount(result.charCount);
      setUploadState(S.READY);
      toast.success('Resume parsed successfully!');
    } catch (e) {
      toast.error(e.message);
      setUploadState(S.IDLE);
      setFileName('');
    }
  }

  function onInputChange(e) {
    handleFile(e.target.files?.[0]);
  }

  const onDrop = useCallback((e) => {
    e.preventDefault();
    setDragging(false);
    handleFile(e.dataTransfer.files?.[0]);
  }, []);

  const onDragOver = useCallback((e) => { e.preventDefault(); setDragging(true); }, []);
  const onDragLeave = useCallback(() => setDragging(false), []);

  function reset() {
    setUploadState(S.IDLE);
    setFileName('');
    setResumeText('');
    setCharCount(0);
    if (inputRef.current) inputRef.current.value = '';
  }

  /* ─── Start interview ────────────────────────────────────────────────── */
  async function start() {
    if (!resumeText) { toast.error('Please upload your resume first.'); return; }
    setStarting(true);
    try {
      const session = await api.startInterview({
        category: 'RESUME',
        difficulty,
        numberOfQuestions: count,
        mode,
        resumeText,
      });
      navigate(`/interview/${session.id}`);
    } catch (e) {
      toast.error(e.message);
      setStarting(false);
    }
  }

  /* ─── Render ─────────────────────────────────────────────────────────── */
  return (
    <div>
      <LoadingOverlay
        open={starting}
        messages={[
          'Reading your resume…',
          'Your interviewer is crafting personalised questions…',
          'Almost ready!',
        ]}
      />

      <PageHeader
        title="Resume-based interview"
        subtitle="Upload your PDF resume and Gemini asks questions tailored to your own projects, skills, and experience — exactly what a real recruiter would focus on."
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">

          {/* ── Step 1: Upload ── */}
          <section>
            <h2 className="mb-3 text-base font-bold">1. Upload your resume (PDF)</h2>

            {uploadState === S.IDLE && (
              <div
                role="button"
                tabIndex={0}
                aria-label="Drop PDF here or click to browse"
                onDrop={onDrop}
                onDragOver={onDragOver}
                onDragLeave={onDragLeave}
                onClick={() => inputRef.current?.click()}
                onKeyDown={(e) => e.key === 'Enter' && inputRef.current?.click()}
                className={`card flex flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed p-10 text-center transition-colors cursor-pointer select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 ${
                  dragging
                    ? 'border-brand-500 bg-brand-50/60 dark:bg-brand-500/10'
                    : 'border-slate-300 hover:border-brand-400 dark:border-ink-600 dark:hover:border-brand-500'
                }`}
              >
                <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-300">
                  <Upload className="h-7 w-7" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    Drag &amp; drop your resume here
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">or click to browse — PDF only, max 5 MB</p>
                </div>
                <input
                  ref={inputRef}
                  type="file"
                  accept="application/pdf"
                  className="sr-only"
                  aria-hidden="true"
                  onChange={onInputChange}
                />
              </div>
            )}

            {uploadState === S.UPLOADING && (
              <div className="card flex items-center gap-4 rounded-2xl p-5">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-300 animate-pulse">
                  <FileText className="h-6 w-6" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">{fileName}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Extracting text…</p>
                </div>
              </div>
            )}

            {uploadState === S.READY && (
              <div className="card flex items-center gap-4 rounded-2xl border-emerald-300 bg-emerald-50/50 p-5 dark:border-emerald-500/30 dark:bg-emerald-500/5">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                  <CheckCircle2 className="h-6 w-6" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">{fileName}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {charCount.toLocaleString()} characters extracted — ready for interview
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Remove resume and upload a different one"
                  onClick={reset}
                  className="ml-auto shrink-0 rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10 dark:hover:text-rose-400 transition"
                >
                  <XCircle className="h-5 w-5" />
                </button>
              </div>
            )}

            {/* What recruiters ask section */}
            <div className="mt-3 rounded-xl bg-brand-50/60 px-4 py-3 dark:bg-brand-500/5">
              <p className="text-xs font-semibold text-brand-800 dark:text-brand-300">What Gemini will ask you about:</p>
              <ul className="mt-1.5 list-disc list-inside space-y-0.5 text-xs text-slate-600 dark:text-slate-400">
                <li>Your projects — technologies, architecture decisions, and trade-offs</li>
                <li>Skills listed on your resume — depth and real-world usage</li>
                <li>Experience and achievements — context, impact, and your role</li>
                <li>Behavioural questions — teamwork, problem-solving, growth</li>
              </ul>
            </div>
          </section>

          {/* ── Step 2: Difficulty ── */}
          <section className="grid gap-6 sm:grid-cols-2">
            <div>
              <h2 className="mb-3 text-base font-bold">2. Difficulty</h2>
              <Segmented
                name="Difficulty"
                value={difficulty}
                onChange={setDifficulty}
                options={DIFFICULTIES.map((d) => ({ value: d.key, label: d.label }))}
              />
              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                {DIFFICULTIES.find((d) => d.key === difficulty)?.desc}
              </p>
            </div>
            <div>
              <h2 className="mb-3 text-base font-bold">3. Number of questions</h2>
              <Segmented
                name="Number of questions"
                value={count}
                onChange={setCount}
                options={QUESTION_COUNTS.map((n) => ({ value: n, label: `${n} questions` }))}
              />
              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">3 minutes per question.</p>
            </div>
          </section>

          {/* ── Step 3: Mode ── */}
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

        {/* ── Sidebar summary ── */}
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="card p-5">
            <h2 className="text-base font-bold">Your interview</h2>

            <div className="mt-4 flex items-center gap-3">
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                <FileText className="h-6 w-6" />
              </span>
              <div>
                <p className="font-semibold text-slate-900 dark:text-white">Resume Interview</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {DIFFICULTIES.find((d) => d.key === difficulty)?.label}
                </p>
              </div>
            </div>

            <dl className="mt-5 space-y-2 border-t border-slate-200 pt-4 text-sm dark:border-ink-700">
              <div className="flex justify-between">
                <dt className="text-slate-500 dark:text-slate-400">Resume</dt>
                <dd className="max-w-[140px] truncate text-right font-semibold">
                  {uploadState === S.READY ? fileName : <span className="font-normal text-slate-400">Not uploaded</span>}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500 dark:text-slate-400">Questions</dt>
                <dd className="font-semibold">{count}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500 dark:text-slate-400">Time limit</dt>
                <dd className="font-semibold">{count * 3} min</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500 dark:text-slate-400">Mode</dt>
                <dd className="font-semibold">{mode === 'TEXT' ? 'Text' : 'Voice'}</dd>
              </div>
            </dl>

            <button
              type="button"
              className="btn-primary mt-6 w-full"
              onClick={start}
              disabled={starting || uploadState !== S.READY}
            >
              <Play className="h-4 w-4" />
              {uploadState !== S.READY ? 'Upload resume to start' : 'Start interview'}
            </button>

            {uploadState === S.READY && (
              <button
                type="button"
                className="btn-secondary mt-2 w-full"
                onClick={reset}
              >
                <RotateCcw className="h-4 w-4" />
                Change resume
              </button>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
