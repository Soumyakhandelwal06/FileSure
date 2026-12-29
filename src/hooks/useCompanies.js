import { useCallback, useEffect, useState } from 'react';
import { DEFAULT_CSV_URL, loadCompanies } from '../data/loadCompanies.js';

/**
 * Reusable hook to fetch, parse, and cache the CSV company dataset on startup.
 * Exposes loading state, structured error details, warnings, and a retry action.
 */
export function useCompanies(url = DEFAULT_CSV_URL) {
  const [state, setState] = useState({
    dataset: null,
    loading: true,
    error: null,
    warnings: [],
  });
  const [attempt, setAttempt] = useState(0);

  const retry = useCallback(() => {
    setAttempt((prev) => prev + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    setState({
      dataset: null,
      loading: true,
      error: null,
      warnings: [],
    });

    loadCompanies({ url, signal: controller.signal })
      .then((dataset) => {
        if (controller.signal.aborted) return;
        setState({
          dataset,
          loading: false,
          error: null,
          warnings: dataset.warnings,
        });
      })
      .catch((err) => {
        if (controller.signal.aborted || err?.name === 'AbortError') return;
        setState({
          dataset: null,
          loading: false,
          error:
            err instanceof Error
              ? err.message
              : 'An unexpected error occurred while loading the company dataset.',
          warnings: [],
        });
      });

    return () => {
      controller.abort();
    };
  }, [url, attempt]);

  return {
    ...state,
    retry,
  };
}
