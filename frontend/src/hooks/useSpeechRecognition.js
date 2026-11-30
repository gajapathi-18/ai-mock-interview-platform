import { useCallback, useEffect, useRef, useState } from 'react';

const Recognition = typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : null;

/**
 * Browser speech-to-text (Chrome, Edge, Safari). start(baseText, onText) keeps the text already typed
 * and appends what the user says, calling onText with the combined string as they speak.
 */
export function useSpeechRecognition(lang = 'en-US') {
  const supported = Boolean(Recognition);
  const recRef = useRef(null);
  const [listening, setListening] = useState(false);
  const [error, setError] = useState(null);

  const stop = useCallback(() => {
    recRef.current?.stop();
  }, []);

  const start = useCallback(
    (baseText, onText) => {
      if (!Recognition) return;
      recRef.current?.abort();
      const rec = new Recognition();
      rec.lang = lang;
      rec.continuous = true;
      rec.interimResults = true;
      const base = baseText ? `${baseText.trim()} ` : '';

      rec.onresult = (event) => {
        let finalText = '';
        let interim = '';
        for (let i = 0; i < event.results.length; i += 1) {
          const piece = event.results[i][0].transcript;
          if (event.results[i].isFinal) finalText += piece;
          else interim += piece;
        }
        onText(`${base}${finalText}${interim}`.trimStart());
      };
      rec.onerror = (e) => {
        setError(e.error);
        setListening(false);
      };
      rec.onend = () => setListening(false);

      setError(null);
      try {
        rec.start();
        recRef.current = rec;
        setListening(true);
      } catch {
        setListening(false);
      }
    },
    [lang],
  );

  useEffect(() => () => recRef.current?.abort(), []);

  return { supported, listening, error, start, stop };
}
