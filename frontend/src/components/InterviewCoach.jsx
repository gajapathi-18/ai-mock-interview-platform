import { useEffect, useRef, useState } from 'react';
import { LoaderCircle, MessageCircle, Send, Sparkles, X } from 'lucide-react';
import { api } from '../lib/api';

export default function InterviewCoach({ interviewId }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const [messages, setMessages] = useState([]);
  const [sending, setSending] = useState(false);
  const endRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, sending, open]);

  async function sendMessage(value = draft) {
    const text = value.trim();
    if (!text || sending) return;
    setDraft('');
    setMessages((items) => [...items, { role: 'user', text }]);
    setSending(true);
    try {
      const result = await api.askCoach(interviewId, text);
      setMessages((items) => [...items, { role: 'coach', text: result.answer }]);
    } catch (error) {
      setMessages((items) => [...items, { role: 'error', text: error.message }]);
    } finally {
      setSending(false);
    }
  }

  return (
    <>
      <button
        type="button"
        className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-violet-700 to-fuchsia-600 px-4 py-3 text-sm font-bold text-white shadow-xl shadow-violet-950/30 transition hover:-translate-y-0.5 hover:shadow-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:ring-offset-2 dark:from-violet-600 dark:to-fuchsia-500"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-label={open ? 'Close interview coach' : 'Open interview coach'}
      >
        {open ? <X className="h-4 w-4" /> : <MessageCircle className="h-4 w-4" />}
        <span>{open ? 'Close coach' : 'Ask coach'}</span>
      </button>

      {open && (
        <section className="fixed inset-x-3 bottom-[5.25rem] z-40 flex max-h-[min(34rem,calc(100dvh-8rem))] flex-col overflow-hidden rounded-2xl border border-violet-200 bg-white shadow-2xl shadow-slate-950/20 sm:inset-x-auto sm:right-5 sm:w-[min(25rem,calc(100vw-2.5rem))] dark:border-violet-400/20 dark:bg-ink-850" aria-label="Interview coach chat">
          <header className="flex items-center justify-between border-b border-slate-200 bg-gradient-to-r from-violet-50 to-fuchsia-50 px-4 py-3 dark:border-ink-700 dark:from-violet-950/40 dark:to-fuchsia-950/20">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-fuchsia-500 text-white"><Sparkles className="h-4 w-4" /></span>
              <div>
                <h2 className="text-sm font-bold">Interview coach</h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">Ask anything. Your interview stays open.</p>
              </div>
            </div>
            <span className="chip bg-amber-100 text-amber-800 dark:bg-amber-500/10 dark:text-amber-300">Timer keeps running</span>
          </header>

          <div className="min-h-36 flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
            {messages.length === 0 && (
              <div className="space-y-3">
                <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">Need a quick concept refresher? I can explain a topic or give you an example while your interview stays right where it is.</p>
                <div className="flex flex-wrap gap-2">
                  {['Explain the current topic', 'Give me a simple example'].map((suggestion) => (
                    <button key={suggestion} type="button" className="rounded-full border border-violet-200 px-3 py-1.5 text-xs font-semibold text-violet-700 transition hover:bg-violet-50 dark:border-violet-400/20 dark:text-violet-300 dark:hover:bg-violet-500/10" onClick={() => sendMessage(suggestion)} disabled={sending}>
                      {suggestion}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {messages.map((message, index) => (
              <div key={`${index}-${message.role}`} className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <p className={`max-w-[90%] whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${message.role === 'user' ? 'rounded-br-sm bg-violet-700 text-white dark:bg-violet-600' : message.role === 'error' ? 'border border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-300' : 'rounded-bl-sm bg-slate-100 text-slate-800 dark:bg-ink-800 dark:text-slate-200'}`}>
                  {message.text}
                </p>
              </div>
            ))}
            {sending && <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400"><LoaderCircle className="h-4 w-4 animate-spin" /> Coach is thinking…</div>}
            <div ref={endRef} />
          </div>

          <form className="flex items-end gap-2 border-t border-slate-200 p-3 dark:border-ink-700" onSubmit={(event) => { event.preventDefault(); sendMessage(); }}>
            <textarea
              className="input max-h-24 min-h-11 resize-none py-2.5"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); sendMessage(); } }}
              placeholder="Ask a quick question…"
              aria-label="Message the interview coach"
              maxLength={1000}
              rows={1}
            />
            <button type="submit" className="btn-primary !h-11 !w-11 !shrink-0 !p-0" disabled={sending || !draft.trim()} aria-label="Send message">
              {sending ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            </button>
          </form>
        </section>
      )}
    </>
  );
}
