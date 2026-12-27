# INC-001 — Application Server Down

## Incident Summary

A controlled infrastructure failure was introduced by
stopping the FastAPI backend container of MiniMart.

The Nginx reverse proxy remained operational but could
no longer communicate with the upstream application server.

## Incident Details

| Attribute        | Description          |
| ---------------- | -------------------- |
| Incident ID      | INC-001              |
| Difficulty       | Easy                 |
| Category         | Service Availability |
| Affected Service | FastAPI Backend      |
| HTTP Error       | 502 Bad Gateway      |
| Status           | Resolved             |

## Infrastructure

- Frontend — React served through Nginx
- Backend — FastAPI
- Database — PostgreSQL
- Containerization — Docker
- Orchestration — Docker Compose

## Failure Injection

Run the following command from the minimart directory.

```bash
docker compose stop backend
```

## Observed Symptoms

- Product catalogue became unavailable.
- API requests returned HTTP 502 Bad Gateway.
- Nginx reported an unreachable upstream host.

## Investigation

The following commands were used to investigate
the infrastructure.

```bash
docker compose ps -a
docker compose logs --tail 20 frontend
docker compose logs --tail 20 backend
```

## Log Evidence

Nginx reported the following error.

```text
connect() failed (113: Host is unreachable)
while connecting to upstream
```

Backend logs confirmed a graceful shutdown.

```text
Shutting down
Application shutdown complete.
Finished server process [1]
```

## Root Cause

The FastAPI backend container was intentionally stopped.
Nginx was unable to forward API requests to the
upstream application server on port 8000.

## Recovery

```bash
docker compose start backend
```

## Recovery Verification

- Backend service restarted successfully.
- API connectivity was restored.
- All nine products became available again.

## Preventive Measures for Production

- Implement application health checks.
- Configure appropriate container restart policies.
- Monitor service availability and HTTP error rates.
- Introduce redundancy through multiple backend instances.

## Key Learnings

- Reverse proxy behaviour
- Container lifecycle management
- HTTP 502 troubleshooting
- Log analysis
- Service dependency identification
- Infrastructure recovery
