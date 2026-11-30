import { useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowDownRight, ArrowUpRight, BarChart3, Play, Sparkles, Target } from 'lucide-react';
import { api } from '../lib/api';
import { useApi } from '../hooks/useApi';
import { difficultyLabel } from '../lib/constants';
import { EmptyState, ErrorState, PageHeader, ProgressBar, Skeleton, Spinner, StatCard } from '../components/ui';
import { CategoryBarChart, TrendChart } from '../components/Charts';

function List({ items }) {
  if (!items?.length) return null;
  return (
    <ul className="space-y-2 text-sm">
      {items.map((t, i) => (
        <li key={i} className="flex gap-2"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500" />{t}</li>
      ))}
    </ul>
  );
}

export default function Analytics() {
  const { data, loading, error, reload } = useApi(() => api.analytics(), []);
  const [insights, setInsights] = useState(null);
  const [generating, setGenerating] = useState(false);

  async function generate() {
    setGenerating(true);
    try {
      setInsights(await api.aiInsights());
    } catch (e) {
      toast.error(e.message);
    } finally {
      setGenerating(false);
    }
  }

  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (loading || !data) {
    return (
      <div className="space-y-5"><Skeleton className="h-10 w-64" /><Skeleton className="h-72 rounded-2xl" /><Skeleton className="h-72 rounded-2xl" /></div>
    );
  }
  if (data.totalCompleted === 0) {
    return (
      <div>
        <PageHeader title="Performance analytics" />
        <div className="card">
          <EmptyState icon={BarChart3} title="No data to analyse yet" message="Complete an interview and your trends, weak topics and study suggestions will appear here."
            action={<Link to="/setup" className="btn-primary"><Play className="h-4 w-4" /> Start an interview</Link>} />
        </div>
      </div>
    );
  }

  const rec = data.recommendedNext;
  const delta = data.improvementDelta;

  return (
    <div className="space-y-6">
      <PageHeader title="Performance analytics" subtitle="How you are doing across all completed interviews." />

      <section className="grid grid-cols-2 gap-4 lg:grid-cols-3">
        <StatCard icon={BarChart3} label="Interviews analysed" value={data.totalCompleted} />
        <StatCard icon={Target} label="Average score" value={data.averageScore} hint="out of 100" />
        <div className="card col-span-2 p-5 lg:col-span-1">
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Improvement over time</p>
          {delta === null ? (
            <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">Finish at least 2 interviews to see your trend.</p>
          ) : (
            <p className={`mt-3 flex items-center gap-1 font-display text-3xl font-bold ${delta >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
              {delta >= 0 ? <ArrowUpRight className="h-7 w-7" /> : <ArrowDownRight className="h-7 w-7" />}
              {delta > 0 ? '+' : ''}{delta}
              <span className="ml-1 text-xs font-normal text-slate-500 dark:text-slate-400">points, recent vs earlier</span>
            </p>
          )}
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <div className="card p-5">
          <h2 className="text-base font-bold">Score trend</h2>
          <TrendChart data={data.trend} />
        </div>
        <div className="card p-5">
          <h2 className="text-base font-bold">Average score by category</h2>
          <CategoryBarChart data={data.categoryAverages} height={Math.max(220, data.categoryAverages.length * 44)} />
        </div>
      </section>

      <section className="grid gap-6 md:grid-cols-2">
        <div className="card p-5">
          <h2 className="mb-4 text-base font-bold">Topics that keep scoring low</h2>
          {data.frequentWeakTopics.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">No recurring weak topics. Keep it up.</p>
          ) : (
            <ul className="space-y-3">
              {data.frequentWeakTopics.map((t) => (
                <li key={t.topic}>
                  <div className="mb-1 flex justify-between text-sm"><span className="font-medium">{t.topic}</span><span className="text-xs text-slate-500">{t.avgScore}/10 - asked {t.count}x</span></div>
                  <ProgressBar value={t.avgScore} max={10} />
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="card p-5">
          <h2 className="mb-4 text-base font-bold">Recommended next interview</h2>
          <p className="font-display text-xl font-bold text-brand-800 dark:text-brand-200">{rec.label}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">{difficultyLabel(rec.difficulty)}</p>
          <p className="mt-3 text-sm text-slate-700 dark:text-slate-300">{rec.reason}</p>
          <Link to={`/setup?category=${rec.category}&difficulty=${rec.difficulty}&count=5`} className="btn-primary mt-5">
            <Play className="h-4 w-4" /> Set it up
          </Link>
        </div>
      </section>

      {/* AI insights */}
      <section className="card p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold"><Sparkles className="h-5 w-5 text-accent-500" /> AI performance analysis</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">Gemini reviews your history and writes personal study suggestions.</p>
          </div>
          <button type="button" className="btn-primary" onClick={generate} disabled={generating}>
            {generating ? <Spinner className="h-4 w-4" /> : <Sparkles className="h-4 w-4" />}
            {generating ? 'Analysing...' : insights ? 'Refresh analysis' : 'Generate analysis'}
          </button>
        </div>
        {generating && !insights && <div className="mt-5 space-y-3"><Skeleton className="h-5 w-3/4" /><Skeleton className="h-5 w-full" /><Skeleton className="h-5 w-2/3" /></div>}
        {insights && (
          <div className="mt-5 space-y-5">
            <p className="text-sm leading-relaxed">{insights.summary}</p>
            <div className="grid gap-5 md:grid-cols-2">
              {insights.frequentWeakTopics?.length > 0 && (<div><h3 className="mb-2 text-sm font-bold">Frequently weak</h3><List items={insights.frequentWeakTopics} /></div>)}
              {insights.improvementNotes?.length > 0 && (<div><h3 className="mb-2 text-sm font-bold">Progress notes</h3><List items={insights.improvementNotes} /></div>)}
              {insights.studySuggestions?.length > 0 && (<div><h3 className="mb-2 text-sm font-bold">Study suggestions</h3><List items={insights.studySuggestions} /></div>)}
              {insights.recommendedNextInterview && (<div><h3 className="mb-2 text-sm font-bold">Try next</h3><p className="text-sm">{insights.recommendedNextInterview}</p></div>)}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
