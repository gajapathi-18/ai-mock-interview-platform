import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { categoryMeta, difficultyLabel, fmtDate } from '../lib/constants';
import { ScoreBadge } from './ui';

/** Compact row used for recent sessions on the dashboard. */
export default function SessionRow({ item }) {
  const meta = categoryMeta(item.category);
  const Icon = meta.icon;
  const inProgress = item.status === 'IN_PROGRESS';
  return (
    <Link
      to={inProgress ? `/interview/${item.id}` : `/report/${item.id}`}
      className="flex items-center gap-3 rounded-xl px-3 py-3 transition hover:bg-slate-100 dark:hover:bg-ink-800"
    >
      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${meta.tone}`}>
        <Icon className="h-5 w-5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">{item.categoryLabel}</p>
        <p className="truncate text-xs text-slate-500 dark:text-slate-400">
          {difficultyLabel(item.difficulty)} - {item.answeredCount}/{item.totalQuestions} answered - {fmtDate(item.date)}
        </p>
      </div>
      <ScoreBadge score={item.score} />
      <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
    </Link>
  );
}
