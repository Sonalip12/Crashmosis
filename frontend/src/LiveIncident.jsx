import React, { useEffect, useState } from "react";
import "./live.css";
import LabConsole from "./LabConsole";

const paths = {
  backend_healthy: "API health",
  database_healthy: "Database via API",
  products_available: "Products via API",
  nginx_working: "Products via Nginx",
};
const local = location.origin === "http://127.0.0.1:8001";

function elapsed(ms) {
  const seconds = Math.max(0, Math.floor(ms / 1000));
  return [Math.floor(seconds / 60), seconds % 60]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
}
export default function LiveIncident({
  visible,
  onActive,
  wrong = false,
  blocked,
}) {
  const id = wrong ? "INC-002" : "INC-001";
  const slot = wrong
    ? "crashmosis.inc002.started"
    : "crashmosis.inc001.started";
  const base = "/incidents/" + id + "/";

  const [started, start] = useState(
    () => Number(sessionStorage.getItem(slot)) || 0,
  );
  const [now, tick] = useState(Date.now);
  const [key, setKey] = useState("");
  const auth = local
    ? { "X-Lab-Client": "local" }
    : { "X-Crashmosis-Key": key.trim() };
  const missingKey = !local && !key.trim();
  const authError = local
    ? "Session expired. Close the launcher and reopen Start-Crashmosis.cmd."
    : "Paste the current engine key again.";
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
  const [session, setSession] = useState(0);
  async function terminal(command) {
    setBusy("terminal");
    try {
      const res = await fetch(base + "terminal", {
        method: "POST",
        headers: {
          ...auth,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ command }),
        redirect: "error",
        signal: AbortSignal.timeout(30000),
      });
      const data = await res.json();
      if (res.status === 401) {
        setKey("");
        say(authError);
      }
      if (!res.ok)
        return res.status === 404
          ? "Terminal unavailable. Check the engine update."
          : typeof data.detail === "string"
            ? data.detail
            : "Command failed.";
      if (
        command === "docker start minimart-backend" ||
        command === "nginx -s reload"
      ) {
        show(null);
        say(
          "Waiting for verification. Click Verify when the backend is ready.",
        );
      }
      return data.output || "No output.";
    } catch {
      return "Could not confirm the result. Check the engine and run docker ps -a.";
    } finally {
      setBusy("");
    }
  }
  async function run(action) {
    if (busy || missingKey) return;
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
          ? "Restoring the lab and checking recovery…"
          : "Checking all four paths…",
    );
    try {
      const response = await fetch(base + action, {
        method: action === "verify" ? "GET" : "POST",
        headers: auth,
        cache: "no-store",
        redirect: "error",
        signal: AbortSignal.timeout(180000),
      });
      const data = await response.json();
      if (!response.ok) {
        show(data.detail?.checks || null);
        if (response.status === 401) {
          setKey("");
          say(authError);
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
        setSession((n) => n + 1);
        const time = Date.now();
        sessionStorage.setItem(slot, String(time));
        tick(time);
        start(time);
        finish("");
        say(
          "Outage confirmed. Restore the catalog in the lab terminal, then verify.",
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
            : "Some checks failed. Compare the direct API with the Nginx route.",
        );
      }
    } catch {
      say(
        "Lab state unknown. Check that the engine is running, then click Verify.",
      );
    } finally {
      setBusy("");
    }
  }
  return (
    <article className="live" hidden={!visible}>
      <small>{id} / Local Docker lab</small>
      <h2>{wrong ? "Wrong turn" : "The empty rack"}</h2>
      <div className="labgrid">
        <div>
          <div className="clock">
            <strong>{started ? "On shift" : result || "Standby"}</strong>
            {started ? <time>{elapsed(now - started)}</time> : null}
          </div>
          <p>
            {blocked && !started
              ? "Finish or reset the other live incident first."
              : wrong
                ? started
                  ? "MiniMart is open, but products are missing. Compare the two routes. Type help in the lab terminal."
                  : "Start changes the Nginx port inside your local frontend container. Closing this window leaves the fault in place. Reset restores the route without a win."
                : started
                  ? "The shop opens, but the shelves are empty. Find the stopped service. Reset ends your attempt."
                  : "Start stops your local MiniMart backend. Use the lab terminal to restore it. Reset ends the attempt without a win."}
          </p>
          {!local && (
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
          )}
          <div className="controls">
            {["start", "verify", "reset"].map((action) => (
              <button
                key={action}
                disabled={
                  !!busy ||
                  (blocked && !started) ||
                  missingKey ||
                  (action === "start" && !!started)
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
          {Boolean(started) && (
            <details>
              <summary>Get a hint</summary>
              <p>
                {wrong
                  ? "Can a valid Nginx configuration point to a port where nothing listens?"
                  : "Which container supplies the catalog? Include stopped containers when checking Docker."}
              </p>
            </details>
          )}
        </div>
        <LabConsole
          wrong={wrong}
          key={session}
          request={terminal}
          disabled={!!busy || (blocked && !started) || missingKey}
        />
      </div>
    </article>
  );
}
