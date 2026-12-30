import React, { useState, useRef, useEffect } from "react";
import "./console.css";

const first = [
  "docker ps",
  "docker ps -a",
  "docker logs minimart-backend",
  "docker start minimart-backend",
];
const intro =
  "MiniMart · restricted console\nType help for commands. Use ↑ and ↓ for history.";
export default function LabConsole({ request, disabled, wrong, pressure }) {
  const commands = pressure
    ? [
        "docker ps",
        "docker ps -a",
        "show cpu",
        "show jobs",
        "check products",
        "stop batch",
      ]
    : wrong
      ? [
          "docker ps",
          "docker ps -a",
          "show backend",
          "show upstream",
          "check proxy",
          "nginx -t",
          "nginx -s reload",
        ]
      : first;

  const [entries, write] = useState([intro]);
  const [draft, edit] = useState("");
  const history = useRef([]),
    position = useRef(0),
    pane = useRef(null),
    input = useRef(null);
  const [waiting, wait] = useState(false);
  useEffect(() => {
    pane.current.scrollTop = pane.current.scrollHeight;
  }, [entries, waiting]);
  function append(line) {
    write((prev) => [...prev.slice(-39), line]);
  }
  function recall(e) {
    if (!["ArrowUp", "ArrowDown"].includes(e.key)) return;
    e.preventDefault();
    position.current = Math.max(
      0,
      Math.min(
        history.current.length,
        position.current + (e.key === "ArrowUp" ? -1 : 1),
      ),
    );
    edit(history.current[position.current] || "");
  }
  async function submit(e) {
    e.preventDefault();
    const command = draft.trim().replace(/ +/g, " ");
    if (disabled || waiting || !command) return;
    edit("");
    if (command === "clear") {
      write([intro]);
      return;
    }
    if (
      wrong &&
      /^set upstream [0-9]{1,5}$/.test(command) &&
      command !== "set upstream 8000"
    ) {
      append(
        "Port does not match the MiniMart API. Check the container ports.",
      );
      return;
    }
    if (
      !(wrong && command === "set upstream 8000") &&
      !commands.includes(command) &&
      command !== "help"
    ) {
      append("Unsupported command. Type help to see the available commands.");
      return;
    }
    history.current = [...history.current.slice(-29), command];
    position.current = history.current.length;
    append("$ " + command);
    if (command === "help") {
      append(
        [...commands, ...(wrong ? ["set upstream <port>"] : []), "clear"].join(
          "\n",
        ),
      );
      return;
    }
    wait(true);
    try {
      append(await request(command));
    } finally {
      wait(false);
      requestAnimationFrame(() =>
        input.current?.focus({ preventScroll: true }),
      );
    }
  }
  return (
    <section className="shell" aria-label="MiniMart terminal">
      <div className="shellhead">
        <span>✦ &nbsp; Lab terminal</span>
        <span>{pressure ? "INC–003" : wrong ? "INC–002" : "INC–001"}</span>
      </div>
      <div className="output" role="log" tabIndex="0" ref={pane}>
        {entries.map((line, i) => (
          <div key={i} className={line.startsWith("$ ") ? "prompt" : ""}>
            {line}
          </div>
        ))}
        {waiting && <div>Waiting for Docker…</div>}
      </div>
      <form onSubmit={submit}>
        <span aria-hidden="true">$</span>
        <input
          ref={input}
          aria-label="Lab command"
          placeholder="Type help"
          value={draft}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          maxLength={90}
          onKeyDown={recall}
          onChange={(e) => edit(e.target.value)}
          readOnly={disabled || waiting}
        />
        <button disabled={disabled || waiting || !draft.trim()}>Run ↵</button>
      </form>
    </section>
  );
}
