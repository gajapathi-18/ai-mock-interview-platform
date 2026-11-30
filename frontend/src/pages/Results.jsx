import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ChevronDown, Download, LayoutDashboard, RotateCcw, Shuffle, ThumbsDown, ThumbsUp } from 'lucide-react';
import { api } from '../lib/api';
import { useApi } from '../hooks/useApi';
import { fmtDateTime, fmtDuration, difficultyLabel, scoreTone } from '../lib/constants';
import { ErrorState, ProgressBar, ScoreRing, Skeleton } from '../components/ui';
import { QuestionScoreChart, SkillRadar } from '../components/Charts';
import FeedbackSections from '../components/FeedbackSections';
import LoadingOverlay from '../components/LoadingOverlay';

function Chips({ items, tone, empty }) {
  if (!items?.length) return <p className="text-sm text-slate-500 dark:text-slate-400">{empty}</p>;
  return (
    <div className="flex flex-wrap gap-2">
      {items.map((t) => (
        <span key={t} className={`chip !text-sm ${tone}`}>{t}</span>
      ))}
    </div>
  );
}

function DetailCard({ d }) {
  const [open, setOpen] = useState(false);
  const tone = scoreTone(d.score * 10);
  return (
    <div className="card overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-start gap-3 p-4 text-left hover:bg-slate-50 dark:hover:bg-ink-800"
      >
        <span className={`chip shrink-0 ${tone.soft}`}>{d.score}/10</span>
        <span className="min-w-0 flex-1">
          <span className="block text-xs text-slate-500 dark:text-slate-400">Question {d.index} - {d.topic}</span>
          <span className="block text-sm font-semibold text-slate-900 dark:text-white">{d.question}</span>
        </span>
        <ChevronDown className={`mt-1 h-4 w-4 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="space-y-4 border-t border-slate-200 p-4 dark:border-ink-700">
          {d.verdict && <p className="text-sm font-medium text-slate-800 dark:text-slate-100">{d.verdict}</p>}
          <div>
            <p className="mb-1 text-xs font-semibold text-slate-500 dark:text-slate-400">Your answer</p>
            <p className="whitespace-pre-wrap rounded-xl bg-slate-100 p-3 text-sm dark:bg-ink-800">{d.answer}</p>
          </div>
          <FeedbackSections data={d} />
        </div>
      )}
    </div>
  );
}

export default function Results() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: r, loading, error, reload } = useApi(() => api.getReport(id), [id]);
  const [restarting, setRestarting] = useState(false);

  async function retake() {
    setRestarting(true);
    try {
      const s = await api.startInterview({
        category: r.category,
        difficulty: r.difficulty,
        numberOfQuestions: [5, 10, 15].includes(r.totalQuestions) ? r.totalQuestions : 5,
        mode: r.mode,
      });
      navigate(`/interview/${s.id}`);
    } catch (e) {
      toast.error(e.message);
      setRestarting(false);
    }
  }

  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (loading || !r) {
    return (
      <div className="space-y-5">
        <Skeleton className="h-44 rounded-2xl" />
        <Skeleton className="h-64 rounded-2xl" />
      </div>
    );
  }

  const tone = scoreTone(r.overallScore);
  const skills = [
    ['Technical knowledge', r.technicalScore],
    ['Answer clarity', r.clarityScore],
    ['Concept understanding', r.conceptScore],
  ];

  return (
    <div className="space-y-6">
      <LoadingOverlay open={restarting} messages={['Setting up your retake...', 'Preparing a fresh set of questions...']} />

      {/* Overview */}
      <section className="card p-6 sm:p-8">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
          <ScoreRing value={r.overallScore} size={132} stroke={12} sublabel="out of 100" />
          <div className="flex-1">
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {r.categoryLabel} - {difficultyLabel(r.difficulty)} - {fmtDateTime(r.date)}
            </p>
            <h1 className="mt-1 text-3xl font-extrabold">
              <span className={tone.text}>{r.level}</span>
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-700 dark:text-slate-300">{r.summary}</p>
            <div className="mt-4 flex flex-wrap gap-x-6 gap-y-1 text-sm text-slate-600 dark:text-slate-400">
              <span><b className="text-slate-900 dark:text-white">{r.questionsAnswered}</b> of {r.totalQuestions} answered</span>
              <span>Average <b className="text-slate-900 dark:text-white">{r.averageScore}</b>/10</span>
              <span>Time <b className="text-slate-900 dark:text-white">{fmtDuration(r.durationSeconds)}</b></span>
            </div>
          </div>
        </div>
        <div className="mt-6 flex flex-wrap gap-3 border-t border-slate-200 pt-5 dark:border-ink-700">
          <button type="button" className="btn-primary" onClick={retake} disabled={restarting}><RotateCcw className="h-4 w-4" /> Retake interview</button>
          <Link to="/setup" className="btn-secondary"><Shuffle className="h-4 w-4" /> Try another interview</Link>
          <Link to="/" className="btn-secondary"><LayoutDashboard className="h-4 w-4" /> View dashboard</Link>
          <button type="button" className="btn-ghost" onClick={async () => { const { exportReportPdf } = await import('../lib/reportPdf'); exportReportPdf(r); toast.success('PDF downloaded'); }}>
            <Download className="h-4 w-4" /> Export PDF
          </button>
        </div>
      </section>

      {/* Charts */}
      <section className="grid gap-6 lg:grid-cols-5">
        <div className="card p-5 lg:col-span-2">
          <h2 className="text-base font-bold">Skill breakdown</h2>
          <SkillRadar technical={r.technicalScore} clarity={r.clarityScore} concept={r.conceptScore} />
          <div className="mt-2 space-y-3">
            {skills.map(([label, val]) => (
              <div key={label}>
                <div className="mb-1 flex justify-between text-xs"><span>{label}</span><span className="font-semibold">{val}/100</span></div>
                <ProgressBar value={val} />
              </div>
            ))}
          </div>
        </div>
        <div className="card p-5 lg:col-span-3">
          <h2 className="text-base font-bold">Score for each question</h2>
          <p className="mb-2 text-xs text-slate-500 dark:text-slate-400">Out of 10. Hover a bar to see the topic.</p>
          <QuestionScoreChart details={r.details} />
        </div>
      </section>

      {/* Topics */}
      <section className="grid gap-6 md:grid-cols-2">
        <div className="card p-5">
          <h2 className="mb-3 flex items-center gap-2 text-base font-bold"><ThumbsUp className="h-5 w-5 text-emerald-500" /> Strongest topics</h2>
          <Chips items={r.strongTopics} tone="bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300" empty="No topic reached a 7/10 average in this interview." />
        </div>
        <div className="card p-5">
          <h2 className="mb-3 flex items-center gap-2 text-base font-bold"><ThumbsDown className="h-5 w-5 text-rose-500" /> Weakest topics</h2>
          <Chips items={r.weakTopics} tone="bg-rose-100 text-rose-800 dark:bg-rose-500/15 dark:text-rose-300" empty="No weak topics. Great job!" />
        </div>
      </section>

      {/* Study + plan */}
      <section className="grid gap-6 md:grid-cols-2">
        <div className="card p-5">
          <h2 className="mb-3 text-base font-bold">Topics to study next</h2>
          <ul className="space-y-2 text-sm">
            {r.studyTopics.map((t) => (
              <li key={t} className="flex gap-2"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500" />{t}</li>
            ))}
          </ul>
        </div>
        <div className="card p-5">
          <h2 className="mb-3 text-base font-bold">Your improvement plan</h2>
          <ol className="space-y-3 text-sm">
            {r.improvementPlan.map((step, i) => (
              <li key={i} className="flex gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-100 text-xs font-bold text-brand-800 dark:bg-brand-500/20 dark:text-brand-200">{i + 1}</span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Details */}
      <section>
        <h2 className="mb-3 text-lg font-bold">Detailed feedback</h2>
        <div className="space-y-3">
          {r.details.map((d) => <DetailCard key={d.index} d={d} />)}
        </div>
      </section>
    </div>
  );
}
