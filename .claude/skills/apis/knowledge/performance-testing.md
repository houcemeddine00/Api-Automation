# Performance testing

**Never against production or a shared environment without agreed limits.** Load tests can look like an attack and can cost money.

## Test types

| Type | Shape | Question |
|---|---|---|
| Smoke | 1-2 users, 1 minute | Does the script work? Always run first |
| Load | Ramp to expected peak, hold 10-30 minutes | Are targets met at normal peak? |
| Stress | Step up beyond peak until it degrades | Where is the limit, and does it recover? |
| Spike | Sudden jump, then back | Does it survive and recover? |
| Soak | Typical load for hours | Leaks, growing latency, exhausted pools? |
| Breakpoint | Slow ramp of arrival rate until a threshold fails | Maximum capacity |

## Design

- Take targets from an SLA or production data. **If there are none, measure a baseline and report numbers without pass or fail.** Do not invent a threshold.
- Model real traffic: endpoint mix, think time, varied data. One id repeated measures the cache.
- Closed model (fixed users) slows down when the server does and hides the problem. For "X requests per second" use an arrival rate (k6 `constant-arrival-rate`).
- Log in during setup, not in every iteration, unless login is what you are testing.
- Check responses as well as timings: fast errors look like great performance.

## Report

| Metric | Note |
|---|---|
| Latency p50, p95, p99, max | Averages hide the tail |
| Throughput | Achieved versus requested |
| Error rate | By status and endpoint |
| Load | Virtual users or arrival rate, over time |
| Server CPU, memory, connections, queue | Without these you can see *that* it slows, not *why* |

Also record tool, script version, environment size, data volume, network location and duration. Run at least three times before claiming a difference.

## Is the result valid?

- The load generator was not saturated (CPU, `dropped_iterations` in k6).
- Warm-up is excluded.
- Rate limiting did not absorb the load (429s).
- Percentiles were not averaged across machines or runs.
- Numbers from a mock or laptop describe that setup only, not production capacity.

## Minimal k6 script

```javascript
import http from 'k6/http';
import { check } from 'k6';

// Fails fast instead of silently hitting a default host.
const BASE = __ENV.API_BASE_URL;
if (!BASE) throw new Error('Set API_BASE_URL');

export const options = {
  scenarios: {
    load: {
      executor: 'constant-arrival-rate',
      rate: Number(__ENV.RATE || 5), timeUnit: '1s',
      duration: __ENV.DURATION || '30s',
      preAllocatedVUs: 10, maxVUs: 50,
    },
  },
  thresholds: {
    checks: ['rate>0.99'],
    // Add latency thresholds only from an agreed target:
    // http_req_duration: ['p(95)<300'],
  },
};

export default function () {
  const res = http.get(`${BASE}/health`);
  check(res, { 'status is 200': (r) => r.status === 200 });
}
```

Run: `k6 run -e API_BASE_URL=http://localhost:3000/api script.js`
