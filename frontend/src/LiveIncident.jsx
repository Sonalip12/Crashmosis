import React, { useEffect, useState } from "react";
import "./live.css";

const paths = {
  backend_healthy: "API health",
  database_healthy: "Database via API",
  products_available: "Products via API",
  nginx_working: "Products via Nginx",
};
const slot = "crashmosis.inc001.started";
function elapsed(ms) {
  const seconds = Math.max(0, Math.floor(ms / 1000));
  return [Math.floor(seconds / 60), seconds % 60]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
}
export default function LiveIncident({ visible, onActive }) {
  const [started, start] = useState(
    () => Number(sessionStorage.getItem(slot)) || 0,
  );
  const [now, tick] = useState(Date.now);
  const [key, setKey] = useState("");
  const [busy, setBusy] = useState("");
  const [checks, show] = useState(null);
  const [message, say] = useState(
    started
      ? "Run Verify to refresh the checks."
      : "Verify checks MiniMart without changing it.",
  );
  const [result, finish] = useState("");
  useEffect(() => {
    onActive(Boolean(started));
    if (!started || !visible) return;
    tick(Date.now());
    const id = setInterval(() => tick(Date.now()), 500);
    return () => clearInterval(id);
  }, [started, visible, onActive]);
  function stop() {
    start(0);
    sessionStorage.removeItem(slot);
  }
  async function run(action) {
    if (busy || !key.trim()) return;
    if (action === "reset") {
      stop();
      finish("Reset requested");
    }
    setBusy(action);
    show(null);
    say(
      action === "start"
        ? "Checking MiniMart and confirming the outage…"
        : action === "reset"
          ? "Restoring the backend and checking recovery…"
          : "Checking all four paths…",
    );
    try {
      const response = await fetch("/incidents/INC-001/" + action, {
        method: action === "verify" ? "GET" : "POST",
        headers: { "X-Crashmosis-Key": key.trim() },
        cache: "no-store",
        redirect: "error",
        signal: AbortSignal.timeout(180000),
      });
      const data = await response.json();
      if (!response.ok) {
        show(data.detail?.checks || null);
        if (response.status === 401) {
          setKey("");
          say("Key rejected. Paste the current engine key again.");
          return;
        }
        say(
          data.detail?.message ||
            (typeof data.detail === "string"
              ? data.detail
              : "Operation failed. Verify the lab state."),
        );
        return;
      }
      const report = data.checks || data;
      if (!Object.keys(paths).every((k) => typeof report[k] === "boolean"))
        throw Error();
      show(report);
      const healthy =
        report.recovered === true && Object.keys(paths).every((k) => report[k]);
      if (action === "start") {
        if (data.status !== "Triggered" || report.recovered !== false)
          throw Error();
        const time = Date.now();
        sessionStorage.setItem(slot, String(time));
        tick(time);
        start(time);
        finish("");
        say(
          "Outage confirmed. Restore the catalog in your terminal, then verify.",
        );
      } else if (action === "reset") {
        if (!healthy) throw Error();
        finish("Reset");
        say("MiniMart is healthy. This reset does not count as a solve.");
      } else if (healthy && started) {
        finish("Solved · " + elapsed(Date.now() - started));
        stop();
        say("All four checks passed. The catalog is back online.");
      } else {
        if (!started) finish("");
        say(
          healthy
            ? "All four checks passed. Ready to start."
            : "Some checks failed. A failed API check can also hide database health.",
        );
      }
    } catch {
      say(
        "Lab state unknown. Check the engine on port 8001 and the Vite lab config, then Verify. Use Reset if needed.",
      );
    } finally {
      setBusy("");
    }
  }
  return (
    <article className="live" hidden={!visible}>
      <small>INC-001 / Local Docker lab</small>
      <h2>The empty rack</h2>
      <div className="clock">
        <strong>{started ? "On shift" : result || "Standby"}</strong>
        {started ? <time>{elapsed(now - started)}</time> : null}
      </div>
      <p>
        Start stops your local MiniMart backend. Closing this window leaves the
        outage in place. Reset ends the attempt and starts the backend.
      </p>
      <label>
        Lab key
        <input
          type="password"
          autoComplete="off"
          placeholder="Paste your engine key"
          value={key}
          disabled={!!busy}
          onChange={(e) => setKey(e.target.value)}
        />
      </label>
      <div className="controls">
        {["start", "verify", "reset"].map((action) => (
          <button
            key={action}
            disabled={
              !!busy || !key.trim() || (action === "start" && !!started)
            }
            onClick={() => run(action)}
          >
            {action[0].toUpperCase() + action.slice(1)}
          </button>
        ))}
      </div>
      <div role="status">{message}</div>
      <div className="paths">
        {Object.entries(paths).map(([k, title]) => (
          <div key={k}>
            {title}
            <b data-pass={checks?.[k]}>
              {checks?.[k] == null ? "—" : checks[k] ? "Pass" : "Fail"}
            </b>
          </div>
        ))}
      </div>
      <a href="http://127.0.0.1:8080/" target="_blank" rel="noopener">
        MiniMart ↗
      </a>
      <a href="http://127.0.0.1:3000/" target="_blank" rel="noopener">
        Grafana ↗
      </a>
      {started && (
        <details>
          <summary>Get a hint</summary>
          <p>
            Which container supplies the catalog? Include stopped containers
            when checking Docker.
          </p>
        </details>
      )}
    </article>
  );
}
