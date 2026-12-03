import { useEffect, useState } from "react";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:5000";

export function useFires({ bounds, days, source }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!bounds) return;

    const controller = new AbortController();
    // Debounce: wait 400 ms after the last map move before fetching
    const timer = setTimeout(async () => {
      setLoading(true);
      setError(null);
      try {
        const bbox = bounds.join(",");
        const url = `${API_URL}/api/fires?bbox=${bbox}&days=${days}&source=${source}`;
        const res = await fetch(url, { signal: controller.signal });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || `Request failed (${res.status})`);
        setData(json);
      } catch (err) {
        if (err.name !== "AbortError") setError(err.message);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 400);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [bounds, days, source]);

  return { data, loading, error };
}