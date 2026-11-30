import { useCallback, useEffect, useRef, useState } from 'react';

/** Browser text-to-speech for reading interview questions aloud. */
export function useSpeechSynthesis(rate = 1) {
  const supported = typeof window !== 'undefined' && 'speechSynthesis' in window;
  const [speaking, setSpeaking] = useState(false);
  const rateRef = useRef(rate);
  rateRef.current = rate;

  const stop = useCallback(() => {
    if (!supported) return;
    window.speechSynthesis.cancel();
    setSpeaking(false);
  }, [supported]);

  const speak = useCallback(
    (text) => {
      if (!supported || !text) return;
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.rate = rateRef.current;
      const voices = window.speechSynthesis.getVoices();
      const voice = voices.find((v) => v.lang?.startsWith('en') && /natural|google|samantha|zira|aria/i.test(v.name)) ||
        voices.find((v) => v.lang?.startsWith('en'));
      if (voice) utter.voice = voice;
      utter.onstart = () => setSpeaking(true);
      utter.onend = () => setSpeaking(false);
      utter.onerror = () => setSpeaking(false);
      window.speechSynthesis.speak(utter);
    },
    [supported],
  );

  useEffect(() => () => {
    if (supported) window.speechSynthesis.cancel();
  }, [supported]);

  return { supported, speaking, speak, stop };
}
