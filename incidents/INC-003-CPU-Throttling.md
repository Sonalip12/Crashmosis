# INC-003 — High CPU Utilization and CPU Throttling

## Incident Summary

A controlled CPU-intensive workload was introduced
inside the MiniMart backend container to investigate
resource contention and CPU throttling under a
restricted CPU allocation.

## Incident Details

| Attribute         | Description         |
| ----------------- | ------------------- |
| Incident ID       | INC-003             |
| Difficulty        | Medium              |
| Category          | Resource Management |
| Affected Service  | FastAPI Backend     |
| CPU Limit         | 0.50 CPU            |
| Workload Duration | 60 seconds          |
| Status            | Resolved            |

## Failure Injection

The backend container was restricted to half a CPU
using Docker Compose.

```yaml
cpus: "0.50"
```

A time-limited CPU-intensive Python process was
executed inside the backend container.

## Investigation

The following commands were used to monitor
resource consumption and CPU throttling.

```bash
docker stats
docker top minimart-backend
docker exec minimart-backend cat /sys/fs/cgroup/cpu.stat
```

## Experimental Results

| Metric         | First Reading | Second Reading | Difference |
| -------------- | ------------: | -------------: | ---------: |
| nr_periods     |          1097 |           1438 |        341 |
| nr_throttled   |           492 |            640 |        148 |
| throttled_usec |      25030486 |       32584494 |    7554008 |

## Findings

- 148 additional CPU throttling events were recorded.
- Approximately 7.55 seconds of additional throttling
  time accumulated between measurements.
- The observed throttling ratio was 43.40%.
- CPU throttling was confirmed through Linux cgroup
  statistics.
- The impact on API latency was not conclusively
  established during this experiment.

## Root Cause

The CPU-intensive process competed with the backend
application for a restricted CPU quota.

Once the allocated CPU budget was exhausted, the
Linux kernel temporarily throttled execution.

## Recovery

The controlled workload terminated automatically
after 60 seconds.

The temporary CPU restriction was removed from
Docker Compose and the configuration was reapplied.

```bash
docker compose up -d --wait
```

## Preventive Measures

- CPU utilization monitoring
- Resource allocation and capacity planning
- Performance testing
- CPU throttling alerts
- Horizontal scaling where appropriate

## Key Learnings

- Docker resource limits
- Linux control groups
- CPU quota enforcement
- Container performance monitoring
- Resource contention analysis
