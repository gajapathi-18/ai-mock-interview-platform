import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { FileText, History as HistoryIcon, Play, Trash2 } from 'lucide-react';
import { api } from '../lib/api';
import { useApi } from '../hooks/useApi';
import { CATEGORIES, categoryMeta, difficultyLabel, fmtDate } from '../lib/constants';
import { EmptyState, ErrorState, PageHeader, ScoreBadge, Skeleton } from '../components/ui';
import { ConfirmDialog } from '../components/Modal';

export default function History() {
  const { data, loading, error, reload } = useApi(() => api.listInterviews(), []);
  const [filter, setFilter] = useState('ALL');
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const items = useMemo(() => (data || []).filter((i) => filter === 'ALL' || i.category === filter), [data, filter]);

  async function confirmDelete() {
    setDeleting(true);
    try {
      await api.deleteInterview(toDelete.id);
      toast.success('Interview deleted');
      setToDelete(null);
      reload();
    } catch (e) {
      toast.error(e.message);
    } finally {
      setDeleting(false);
    }
  }

  if (error) return <ErrorState error={error} onRetry={reload} />;

  return (
    <div>
      <PageHeader
        title="Interview history"
        subtitle="Every interview you have taken. Open a report or delete sessions you no longer need."
        actions={
          <select className="input !w-auto" value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Filter by category">
            <option value="ALL">All categories</option>
            {CATEGORIES.map((c) => <option key={c.key} value={c.key}>{c.label}</option>)}
          </select>
        }
      />

      <div className="card overflow-hidden">
        {loading ? (
          <div className="space-y-3 p-5">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-14" />)}</div>
        ) : items.length === 0 ? (
          <EmptyState
            icon={HistoryIcon}
            title={filter === 'ALL' ? 'No interviews yet' : 'No interviews in this category'}
            message="Take your first interview and it will be saved here with a full report."
            action={<Link to="/setup" className="btn-primary"><Play className="h-4 w-4" /> Start an interview</Link>}
          />
        ) : (
          <ul className="divide-y divide-slate-200 dark:divide-ink-700">
            {items.map((i) => {
              const meta = categoryMeta(i.category);
              const inProgress = i.status === 'IN_PROGRESS';
              return (
                <li key={i.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 p-4">
                  <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${meta.tone}`}><meta.icon className="h-5 w-5" /></span>
                  <div className="min-w-[160px] flex-1">
                    <p className="font-semibold text-slate-900 dark:text-white">{i.categoryLabel}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {difficultyLabel(i.difficulty)} - {fmtDate(i.date)} - {i.answeredCount}/{i.totalQuestions} questions
                    </p>
                  </div>
                  <ScoreBadge score={i.score} />
                  <div className="flex items-center gap-2">
                    {inProgress ? (
                      <Link to={`/interview/${i.id}`} className="btn-primary !px-3 !py-2"><Play className="h-4 w-4" /> Resume</Link>
                    ) : (
                      <Link to={`/report/${i.id}`} className="btn-secondary !px-3 !py-2"><FileText className="h-4 w-4" /> View report</Link>
                    )}
                    <button type="button" className="btn-ghost !p-2 text-rose-600 dark:text-rose-400" onClick={() => setToDelete(i)} aria-label={`Delete ${i.categoryLabel} interview`}>
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(toDelete)}
        danger
        title="Delete this interview?"
        message="The questions, your answers and the report will be permanently removed."
        confirmLabel="Delete"
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </div>
  );
}
