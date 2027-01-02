const demo = import.meta.env.MODE === "demo";
import React from "react";
const cases = [
  [
    "The empty rack",
    "The shop opens, but all nine products are missing.",
    "Nginx returned 502 for /api/products. The backend log ended with “Application shutdown complete.”",
    "Which service supplies the catalog? Check whether its process is still running.",
    "The FastAPI service stopped. Start the backend, then verify that /api/products returns HTTP 200 and the shop displays nine products.",
  ],
  [
    "Wrong turn",
    "Every container is running. Customers still get a 502.",
    "The direct API responded on port 8000. Nginx tried to reach the backend on port 8001.",
    "Compare the destination of the proxy request with the port FastAPI listens on.",
    "The proxy used the wrong port. Restore backend:8000, test and reload Nginx, then check the catalog through port 8080.",
  ],
  [
    "Under pressure",
    "A background job is competing with the API for CPU time.",
    "During a controlled load test, nr_periods increased by 341 and nr_throttled increased by 148. The backend had a 0.50 CPU limit.",
    "What fraction of scheduling periods hit the CPU quota?",
    "The container was throttled in about 43% of those periods. End the test load, restore the original CPU settings and compare fresh counter changes. This evidence alone cannot prove that customers saw slower requests.",
  ],
];
const traces = [
  "M0 25H40L52 18 60 32 75 6 88 42 100 24H136V40H280",
  "M0 34H80Q97 34 108 18T140 6H195L209 24H280 M86 34L121 34 134 44H198",
  "M0 39L24 34 33 22 43 37 60 32 73 20 85 36 98 17 110 32 121 7 135 39 149 6 167 37 183 4 198 35 215 6 229 35 247 6 264 31 280 10",
];

export function IncidentLibrary({ hidden, open, active }) {
  return (
    <section id="cases" hidden={hidden}>
      <small>MiniMart • Night shift</small>
      <div className="line">
        <h2 tabIndex={-1}>
          Incident <i>library</i>
        </h2>
        <span className="tag">{demo ? "03 simulations" : "03 live labs"}</span>
      </div>
      <div className="cards">
        {cases.map(([title, brief], i) => (
          <button key={title} className="card" onClick={() => open(i)}>
            <span>
              <code>INC-00{i + 1}</code>
              <span className="level">
                {active[i] ? "In progress" : demo ? "Browser demo" : "Live lab"}
              </span>
            </span>
            <svg
              aria-hidden="true"
              viewBox="0 0 280 50"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path opacity=".4" d={traces[i]} />
              <path d={traces[i]} />
            </svg>
            <b>{title}</b>
            <p>{brief}</p>
            <span>
              {active[i] ? "Resume lab" : "Open lab"}{" "}
              <em>
                <span className="out" />
              </em>
            </span>
          </button>
        ))}
      </div>
      <a className="return" href="#/home">
        ← Back home
      </a>
    </section>
  );
}
export function Briefing({ index }) {
  if (demo && index === "guide") return <article><small>Browser simulation</small><h2>How it works</h2><p>Open a case and press Start. Watch MiniMart change, type help in the terminal and use the evidence to repair the service. Press Verify to finish.</p><p>Commands and metrics are simulated in this tab. Reset ends a run without a win. Reloading clears progress.</p></article>;
  if (index === null) return null;
  if (index === "guide")
    return (
      <article>
        <small>Night shift</small>
        <h2>How it works</h2>
        <p>
          Choose a case, inspect the evidence, then try to identify the fault
          before opening the hint. Compare your diagnosis with the recovery
          steps.
        </p>
        <p>
          Starting INC-001 stops your local MiniMart backend. Repair it in the
          browser terminal and verify recovery, or use Reset to end the exercise
          without a win. INC-002 changes the Nginx route inside the frontend
          container. INC-003 runs a temporary CPU job for up to three minutes.
        </p>
        <a target="_blank" rel="noopener" href="http://127.0.0.1:8080/">
          MiniMart ↗
        </a>
        <a target="_blank" rel="noopener" href="http://127.0.0.1:3000/">
          Grafana ↗
        </a>
      </article>
    );
  const [title, brief, ...sections] = cases[index];
  return (
    <article>
      <small>INC-00{index + 1} / Practice</small>
      <h2>{title}</h2>
      <p>{brief}</p>
      {["Inspect evidence", "Get a hint", "Check your diagnosis"].map(
        (label, i) => (
          <details key={label}>
            <summary>{label}</summary>
            <p>{sections[i]}</p>
          </details>
        ),
      )}
    </article>
  );
}
