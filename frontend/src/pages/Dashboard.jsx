import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Award, CheckCircle2, ClipboardList, Gauge, History, Play, Sparkles, TrendingDown, TrendingUp } from 'lucide-react';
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
      <section className="card overflow-hidden">
        <div className="flex flex-col gap-6 p-6 sm:p-8 md:flex-row md:items-center md:justify-between">
          <div className="max-w-xl">
            <h1 className="text-3xl font-extrabold sm:text-4xl">
              {hasData ? 'Welcome back. Ready for another round?' : 'Practice the interview before it counts.'}
            </h1>
            <p className="mt-3 text-slate-600 dark:text-slate-400">
              Pick a topic and an AI interviewer asks you one question at a time, scores each answer and shows exactly what to fix.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link to="/setup" className="btn-primary">
                <Play className="h-4 w-4" /> Start new interview
              </Link>
              <Link to="/history" className="btn-secondary">
                <History className="h-4 w-4" /> View history
              </Link>
            </div>
          </div>
          <div className="hidden shrink-0 rounded-2xl bg-brand-50 p-6 dark:bg-brand-500/10 md:block">
            <p className="text-xs font-medium text-brand-800 dark:text-brand-200">Your average score</p>
            <p className="mt-1 font-display text-5xl font-extrabold text-brand-800 dark:text-brand-100">
              {loading ? '-' : hasData ? data.averageScore : '--'}
            </p>
            <p className="text-xs text-brand-800/70 dark:text-brand-200/70">out of 100</p>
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
