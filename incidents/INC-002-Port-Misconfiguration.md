# INC-002 — Port Misconfiguration

## Incident Summary

A controlled infrastructure failure was introduced by
modifying the upstream port in the Nginx reverse proxy
configuration.

Although all three containers remained operational,
MiniMart failed to retrieve product information.

## Incident Details

| Attribute        | Description                  |
| ---------------- | ---------------------------- |
| Incident ID      | INC-002                      |
| Difficulty       | Medium                       |
| Category         | Networking and Configuration |
| Affected Service | Nginx Reverse Proxy          |
| HTTP Error       | 502 Bad Gateway              |
| Status           | Resolved                     |

## Infrastructure

- Frontend — React served through Nginx
- Backend — FastAPI
- Database — PostgreSQL
- Containerization — Docker
- Orchestration — Docker Compose

## Failure Injection

The upstream port was intentionally changed from
8000 to 8001 inside the frontend container.

```bash
docker compose exec frontend sed -i 's/backend:8000/backend:8001/g' /etc/nginx/conf.d/default.conf

docker compose exec frontend nginx -t

docker compose exec frontend nginx -s reload
```

## Observed Symptoms

- All three containers remained running.
- MiniMart failed to display products.
- Direct backend requests returned HTTP 200.
- Requests through Nginx returned HTTP 502.

## Investigation

```bash
docker compose ps

docker compose logs --tail 20 frontend

docker compose exec frontend cat /etc/nginx/conf.d/default.conf
```

## Root Cause

Nginx was configured to forward API requests to port
8001 while FastAPI was listening on port 8000.

The configuration was syntactically valid but
operationally incorrect.

## Recovery

```bash
docker compose exec frontend sed -i 's/backend:8001/backend:8000/g' /etc/nginx/conf.d/default.conf

docker compose exec frontend nginx -t

docker compose exec frontend nginx -s reload
```

## Recovery Verification

- Upstream port configuration was corrected.
- API requests through Nginx succeeded.
- All nine products became accessible again.

## Preventive Measures

- Automated configuration validation.
- End-to-end API testing during deployment.
- Reverse proxy monitoring.
- Version-controlled infrastructure configuration.
- Automated deployment smoke tests.

## Key Learnings

- Reverse proxy troubleshooting
- Upstream configuration
- Docker service discovery
- Port misconfiguration diagnosis
- Configuration validation and reloading
- Application-level health verification
