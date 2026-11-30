import { useCallback, useEffect, useRef, useState } from 'react';

/** Runs an async loader on mount (and whenever deps change). Returns { data, loading, error, reload }. */
export function useApi(loader, deps = []) {
  const [state, setState] = useState({ data: null, loading: true, error: null });
  const latest = useRef(0);

  const reload = useCallback(async () => {
    const ticket = ++latest.current;
    setState((s) => ({ ...s, loading: true, error: null }));
    try {
      const data = await loader();
      if (ticket === latest.current) setState({ data, loading: false, error: null });
    } catch (error) {
      if (ticket === latest.current) setState({ data: null, loading: false, error });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => {
    reload();
    return () => {
      latest.current += 1;
    };
  }, [reload]);

  return { ...state, reload };
}
