import React, { useState, useEffect, useRef } from "react";
export default function Guide({ state: s, id, tips, patch, elapsed }) {
  const [q, type] = useState(""),
    [busy, wait] = useState(false),
    [online, ready] = useState(false),
    [error, warn] = useState("");
  const inFlight = useRef(null);
  const count = s.answers.length;
  useEffect(() => {
    if (location.protocol === "file:") return;
    const c = new AbortController();
    fetch("/api/mentor", { signal: c.signal })
      .then((r) => r.json())
      .then((b) => ready(b.enabled === true))
      .catch(() => {});
    return () => c.abort();
  }, []);
  useEffect(() => () => inFlight.current?.abort(), [s.repair]);
  function save(source, text, question = "") {
    patch({ answers: [...s.answers, { question, source, text }] });
    type("");
    warn("");
  }
  async function ask(e) {
    e.preventDefault();
    if (!online || busy || !q.trim() || count >= 3) return;
    const controller = new AbortController();
    inFlight.current = controller;
    wait(true);
    warn("");
    try {
      const r = await fetch("/api/mentor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          id,
          edited: s.edited,
          commands: s.commands,
          question: q.trim(),
          hint: count + 1,
        }),
      });
      if (!r.ok) {
        warn(
          r.status === 429
            ? "Request limit reached. Try later or use a guided hint."
            : "Gemini unavailable. Try a guided hint instead.",
        );
        return;
      }
      const a = await r.json();
      if (!a.text) throw Error();
      if (!controller.signal.aborted) save("Gemini", a.text, q.trim());
    } catch {
      if (!controller.signal.aborted)
        warn("Could not reach Gemini. No hint used.");
    } finally {
      wait(false);
    }
  }
  return (
    <section className="simTips">
      <strong>
        {s.end
          ? "Shift report"
          : online
            ? "Mentor · Gemini configured"
            : "Mentor · Offline"}{" "}
        · {count}/3 hints used
      </strong>
      {s.end ? (
        <p>Recovered in {elapsed}. All checks passed.</p>
      ) : !s.start ? (
        <p>
          Start to unlock hints.{" "}
          {online
            ? "Ask about any symptom or command."
            : "Guided hints work without a server."}
        </p>
      ) : null}
      {s.answers.map((a, n) => (
        <div className="reply" key={n}>
          {a.question && <p>{a.question}</p>}
          <strong>{a.source}</strong>
          <p>{a.text}</p>
        </div>
      ))}
      {!!s.start && !s.repair && count < 3 && (
        <>
          {online ? (
            <form onSubmit={ask}>
              <input
                aria-label="Question for Gemini"
                maxLength={300}
                placeholder="Ask about the latest checks…"
                value={q}
                onChange={(e) => type(e.target.value)}
              />
              <p>
                Google receives your question, simulated checks and recent
                commands. Leave out private details.
              </p>
              <button disabled={busy || !q.trim()}>
                {busy ? "Waiting…" : "Ask Gemini"}
              </button>
            </form>
          ) : (
            <p>
              Gemini requires a configured server. Guided hints are written in
              advance.
            </p>
          )}
          <div role="status">{error}</div>
          <button
            disabled={busy}
            onClick={() => save("Guided hint", tips[count])}
          >
            Reveal hint
          </button>
        </>
      )}
    </section>
  );
}
