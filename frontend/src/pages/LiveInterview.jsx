import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowRight, Clock, Flag, Mic, MicOff, Send, Square, Volume2, X } from 'lucide-react';
import { api } from '../lib/api';
import { categoryMeta, difficultyLabel, fmtClock, scoreTone } from '../lib/constants';
import { useApp } from '../context/AppContext';
import { useSpeechRecognition } from '../hooks/useSpeechRecognition';
import { useSpeechSynthesis } from '../hooks/useSpeechSynthesis';
import { ErrorState, ProgressBar, ScoreRing, Skeleton, Spinner } from '../components/ui';
import { ConfirmDialog, Modal } from '../components/Modal';
import FeedbackSections from '../components/FeedbackSections';
import LoadingOverlay from '../components/LoadingOverlay';
import InterviewCoach from '../components/InterviewCoach';

export default function LiveInterview() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { prefs } = useApp();

  const [session, setSession] = useState(null);
  const [question, setQuestion] = useState(null);
  const [evaluation, setEvaluation] = useState(null);
  const [answer, setAnswer] = useState('');
  const [phase, setPhase] = useState('loading'); // loading | ready | submitting | next | finishing | error
  const [loadError, setLoadError] = useState(null);
  const [exitOpen, setExitOpen] = useState(false);
  const [discarding, setDiscarding] = useState(false);
  const [remaining, setRemaining] = useState(null);

  const deadline = useRef(null);
  const timeUpHandled = useRef(false);
  const onTimeUp = useRef(() => {});

  const { supported: ttsSupported, speaking, speak, stop: stopSpeaking } = useSpeechSynthesis(prefs.speechRate);
  const mic = useSpeechRecognition(prefs.recognitionLang);

  // ---------- load session ----------
  useEffect(() => {
    let alive = true;
    api
      .getInterview(id)
      .then((s) => {
        if (!alive) return;
        if (s.status === 'COMPLETED') {
          navigate(`/report/${id}`, { replace: true });
          return;
        }
        setSession(s);
        setQuestion(s.currentQuestion);
        setEvaluation(s.currentQuestion?.evaluation ?? null);
        deadline.current = Date.now() + (s.timeLimitSeconds - s.elapsedSeconds) * 1000;
        setRemaining(Math.max(0, s.timeLimitSeconds - s.elapsedSeconds));
        setPhase('ready');
      })
      .catch((e) => {
        if (!alive) return;
        setLoadError(e);
        setPhase('error');
      });
    return () => {
      alive = false;
      window.speechSynthesis?.cancel();
    };
  }, [id, navigate]);

  // ---------- countdown ----------
  useEffect(() => {
    if (!session) return undefined;
    const tick = () => {
      const left = Math.max(0, Math.round((deadline.current - Date.now()) / 1000));
      setRemaining(left);
      if (left === 0 && !timeUpHandled.current) {
        timeUpHandled.current = true;
        onTimeUp.current();
      }
    };
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [session?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---------- read question aloud ----------
  const autoRead = ttsSupported && (session?.mode === 'VOICE' || prefs.autoSpeak);
  useEffect(() => {
    if (autoRead && question && !question.answered && !evaluation) speak(question.text);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [question?.id, autoRead]);

  // ---------- actions ----------
  const finish = useCallback(async () => {
    mic.stop();
    stopSpeaking();
    setPhase('finishing');
    try {
      await api.completeInterview(id);
      navigate(`/report/${id}`);
    } catch (e) {
      toast.error(e.message);
      setPhase('ready');
    }
  }, [id, navigate]); // eslint-disable-line react-hooks/exhaustive-deps

  async function discard() {
    setDiscarding(true);
    try {
      await api.deleteInterview(id);
      toast.success('Interview discarded');
      navigate('/');
    } catch (e) {
      toast.error(e.message);
      setDiscarding(false);
    }
  }

  onTimeUp.current = () => {
    toast('Time is up!', { icon: '⏰' });
    if (session && session.answeredCount > 0) finish();
    else setExitOpen(true);
  };

  async function submit() {
    const text = answer.trim();
    if (text.length < 2) {
      toast.error('Write or dictate an answer first.');
      return;
    }
    mic.stop();
    stopSpeaking();
    setPhase('submitting');
    try {
      const ev = await api.submitAnswer(id, { questionId: question.id, answer: text });
      setEvaluation(ev);
      setQuestion((q) => ({ ...q, answered: true, answerText: text }));
      setSession((s) => ({ ...s, answeredCount: s.answeredCount + 1 }));
      setPhase('ready');
    } catch (e) {
      toast.error(e.message);
      setPhase('ready');
    }
  }

  async function nextQuestion() {
    setPhase('next');
    try {
      const q = await api.nextQuestion(id);
      setQuestion(q);
      setEvaluation(null);
      setAnswer('');
      setPhase('ready');
    } catch (e) {
      toast.error(e.message);
      setPhase('ready');
    }
  }

  function toggleMic() {
    if (mic.listening) {
      mic.stop();
    } else {
      stopSpeaking();
      mic.start(answer, setAnswer);
    }
  }

  useEffect(() => {
    if (mic.error === 'not-allowed' || mic.error === 'service-not-allowed') {
      toast.error('Microphone permission was blocked. Allow it in the browser address bar to dictate answers.');
    } else if (mic.error && mic.error !== 'no-speech' && mic.error !== 'aborted') {
      toast.error(`Speech recognition problem: ${mic.error}`);
    }
  }, [mic.error]);

  // ---------- render ----------
  if (phase === 'error') return <ErrorState error={loadError} onRetry={() => window.location.reload()} />;
  if (phase === 'loading' || !session || !question) {
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <Skeleton className="h-16 w-full rounded-2xl" />
        <Skeleton className="h-40 w-full rounded-2xl" />
        <Skeleton className="h-48 w-full rounded-2xl" />
      </div>
    );
  }

  const meta = categoryMeta(session.category);
  const isLast = question.index >= session.totalQuestions;
  const busy = phase === 'submitting' || phase === 'next' || phase === 'finishing';
  const lowTime = remaining !== null && remaining <= 60;
  const answered = Boolean(evaluation);
  const tone = evaluation ? scoreTone(evaluation.score * 10) : null;

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <LoadingOverlay open={phase === 'finishing'} messages={['Scoring your interview...', 'Writing your report and improvement plan...']} />

      {/* Header */}
      <div className="card p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${meta.tone}`}>
              <meta.icon className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">{session.categoryLabel}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">{difficultyLabel(session.difficulty)}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span
              className={`chip !px-3 !py-1.5 text-sm tabular-nums ${
                lowTime ? 'bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300' : 'bg-slate-100 text-slate-700 dark:bg-ink-700 dark:text-slate-200'
              }`}
              role="timer"
              aria-label="Time remaining"
            >
              <Clock className="h-4 w-4" /> {fmtClock(remaining)}
            </span>
            <button type="button" className="btn-secondary !px-3 !py-1.5" onClick={() => setExitOpen(true)}>
              <X className="h-4 w-4" /> Exit
            </button>
          </div>
        </div>
        <div className="mt-4">
          <div className="mb-1.5 flex justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Question {question.index} of {session.totalQuestions}</span>
            <span>{session.answeredCount} answered</span>
          </div>
          <ProgressBar value={session.answeredCount} max={session.totalQuestions} tone="bg-brand-600" />
        </div>
      </div>

      {/* Question */}
      <div className="flex gap-3">
        <span className="mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-700 text-xs font-bold text-white">AI</span>
        <div className="card flex-1 rounded-tl-sm p-5">
          <div className="mb-2 flex items-center justify-between gap-3">
            <span className="chip bg-slate-100 text-slate-600 dark:bg-ink-700 dark:text-slate-300">{question.topic}</span>
            {ttsSupported && (
              <button
                type="button"
                className="btn-ghost !px-2.5 !py-1.5 text-xs"
                onClick={() => (speaking ? stopSpeaking() : speak(question.text))}
                aria-label={speaking ? 'Stop reading' : 'Read question aloud'}
              >
                {speaking ? <Square className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                {speaking ? 'Stop' : 'Listen'}
              </button>
            )}
          </div>
          <p className="text-lg font-medium leading-relaxed text-slate-900 dark:text-white">{question.text}</p>
        </div>
      </div>

      {/* Answer */}
      {!answered ? (
        <div className="card p-4 sm:p-5">
          <label htmlFor="answer" className="mb-2 block text-sm font-semibold text-slate-800 dark:text-slate-100">
            Your answer
          </label>
          <textarea
            id="answer"
            className="input min-h-[170px] resize-y leading-relaxed"
            placeholder={session.mode === 'VOICE' ? 'Press the microphone and speak. You can edit the text before submitting.' : 'Explain in your own words, as you would to an interviewer...'}
            value={answer}
            maxLength={6000}
            disabled={busy}
            onChange={(e) => {
              if (mic.listening) mic.stop();
              setAnswer(e.target.value);
            }}
            onKeyDown={(e) => {
              if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') submit();
            }}
          />
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              {mic.supported ? (
                <button
                  type="button"
                  onClick={toggleMic}
                  disabled={busy}
                  aria-pressed={mic.listening}
                  className={`relative btn ${mic.listening ? 'bg-rose-600 text-white hover:bg-rose-700' : 'btn-secondary'}`}
                >
                  {mic.listening && <span className="absolute inset-0 animate-pulse-ring rounded-xl bg-rose-500/40" aria-hidden="true" />}
                  {mic.listening ? <MicOff className="relative h-4 w-4" /> : <Mic className="relative h-4 w-4" />}
                  <span className="relative">{mic.listening ? 'Stop dictation' : 'Dictate'}</span>
                </button>
              ) : (
                <span className="text-xs text-slate-500 dark:text-slate-400">Speech input needs Chrome or Edge.</span>
              )}
              <span className="text-xs text-slate-500 dark:text-slate-400">{answer.length}/6000</span>
            </div>
            <button type="button" className="btn-primary" onClick={submit} disabled={busy || answer.trim().length < 2}>
              {phase === 'submitting' ? <Spinner className="h-4 w-4" /> : <Send className="h-4 w-4" />}
              {phase === 'submitting' ? 'Evaluating...' : 'Submit answer'}
            </button>
          </div>
          {phase === 'submitting' && (
            <p className="mt-3 text-xs text-slate-500 dark:text-slate-400" role="status">
              Your interviewer is reading your answer. This usually takes a few seconds.
            </p>
          )}
        </div>
      ) : (
        <>
          <div className="flex justify-end gap-3">
            <div className="max-w-[88%] rounded-2xl rounded-tr-sm bg-brand-700 px-5 py-4 text-sm leading-relaxed text-white dark:bg-brand-600">
              <p className="whitespace-pre-wrap">{question.answerText || answer}</p>
            </div>
          </div>

          {/* Feedback */}
          <div className="card animate-fade-up p-5">
            <div className="flex items-center gap-4">
              <ScoreRing value={evaluation.score} max={10} size={84} stroke={8} label={evaluation.score} sublabel="/ 10" />
              <div>
                <h2 className={`text-lg font-bold ${tone.text}`}>Feedback</h2>
                {evaluation.verdict && <p className="mt-0.5 text-sm text-slate-700 dark:text-slate-200">{evaluation.verdict}</p>}
              </div>
            </div>
            <div className="mt-4 grid grid-cols-3 gap-2 text-center text-xs">
              {[
                ['Technical', evaluation.technicalScore],
                ['Clarity', evaluation.clarityScore],
                ['Concepts', evaluation.conceptScore],
              ].map(([label, val]) => (
                <div key={label} className="rounded-xl bg-slate-100 py-2 dark:bg-ink-800">
                  <p className="font-display text-lg font-bold text-slate-900 dark:text-white">{val}/10</p>
                  <p className="text-slate-500 dark:text-slate-400">{label}</p>
                </div>
              ))}
            </div>
            <div className="mt-4">
              <FeedbackSections data={evaluation} />
            </div>
          </div>

          <div className="flex justify-end">
            {isLast ? (
              <button type="button" className="btn-primary" onClick={finish} disabled={busy}>
                <Flag className="h-4 w-4" /> Finish and see report
              </button>
            ) : (
              <button type="button" className="btn-primary" onClick={nextQuestion} disabled={busy}>
                {phase === 'next' ? <Spinner className="h-4 w-4" /> : <ArrowRight className="h-4 w-4" />}
                {phase === 'next' ? 'Preparing question...' : 'Next question'}
              </button>
            )}
          </div>
        </>
      )}

      {/* Exit dialog */}
      <Modal
        open={exitOpen && session.answeredCount > 0}
        onClose={() => setExitOpen(false)}
        title="Leave this interview?"
        footer={
          <>
            <button type="button" className="btn-secondary" onClick={() => setExitOpen(false)}>Keep going</button>
            <button type="button" className="btn-danger" onClick={discard} disabled={discarding}>Discard interview</button>
            <button type="button" className="btn-primary" onClick={() => { setExitOpen(false); finish(); }}>Finish and get report</button>
          </>
        }
      >
        You have answered {session.answeredCount} of {session.totalQuestions} questions. You can finish now and get a report for the answers you gave, or discard everything.
      </Modal>
      <ConfirmDialog
        open={exitOpen && session.answeredCount === 0}
        danger
        title="Exit without answering?"
        message="You have not answered any questions yet, so this interview will be discarded."
        confirmLabel="Discard and exit"
        cancelLabel="Keep going"
        loading={discarding}
        onConfirm={discard}
        onCancel={() => setExitOpen(false)}
      />
      {phase !== 'finishing' && <InterviewCoach interviewId={id} />}
    </div>
  );
}
