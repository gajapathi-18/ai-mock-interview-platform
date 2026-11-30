import { useState } from 'react';
import { CheckCircle2, ChevronDown, Lightbulb, MessageCircleQuestion, Target } from 'lucide-react';

function Block({ icon: Icon, title, items, tone }) {
  if (!items?.length) return null;
  return (
    <div className={`rounded-xl p-4 ${tone.box}`}>
      <p className={`mb-2 flex items-center gap-2 text-sm font-semibold ${tone.title}`}>
        <Icon className="h-4 w-4" /> {title}
      </p>
      <ul className="space-y-1.5 text-sm text-slate-700 dark:text-slate-200">
        {items.map((it, i) => (
          <li key={i} className="flex gap-2">
            <span className={`mt-2 h-1.5 w-1.5 shrink-0 rounded-full ${tone.dot}`} />
            <span>{it}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * Feedback for one answer. The ideal answer stays hidden until the learner asks for it,
 * so the interview feels realistic.
 */
export default function FeedbackSections({ data, defaultShowIdeal = false }) {
  const [showIdeal, setShowIdeal] = useState(defaultShowIdeal);
  return (
    <div className="space-y-3">
      <Block
        icon={CheckCircle2}
        title="What you got right"
        items={data.correctPoints}
        tone={{ box: 'bg-emerald-50 dark:bg-emerald-500/10', title: 'text-emerald-700 dark:text-emerald-300', dot: 'bg-emerald-500' }}
      />
      <Block
        icon={Target}
        title="Missing points"
        items={data.missingPoints}
        tone={{ box: 'bg-amber-50 dark:bg-amber-500/10', title: 'text-amber-800 dark:text-amber-300', dot: 'bg-amber-500' }}
      />
      <Block
        icon={Lightbulb}
        title="How to improve"
        items={data.suggestions}
        tone={{ box: 'bg-sky-50 dark:bg-sky-500/10', title: 'text-sky-700 dark:text-sky-300', dot: 'bg-sky-500' }}
      />
      {data.followUpQuestion && (
        <div className="rounded-xl border border-dashed border-brand-300 p-4 dark:border-brand-500/40">
          <p className="mb-1 flex items-center gap-2 text-sm font-semibold text-brand-700 dark:text-brand-300">
            <MessageCircleQuestion className="h-4 w-4" /> A follow-up an interviewer might ask
          </p>
          <p className="text-sm text-slate-700 dark:text-slate-200">{data.followUpQuestion}</p>
        </div>
      )}
      {data.idealAnswer && (
        <div className="rounded-xl border border-slate-200 dark:border-ink-700">
          <button
            type="button"
            onClick={() => setShowIdeal((v) => !v)}
            aria-expanded={showIdeal}
            className="flex w-full items-center justify-between rounded-xl px-4 py-3 text-left text-sm font-semibold text-slate-800 hover:bg-slate-50 dark:text-slate-100 dark:hover:bg-ink-800"
          >
            {showIdeal ? 'Hide ideal answer' : 'Show ideal answer'}
            <ChevronDown className={`h-4 w-4 transition-transform ${showIdeal ? 'rotate-180' : ''}`} />
          </button>
          {showIdeal && <p className="border-t border-slate-200 px-4 py-3 text-sm leading-relaxed text-slate-700 dark:border-ink-700 dark:text-slate-200">{data.idealAnswer}</p>}
        </div>
      )}
    </div>
  );
}
