# Crashmosis

[**Live Demo**](https://shift.crashmosis.workers.dev) · [**Watch Demo Video**](https://drive.google.com/file/d/1S4Z3rn2j9XaqGEIWeaAkS3ih-K6PBlDZ/view) · [CI Pipeline](https://github.com/Sonalip12/Crashmosis/actions) · [Incident Documentation](./incidents)

[![Crashmosis CI](https://github.com/Sonalip12/Crashmosis/actions/workflows/crashmosis-ci.yml/badge.svg)](https://github.com/Sonalip12/Crashmosis/actions/workflows/crashmosis-ci.yml)

MiniMart’s API returns nine products, but shoppers see a 502 error. Where did the request go wrong?

Crashmosis is a DevOps troubleshooting lab. Investigate a storefront failure, test a hypothesis in a restricted terminal, and verify that shoppers can browse again. The public demo simulates each incident in your browser. The local lab runs the faults against Docker containers.

## Try a shift

1. Open the [incident library](https://shift.crashmosis.workers.dev/#/incidents) and start **INC-002 · Wrong turn**. No installation or personal API key is required.
2. Run `check proxy` and `show backend` in the lab terminal. Compare what shoppers see with what the API reports.
3. Run `show upstream` and `nginx -t`. Can a valid configuration still send traffic to the wrong port?
4. Use `help` to find the repair commands. After the repair, click **Verify** to check both routes. **Reset** ends the attempt without recording a win.

## Three incidents

| Incident | Customer impact | Evidence to compare |
| --- | --- | --- |
| INC-001 · The empty rack | The shop opens with an empty catalog | Running and stopped containers, backend logs, API health |
| INC-002 · Wrong turn | The storefront returns a gateway error | Direct API response, Nginx upstream, proxied response |
| INC-003 · Under pressure | Products load slowly despite successful requests | Catalog latency, CPU quota, throttled periods, batch jobs |

## How it works

**Public demo** — Cloudflare Workers serves the React build and handles mentor requests. The [simulator](./frontend/src/Simulation.jsx) models service state and command output. Each visitor can break and recover their own simulated store without access to the Docker host.

**Local lab** — The [FastAPI incident engine](./engine/main.py) controls fault injection and recovery. The [restricted console](./engine/lab_console.py) accepts supported lab commands. MiniMart runs separately under [Docker Compose](./minimart/compose.yaml).

```mermaid
flowchart LR
    Shop[MiniMart storefront] --> Nginx[Nginx]
    Nginx --> API[FastAPI]
    API --> DB[(PostgreSQL)]
    Grafana --> Prometheus
    Prometheus --> API
    Prometheus --> cAdvisor
    Prometheus --> Probes[Blackbox Exporter]
    Probes --> Nginx
    Probes --> API
```

The local lab checks API health, database access through the API, and the catalog both directly and through Nginx. A stopped API can make the database check fail even when PostgreSQL is healthy. Comparing the two catalog routes helps isolate proxy failures.

## Gemini mentor

Each attempt allows up to three hints. The [Worker](./frontend/api/mentor.mjs) sends the question, simulated incident evidence and recent diagnostic commands to Gemini. The API key stays in the Worker secret `GEMINI_API_KEY`. The mentor returns text and cannot run repairs. Visitors can also choose prewritten guided hints.

Keep credentials and private data out of questions. See [MENTOR.md](./MENTOR.md) for local AI and offline options.

## Run an existing Windows lab

Start Docker Desktop. These steps assume a configured MiniMart database with catalog data, a populated `minimart/.env`, Python dependencies in `engine/.venv`, and installed frontend dependencies. From the repository root, run the following in PowerShell.

```powershell
docker compose -f minimart/compose.yaml up -d
.\Start-Crashmosis.cmd
```

Open [the local lab](http://127.0.0.1:8001/#/incidents) and select **Verify** before starting. Keep the launcher open. Closing an incident can leave the fault active, so solve or reset it before leaving. For the CPU limit and cleanup steps, see the [INC-003 guide](./INC-003-quickstart.md).

[MiniMart](http://127.0.0.1:8080) · [Grafana](http://127.0.0.1:3000) · [Prometheus](http://127.0.0.1:9090)

## Tests and deployment

[GitHub Actions](./.github/workflows/crashmosis-ci.yml) runs engine tests, tests the mentor with mocked responses, builds both frontends and checks their HTML output. The demo deploys separately through [Wrangler](./frontend/wrangler.jsonc).

To test and build the public demo locally without deploying, run these commands from the repository root with Node.js and npm installed.

```powershell
Set-Location frontend
npm ci
node api/test.mjs
npm run build -- --mode demo --base ./ --outDir dist-demo
npx wrangler deploy --dry-run
```
