import { useEffect, useState } from "react";

type Hello = { message: string; visits: number; env: string; version: string };

export function App() {
  const [data, setData] = useState<Hello | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/hello")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then(setData)
      .catch((e: Error) => setError(e.message));
  }, []);

  return (
    <main style={{ fontFamily: "system-ui, sans-serif", maxWidth: 560, margin: "4rem auto", padding: "0 1rem" }}>
      <h1>hello</h1>
      {error && <p role="alert">Could not reach the API: {error}</p>}
      {!data && !error && <p>Loading…</p>}
      {data && (
        <>
          <p>{data.message}</p>
          <p>
            Visits (Redis): <strong>{data.visits}</strong>
          </p>
          <p style={{ color: "#666" }}>
            {data.env} · {data.version}
          </p>
        </>
      )}
    </main>
  );
}
