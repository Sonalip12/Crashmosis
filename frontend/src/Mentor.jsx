import React, { useEffect, useState } from "react";
import "./mentor.css";

export default function Mentor({ base, auth, locked, busy, setBusy }) {
  const [state, update] = useState(null),
    [question, edit] = useState(""),
    [error, warn] = useState(""),
    [retry, refresh] = useState(0);
  const signature = JSON.stringify(auth);
  useEffect(() => {
    if (locked) return;
    let cancelled = false;
    warn("");
    fetch(base + "mentor", {
      headers: JSON.parse(signature),
      cache: "no-store",
      redirect: "error",
    })
      .then(async (res) => {
        if (!res.ok) throw Error();
        return res.json();
      })
      .then((data) => {
        if (!cancelled) update(data);
      })
      .catch(() => {
        if (!cancelled)
          warn("Couldn’t load hints. Check the engine and retry.");
      });
    return () => {
      cancelled = true;
    };
  }, [base, signature, locked, retry]);
  async function ask(e) {
    e.preventDefault();
    if (busy || !state?.active || !state.remaining) return;
    setBusy("mentor");
    warn("");
    try {
      const res = await fetch(base + "mentor", {
        method: "POST",
        headers: { ...auth, "Content-Type": "application/json" },
        body: JSON.stringify({
          question,
          number: state.hints.length + 1,
          token: state.token,
        }),
        signal: AbortSignal.timeout(13000),
        redirect: "error",
      });
      if (!res.ok) throw Error();
      update(await res.json());
      edit("");
    } catch {
      warn("Refresh hint history before trying again.");
    } finally {
      setBusy("");
    }
  }
  const last = state?.sources?.at(-1);
  const mode =
    locked || error || !state?.active
      ? "waiting"
      : !state.gemini
        ? "local"
        : busy === "mentor"
          ? "asking"
          : last === "Gemini"
            ? "ai"
            : last
              ? "fallback"
              : "ready";
  const label = {
    waiting: locked
      ? "Locked"
      : error
        ? "Connection issue"
        : state
          ? "Inactive"
          : "Loading…",
    local: "Offline hints",
    ready: "Gemini configured",
    asking: "Contacting Gemini…",
    ai: "Gemini AI",
    fallback: "Offline fallback",
  }[mode];
  return (
    <section className="mentorBox" aria-label="Lab mentor">
      <div className="mentorHead">
        <strong>✦ Night mentor</strong>
        <span className="mentorMode" data-mode={mode} aria-live="polite">
          {label}
        </span>
      </div>
      {mode !== "waiting" && (
        <>
          <p className="modeIntro" aria-live="polite">
            <b>{state.remaining} / 3 left</b>
            {" · "}
            {mode === "local"
              ? "Built-in hints only. Use the Gemini launcher with a key for AI assistance."
              : mode === "fallback"
                ? "The last hint came from the offline guide." +
                  (state.remaining
                    ? " Your next request will try Gemini again."
                    : "")
                : mode === "asking"
                  ? "Preparing a hint from your latest checks."
                  : mode === "ready"
                    ? "Ask about your symptoms. Each reply shows whether Gemini or the offline guide answered."
                    : "Gemini uses your latest checks and recent diagnostic commands to explain the incident."}
          </p>
          {state.gemini && state.remaining > 0 && (
            <p className="mentorPrivacy">
              Questions, diagnostic summaries and previous hints go to Google.
              Keep private details out.
            </p>
          )}
        </>
      )}
      <div aria-live="polite">
        {state?.hints.map((line, i) => (
          <p key={i}>
            <b>
              {i + 1} · {state.sources?.[i] || "Offline"}
            </b>
            <br /> {line}
          </p>
        ))}
      </div>
      {state?.notice && <p role="status">{state.notice}</p>}
      {locked ? (
        <p>Enter the lab key to see hints.</p>
      ) : error ? (
        <button disabled={!!busy} onClick={() => refresh((x) => x + 1)}>
          {error} ↻
        </button>
      ) : !state ? (
        <p>Loading hints…</p>
      ) : !state.active ? (
        <p>No active attempt in this engine. Verify your lab state.</p>
      ) : state.remaining ? (
        <form onSubmit={ask}>
          <input
            maxLength={200}
            value={question}
            onChange={(e) => edit(e.target.value)}
            placeholder="Explain a symptom, or leave blank for a clue"
            aria-label="Optional mentor question"
          />
          <button disabled={!!busy}>
            {busy === "mentor"
              ? "Preparing your hint…"
              : state.gemini
                ? "Ask AI Mentor"
                : "Ask for offline hint"}
          </button>
        </form>
      ) : (
        <p>All three hints used. You can still review them above.</p>
      )}
    </section>
  );
}
