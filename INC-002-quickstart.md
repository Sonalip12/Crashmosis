# Wrong turn · INC-002

This update is for the single-user local Crashmosis lab with the browser terminal already installed. Leave MiniMart's nginx.conf unchanged. The lab changes only the disposable frontend container. Closing the launcher or browser does not undo the fault.

## Install and start

1. Save any edits to the existing Crashmosis files. Stop the previous Crashmosis launcher, or stop the development server and incident engine. Leave Docker Desktop and MiniMart running.
2. Merge this package into C:\Crashmosis. The launcher should be next to engine and frontend. No new packages are required.
3. Double-click Start-Crashmosis.cmd. Use the browser tab it opens and keep the launcher running. Close stale tabs and use one lab at a time.
4. Open Wrong turn and click Verify. All four checks should pass. If another case is active, finish or reset that case first.
5. Click Start. The API health, database and direct products checks should pass. Products via Nginx should fail. Type help in the lab terminal.

## Investigate

Use docker ps, check proxy, show backend and show upstream. These are restricted lab commands. Compare the container port to the proxy destination. A successful nginx -t checks syntax but cannot tell you whether the destination is listening.

## Repair walkthrough

Run these commands one at a time in the browser console.

    set upstream 8000
    nginx -t
    nginx -s reload
    check proxy

Wait for HTTP 200, then click Verify. The timer should stop and all four checks should pass. Reset restores the route without awarding a solve.

## Recovery if interrupted

Open the launcher again, select Wrong turn and click Reset. If the engine is unavailable and you need to discard the modified frontend container, run the following in PowerShell from C:\Crashmosis\minimart. This recreates just the frontend using the existing local source and discards any edits made inside that container. Make sure the backend is running.

    docker compose up -d --build --no-deps --force-recreate frontend

The lab expects the minimart Compose project and the original Nginx Alpine image layout. It refuses to edit mounted configurations. Use only on your own local lab.
