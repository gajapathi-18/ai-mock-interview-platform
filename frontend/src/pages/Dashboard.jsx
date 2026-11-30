import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Award, CheckCircle2, ClipboardList, FileText, Gauge, History, Play, Sparkles, TrendingDown, TrendingUp } from 'lucide-react';
import { api } from '../lib/api';
import { useApi } from '../hooks/useApi';
import { QUICK_STARTS, categoryMeta, difficultyLabel } from '../lib/constants';
import { EmptyState, ErrorState, ProgressBar, Skeleton, StatCard } from '../components/ui';
import { TrendChart } from '../components/Charts';
import SessionRow from '../components/SessionRow';
import LoadingOverlay from '../components/LoadingOverlay';

function TopicList({ title, icon: Icon, topics, empty, iconTone }) {
  return (
    <div className="card p-5">
      <h2 className="mb-4 flex items-center gap-2 text-base font-bold">
        <Icon className={`h-5 w-5 ${iconTone}`} /> {title}
      </h2>
      {topics.length === 0 ? (
        <p className="text-sm text-slate-500 dark:text-slate-400">{empty}</p>
      ) : (
        <ul className="space-y-3">
          {topics.map((t) => (
            <li key={t.topic}>
              <div className="mb-1 flex items-center justify-between text-sm">
                <span className="truncate pr-3 font-medium text-slate-800 dark:text-slate-100">{t.topic}</span>
                <span className="shrink-0 text-xs text-slate-500 dark:text-slate-400">{t.avgScore}/10</span>
              </div>
              <ProgressBar value={t.avgScore} max={10} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function Dashboard() {
  const navigate = useNavigate();
  const { data, loading, error, reload } = useApi(() => api.dashboard(), []);
  const [starting, setStarting] = useState(false);

  async function quickStart(q) {
    setStarting(true);
    try {
      const session = await api.startInterview({
        category: q.category,
        difficulty: q.difficulty,
        numberOfQuestions: q.count,
        mode: 'TEXT',
      });
      navigate(`/interview/${session.id}`);
    } catch (e) {
      toast.error(e.message);
      setStarting(false);
    }
  }

  if (error) return <ErrorState error={error} onRetry={reload} />;

  const hasData = data && data.totalCompleted > 0;

  return (
    <div className="space-y-6">
      <LoadingOverlay open={starting} messages={['Setting up your interview...', 'Your interviewer is thinking of a first question...']} />

      {/* Welcome */}
      <section className="hero-panel relative isolate overflow-hidden rounded-[2rem] border border-violet-300/50 shadow-2xl shadow-violet-950/10 dark:border-violet-400/20 dark:shadow-violet-950/30">
        <div aria-hidden="true" className="hero-glow pointer-events-none absolute -right-24 -top-40 h-[28rem] w-[28rem] rounded-full bg-fuchsia-400/30 blur-3xl dark:bg-violet-500/25" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-48 left-[38%] h-80 w-80 rounded-full bg-cyan-300/30 blur-3xl dark:bg-cyan-500/10" />
        <div className="relative grid gap-10 p-6 sm:p-9 lg:grid-cols-[1.3fr_0.7fr] lg:items-center lg:p-12">
          <div className="max-w-2xl">
            <div className="hero-badge mb-5 inline-flex items-center gap-2 rounded-full border border-white/50 bg-white/60 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.16em] text-violet-800 shadow-sm backdrop-blur dark:border-white/10 dark:bg-white/5 dark:text-violet-200">
              <Sparkles className="h-3.5 w-3.5" /> Your personal AI interview coach
            </div>
            <h1 className="max-w-xl text-4xl font-extrabold leading-[1.05] sm:text-5xl lg:text-[3.7rem]">
              {hasData ? <>Your next great answer <span className="hero-title-accent">starts here.</span></> : <>Show up ready. <span className="hero-title-accent">Own the room.</span></>}
            </h1>
            <p className="mt-5 max-w-lg text-base leading-relaxed text-slate-700 dark:text-slate-300 sm:text-lg">
              Practice with an AI interviewer that listens, adapts, and gives you clear feedback to make every answer stronger.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/setup" className="hero-cta inline-flex items-center gap-2 rounded-xl bg-violet-700 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-violet-900/25 transition hover:-translate-y-0.5 hover:bg-violet-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:ring-offset-2 dark:bg-violet-500 dark:hover:bg-violet-400">
                <Play className="h-4 w-4 fill-current" /> Start practicing
              </Link>
              <Link to="/resume" className="inline-flex items-center gap-2 rounded-xl border border-slate-300/80 bg-white/60 px-4 py-3 text-sm font-bold text-slate-800 shadow-sm backdrop-blur transition hover:bg-white dark:border-white/15 dark:bg-white/5 dark:text-white dark:hover:bg-white/10">
                <FileText className="h-4 w-4 text-violet-600 dark:text-violet-300" /> Use my resume
              </Link>
            </div>
            <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-slate-600 dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Real-time feedback</span>
              <span className="inline-flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-cyan-500" /> Personalized questions</span>
              <span className="inline-flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-amber-500" /> Practice at your pace</span>
            </div>
          </div>

          <div className="relative mx-auto flex w-full max-w-xs items-center justify-center py-2 lg:max-w-none">
            <div aria-hidden="true" className="hero-orbit hero-orbit-slow absolute aspect-square w-[15rem] rounded-full border border-violet-400/30 dark:border-violet-300/20" />
            <div aria-hidden="true" className="hero-orbit absolute aspect-square w-[12rem] rounded-full border border-dashed border-cyan-500/30 dark:border-cyan-300/20" />
            <div className="hero-score relative flex aspect-square w-44 flex-col items-center justify-center rounded-full border border-white/70 bg-white/60 shadow-[0_20px_70px_rgba(91,33,182,0.18)] backdrop-blur-xl dark:border-white/10 dark:bg-slate-950/40 dark:shadow-[0_20px_70px_rgba(124,58,237,0.2)]">
              <span className="mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-fuchsia-500 text-white shadow-lg shadow-violet-900/20">
                <Gauge className="h-5 w-5" />
              </span>
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">YOUR AVERAGE</span>
              <span className="mt-0.5 font-display text-5xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                {loading ? '—' : hasData ? data.averageScore : '—'}
              </span>
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">{hasData ? 'out of 100' : 'Your journey starts now'}</span>
            </div>
            <div className="hero-float absolute right-0 top-2 rounded-2xl border border-white/70 bg-white/75 px-3 py-2 shadow-lg backdrop-blur dark:border-white/10 dark:bg-slate-900/75 sm:right-2">
              <p className="flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300"><Sparkles className="h-3.5 w-3.5" /> AI-powered</p>
              <p className="mt-0.5 text-[10px] text-slate-500 dark:text-slate-400">Built around you</p>
            </div>
            <div className="hero-float hero-float-delayed absolute bottom-2 left-0 rounded-2xl border border-white/70 bg-white/75 px-3 py-2 shadow-lg backdrop-blur dark:border-white/10 dark:bg-slate-900/75 sm:left-2">
              <p className="text-xs font-bold text-slate-800 dark:text-slate-100">{loading ? '—' : data?.totalCompleted ?? 0} sessions</p>
              <p className="mt-0.5 text-[10px] text-slate-500 dark:text-slate-400">One step at a time</p>
            </div>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-32 rounded-2xl" />)
        ) : (
          <>
            <StatCard icon={CheckCircle2} label="Interviews completed" value={data.totalCompleted} />
            <StatCard icon={Gauge} label="Average score" value={hasData ? `${data.averageScore}` : '--'} hint="out of 100" />
            <StatCard icon={Award} label="Best score" value={hasData ? data.bestScore : '--'} hint="out of 100" />
            <StatCard icon={ClipboardList} label="Questions answered" value={data.totalQuestionsAnswered} />
          </>
        )}
      </section>

      {/* Chart + recent */}
      <section className="grid gap-6 lg:grid-cols-5">
        <div className="card p-5 lg:col-span-3">
          <h2 className="text-base font-bold">Performance over time</h2>
          <p className="mb-3 text-xs text-slate-500 dark:text-slate-400">Overall score of your last completed interviews</p>
          {loading ? (
            <Skeleton className="h-60 w-full" />
          ) : data.performanceTrend.length === 0 ? (
            <EmptyState title="No scores yet" message="Finish your first interview and your progress chart will appear here." />
          ) : (
            <TrendChart data={data.performanceTrend} />
          )}
        </div>
        <div className="card p-3 lg:col-span-2">
          <h2 className="px-2 pb-2 pt-2 text-base font-bold">Recent sessions</h2>
          {loading ? (
            <div className="space-y-3 p-2">
              <Skeleton className="h-12" />
              <Skeleton className="h-12" />
              <Skeleton className="h-12" />
            </div>
          ) : data.recentSessions.length === 0 ? (
            <EmptyState icon={History} title="Nothing here yet" message="Your latest interviews will be listed here." />
          ) : (
            data.recentSessions.map((s) => <SessionRow key={s.id} item={s} />)
          )}
        </div>
      </section>

      {/* Topics */}
      <section className="grid gap-6 md:grid-cols-2">
        {loading ? (
          <>
            <Skeleton className="h-52 rounded-2xl" />
            <Skeleton className="h-52 rounded-2xl" />
          </>
        ) : (
          <>
            <TopicList
              title="Weakest topics"
              icon={TrendingDown}
              iconTone="text-rose-500"
              topics={data.weakestTopics}
              empty={hasData ? 'No weak topics right now. Nice work.' : 'Complete an interview to see which topics need work.'}
            />
            <TopicList
              title="Strongest topics"
              icon={TrendingUp}
              iconTone="text-emerald-500"
              topics={data.strongestTopics}
              empty={hasData ? 'No topic has reached a 7/10 average yet.' : 'Your best topics will show up here.'}
            />
          </>
        )}
      </section>

      {/* Quick start */}
      <section>
        <h2 className="mb-3 flex items-center gap-2 text-base font-bold">
          <Sparkles className="h-5 w-5 text-accent-500" /> Quick start
        </h2>
        {/* Resume interview highlight */}
        <Link
          to="/resume"
          className="card card-interactive mb-3 flex items-center gap-4 p-4 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
        >
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
            <FileText className="h-6 w-6" />
          </span>
          <span className="flex-1 min-w-0">
            <span className="block font-semibold text-slate-900 dark:text-white">Resume-based interview ✨</span>
            <span className="block text-xs text-slate-500 dark:text-slate-400">
              Upload your PDF — Gemini asks about your own projects and skills
            </span>
          </span>
          <span className="shrink-0 rounded-lg bg-indigo-100 px-3 py-1 text-xs font-semibold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
            New
          </span>
        </Link>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {QUICK_STARTS.map((q) => {
            const meta = categoryMeta(q.category);
            const Icon = meta.icon;
            return (
              <button
                key={q.title}
                type="button"
                onClick={() => quickStart(q)}
                disabled={starting}
                className="card card-interactive flex items-center gap-4 p-4 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 disabled:opacity-60"
              >
                <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${meta.tone}`}>
                  <Icon className="h-6 w-6" />
                </span>
                <span>
                  <span className="block font-semibold text-slate-900 dark:text-white">{q.title}</span>
                  <span className="block text-xs text-slate-500 dark:text-slate-400">
                    {difficultyLabel(q.difficulty)} - {q.count} questions
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
