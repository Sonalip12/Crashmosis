import React, { useEffect, useState } from "react";
import "./live.css";
import Mentor from "./Mentor";
import LabConsole from "./LabConsole";

import { Impact, Fireworks } from "./Impact";
import "./shift.css";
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
  pressure = false,
  blocked,
}) {
  const id = pressure ? "INC-003" : wrong ? "INC-002" : "INC-001";
  const slot = pressure
    ? "crashmosis.inc003.started"
    : wrong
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
  const [sample, measure] = useState(null);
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
  const [revision, bump] = useState(0);
  const [celebrate, burst] = useState(false);
  const won = result.startsWith("Solved");
  useEffect(() => {
    if (!visible || !won) {
      burst(false);
      return;
    }
    if (!celebrate) return;
    const dialog = document.querySelector("dialog[open]");
    if (dialog) dialog.scrollTop = 0;
    const timer = setTimeout(() => burst(false), 4200);
    return () => clearTimeout(timer);
  }, [visible, won, celebrate]);
  const [exited, setExited] = useState(false);
  const [blockedStart, setBlockedStart] = useState(false);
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
      if (data.sample) {
        measure(data.sample);
        show((old) =>
          old ? { ...old, job_stopped: !data.sample.active } : old,
        );
      }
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
      if (command === "docker ps -a")
        setExited(/minimart-backend\s+exited/i.test(data.output || ""));
      if (
        command === "docker start minimart-backend" ||
        command === "nginx -s reload"
      ) {
        setExited(false);
        bump((v) => v + 1);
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
        ? pressure
          ? "Checking CPU quota and measuring throttling…"
          : "Checking MiniMart and confirming the outage…"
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
        if (action === "start") setBlockedStart(true);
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
      bump((v) => v + 1);
      if (report.backend_healthy) setExited(false);
      if (report.recovered || action === "start") setBlockedStart(false);
      show(report);
      if (pressure) measure(report.sample);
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
          pressure
            ? "CPU throttling confirmed. Check the lab terminal."
            : "Outage confirmed. Restore the catalog in the lab terminal, then verify.",
        );
      } else if (action === "reset") {
        if (!healthy) throw Error();
        finish("Reset");
        say("MiniMart is healthy. This reset does not count as a solve.");
      } else if (pressure && healthy && started && !report.manual) {
        finish("Ended");
        stop();
        say("Job ended without a confirmed manual stop. Start a new attempt.");
      } else if (healthy && started) {
        burst(true);
        finish("Solved · " + elapsed(Date.now() - started));
        stop();
        say(
          pressure
            ? "Batch stopped and all four service checks passed."
            : "All four checks passed. The catalog is back online.",
        );
      } else {
        if (!started) finish("");
        say(
          pressure && report.sample.active
            ? "The batch is still running. Investigate with show cpu."
            : pressure && healthy && report.sample.limit !== 0.5
              ? "Services healthy. Set the 0.50 CPU limit before starting."
              : healthy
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
      <h2>
        {pressure ? "Under pressure" : wrong ? "Wrong turn" : "The empty rack"}
      </h2>
      <div className="shiftTop">
        <div>
          <div className="clock">
            <strong>
              {started
                ? "On shift"
                : result || (blockedStart ? "Start blocked" : "Standby")}
            </strong>
            {started ? <time>{elapsed(now - started)}</time> : null}
          </div>
          {won ? (
            <div className="reward">
              ✦{" "}
              {pressure
                ? "Timekeeper · CPU batch cleared"
                : wrong
                  ? "Pathfinder · Storefront route restored"
                  : "Rack keeper · Catalog service restored"}
            </div>
          ) : (
            <p>
              {blocked && !started
                ? "Finish or reset the other live incident first."
                : pressure
                  ? started
                    ? "The catalog is reachable. Find the competing job and stop it before it expires."
                    : "Start runs a single CPU job inside the capped backend for up to 3 minutes. Reset stops it without a win."
                  : wrong
                    ? started
                      ? "MiniMart is open, but products are missing. Compare the two routes. Type help in the lab terminal."
                      : "Start changes the Nginx port inside your local frontend container. Closing this window leaves the fault in place. Reset restores the route without a win."
                    : started
                      ? "The shop opens, but the shelves are empty. Find the stopped service. Reset ends your attempt."
                      : "Start stops your local MiniMart backend. Use the lab terminal to restore it. Reset ends the attempt without a win."}
            </p>
          )}
        </div>
        <div>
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
        </div>
      </div>
      <div role="status">{message}</div>
      {visible && celebrate && won && <Fireworks />}
      <div className="labgrid">
        <div>
          {visible && !missingKey && (
            <Impact
              base={base}
              auth={auth}
              revision={revision}
              cpu={pressure}
            />
          )}
          <div className="snapshotLabel">
            Last checks · use Verify to refresh
          </div>
          <div className="paths" aria-label="Last verification">
            {Object.entries(
              pressure ? { ...paths, job_stopped: "Lab batch stopped" } : paths,
            ).map(([k, title]) => (
              <div key={k}>
                {title}
                <b data-pass={checks?.[k]}>
                  {checks?.[k] == null ? "—" : checks[k] ? "Pass" : "Fail"}
                </b>
              </div>
            ))}
          </div>
          {pressure && sample && (
            <p>
              Last CPU check · {sample.usage}% of one core
              <br />
              Throttled periods · {sample.throttled} / {sample.periods}
              <br />
              CPU limit · {sample.limit ?? "unlimited"}
            </p>
          )}
        </div>
        <div className="desk">
          {won && (
            <div className="debrief">
              <b>✦ Shift report</b>
              <p>
                {pressure
                  ? "The API kept serving products while the batch competed for CPU. The batch has stopped. Watch the 30-second CPU average settle."
                  : wrong
                    ? "The direct API stayed healthy. Restoring the Nginx route brought all nine products back to shoppers."
                    : "One stopped service broke all four checks. With the API back, shoppers can load all nine products again."}
              </p>
            </div>
          )}
          <LabConsole
            wrong={wrong}
            pressure={pressure}
            key={"shell-" + session}
            request={terminal}
            disabled={!!busy || (blocked && !started) || missingKey}
          />{" "}
          {visible && !started && !won && (
            <StandbyMentor
              {...{
                checks,
                exited,
                blockedStart,
                blocked,
                wrong,
                pressure,
                missingKey,
                busy,
              }}
            />
          )}
          {Boolean(started) && visible && (
            <Mentor
              key={"mentor-" + session}
              base={base}
              auth={auth}
              locked={missingKey}
              busy={busy}
              setBusy={setBusy}
            />
          )}
        </div>
      </div>
    </article>
  );
}

