# INC-003 • Under pressure

For your existing local Crashmosis installation with INC-001 and INC-002. Keep Docker Desktop and MiniMart running. Close the launcher, merge engine and frontend into C:\Crashmosis, and reopen Start-Crashmosis.cmd. Use one browser tab and one incident at a time.

## Before Start

Open Under pressure and click Verify. Expect four healthy routes, a stopped batch, and a CPU limit of 0.5. The engine reads the backend's Linux cgroup v2 counters directly. No new packages or Grafana panels are required.

If the limit is unlimited and you want to enable the training quota, run this once in PowerShell on the lab machine.

    docker update --cpus=0.5 minimart-backend

Verify again. This changes the running backend's quota for all incidents and persists across restarts. It does not change compose.yaml. If the original limit was unlimited, restore the Compose defaults after testing by running the following from PowerShell. This recreates only the backend and refreshes the Nginx connection. It briefly interrupts the lab and discards changes inside the backend container.

    Set-Location C:\Crashmosis\minimart
    docker compose up -d --no-deps --force-recreate backend
    docker compose restart frontend

If a different numeric limit was already in use, record that value before changing it and restore it with docker update --cpus using the original value.

## Investigation

Run show cpu and check products before Start. Start launches one temporary job that shares the backend's CPU quota. It stops automatically after 180 seconds even if the browser closes. The displayed timer measures elapsed attempt time and does not poll for expiry. Click Verify to refresh.

In the browser terminal try the following commands individually.

    docker ps
    show jobs
    show cpu
    check products

The four HTTP checks should still pass. The extra check for a stopped batch should fail during the incident. CPU usage is expressed as a percentage of one core. Throttled periods count scheduler intervals in which the quota was exhausted during a one-second sample. A single latency measurement cannot prove sustained slowdown. Compare several samples before, during and after the exercise.

## Recovery

    stop batch
    show cpu
    check products

Click Verify. A manual stop plus healthy service checks earns Solved. Reset or automatic expiry ends the attempt without a solve. The lab never stops the API or changes its CPU quota. If interrupted, reopen the case and use Verify or Reset.