function StandbyMentor({
  checks,
  exited,
  blockedStart,
  blocked,
  wrong,
  pressure,
  missingKey,
  busy,
}) {
  const [question, edit] = useState("");
  const [topic, choose] = useState("");
  const down = exited || checks?.backend_healthy === false;
  const guide = blocked
    ? "Finish the other active incident first. All three cases share the same shop."
    : missingKey
      ? "Enter your lab key above to connect to the engine."
      : busy === "reset"
        ? "Restoring MiniMart. Wait for the checks to finish."
        : busy === "start"
          ? "Checking the shop before the timer starts."
          : down
            ? (exited
                ? "Docker reports that the backend is stopped. "
                : "The API health check failed. ") +
              (wrong || pressure
                ? "Open INC-001 and check the backend before starting this case."
                : "If another tab shows On shift, continue there. Otherwise click Reset here, then Verify. Wait for four passes before starting again.")
            : checks?.database_healthy === false
              ? "The API answered but its database check failed. Run docker ps -a and check minimart-db."
              : checks?.products_available === false
                ? "The API is reachable but its catalog check failed. Check the backend logs in INC-001."
                : checks?.nginx_working === false
                  ? "The direct catalog works but the storefront path failed. Check the Nginx route in INC-002."
                  : pressure && checks?.sample?.active
                    ? "A CPU batch is already running. Return to its active tab or use Reset to end it."
                    : pressure && checks?.sample && checks.sample.limit !== 0.5
                      ? "This case needs the backend CPU limit set to 0.50. Verify again after applying it."
                      : blockedStart
                        ? "Start did not complete. Read the message above and use Verify to check the current state."
                        : checks?.recovered
                          ? "MiniMart passed its checks. Click Start once and wait for On shift."
                          : "Click Verify to check the shop. If Start is blocked, run docker ps -a here to check for a stopped service.";
  const explanations = {
    db: "The database check goes through the API. When the API is down, that check can fail even while PostgreSQL is running.",
    reset:
      "Reset ends the current exercise without credit. Verify checks recovery without changing the containers.",
    chart:
      "The chart uses recent Prometheus samples. It can lag behind the current checks. Verify checks the shop directly.",
    session:
      "The timer belongs to the tab where Start succeeded. The Docker containers are shared across tabs. A stopped backend alone does not start the timer.",
    console:
      "Type docker ps -a in the lab terminal to include stopped services. The state exited means that service is no longer running.",
  };
  return (
    <section className="mentorBox" aria-label="Standby mentor">
      <div className="mentorHead">
        <strong>✦ Night mentor</strong>
        <span className="mentorMode" data-mode="standby">
          Standby · Offline
        </span>
      </div>
      <div aria-live="polite">
        <p className="modeIntro">
          Setup replies are predefined and free. Click <b>Start</b> and wait for{" "}
          <b>On shift</b> to unlock three hints. For AI hints, open Crashmosis
          with the Gemini launcher and enter your key there.
        </p>
        <p>{guide}</p>
        {topic && <p>{explanations[topic]}</p>}
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          choose(
            /database|postgres|\bdb\b/i.test(question)
              ? "db"
              : /tab|timer|standby|shift|start/i.test(question)
                ? "session"
                : /graph|grafana|prometheus|chart/i.test(question)
                  ? "chart"
                  : /docker|exit|terminal|command/i.test(question)
                    ? "console"
                    : /reset|verify/i.test(question)
                      ? "reset"
                      : "scope",
          );
          edit("");
        }}
      >
        {topic === "scope" && (
          <p>
            I can explain Start, Reset, Docker states, database checks and
            charts. Incident clues unlock on shift.
          </p>
        )}
        <input
          value={question}
          onChange={(e) => edit(e.target.value)}
          maxLength={200}
          placeholder="Why is Start blocked?"
          aria-label="Setup question"
        />
        <button disabled={!question.trim()}>Ask about setup</button>
      </form>
    </section>
  );
}
