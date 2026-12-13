// One user journey, six load profiles.
// The test type is defined by the SHAPE of the load, not by the script.
//
//   k6 run -e TYPE=smoke      tests/test-types.test.js
//   k6 run -e TYPE=load       tests/test-types.test.js
//   k6 run -e TYPE=stress     tests/test-types.test.js
//   k6 run -e TYPE=spike      tests/test-types.test.js
//   k6 run -e TYPE=soak       tests/test-types.test.js
//   k6 run -e TYPE=breakpoint tests/test-types.test.js
//
// Type       | Question                                   | Load shape
// -----------+--------------------------------------------+-----------------------------
// smoke      | Does the script and system work at all?    | 1 VU, 30 s
// load       | Do we meet the SLA under EXPECTED load?    | ramp-up -> plateau -> down
// stress     | How do we degrade ABOVE normal load?       | steps 100% -> 200% -> 300%
// spike      | Survive a SUDDEN burst? Recover after it?  | baseline -> x10 in seconds -> baseline
// soak       | Stable for HOURS? (leaks, pool exhaustion) | normal load, 4-12 h (5 min here)
// breakpoint | Where is the LIMIT (max throughput)?       | linear growth until failure
//
// The target is a public demo server, so all numbers are deliberately small.
// Real stress / breakpoint tests run only against your own environment.

import { sleep } from 'k6';
import { getQuotes, recommendPizza } from '../lib/api.js';
import { baseThresholds, endpointThresholds, SUMMARY_TREND_STATS } from '../lib/thresholds.js';
import { buildSummary } from '../lib/summary.js';

const NORMAL_VUS = 10;

const PROFILES = {
  smoke: { vus: 1, duration: '30s' },

  load: {
    stages: [
      { duration: '30s', target: NORMAL_VUS },
      { duration: '1m', target: NORMAL_VUS },
      { duration: '15s', target: 0 },
    ],
  },

  stress: {
    stages: [
      { duration: '20s', target: NORMAL_VUS },
      { duration: '40s', target: NORMAL_VUS },
      { duration: '20s', target: NORMAL_VUS * 2 },
      { duration: '40s', target: NORMAL_VUS * 2 },
      { duration: '20s', target: NORMAL_VUS * 3 },
      { duration: '40s', target: NORMAL_VUS * 3 },
      { duration: '30s', target: 0 }, // recovery
    ],
  },

  spike: {
    stages: [
      { duration: '20s', target: NORMAL_VUS / 2 }, // baseline
      { duration: '5s', target: NORMAL_VUS * 5 },  // x10 burst in 5 s
      { duration: '30s', target: NORMAL_VUS * 5 },
      { duration: '5s', target: NORMAL_VUS / 2 },
      { duration: '40s', target: NORMAL_VUS / 2 }, // recovery: back to baseline latency?
      { duration: '5s', target: 0 },
    ],
  },

  soak: {
    stages: [
      { duration: '30s', target: NORMAL_VUS },
      { duration: '5m', target: NORMAL_VUS },
      { duration: '15s', target: 0 },
    ],
  },

  // Open model: the question is "how many requests/s can we handle?",
  // and a closed model would slow itself down together with the server.
  breakpoint: {
    scenarios: {
      breakpoint: {
        executor: 'ramping-arrival-rate',
        startRate: 1,
        timeUnit: '1s',
        preAllocatedVUs: 60, // Little's Law: 40 it/s × 1.36 s ≈ 54 + headroom
        maxVUs: 60,          // safety cap for a public server
        stages: [{ duration: '3m', target: 40 }],
      },
    },
  },
};

const TYPE = __ENV.TYPE || 'smoke';
if (!PROFILES[TYPE]) {
  throw new Error(`Unknown TYPE="${TYPE}". Use one of: ${Object.keys(PROFILES).join(', ')}`);
}

// Breakpoint thresholds are an emergency brake: stop as soon as the limit is reached.
const breakpointThresholds = {
  http_req_failed: [{ threshold: 'rate<0.05', abortOnFail: true, delayAbortEval: '10s' }],
  http_req_duration: [{ threshold: 'p(95)<1500', abortOnFail: true, delayAbortEval: '10s' }],
};

export const options = {
  ...PROFILES[TYPE],
  summaryTrendStats: SUMMARY_TREND_STATS,
  thresholds: {
    ...(TYPE === 'breakpoint' ? breakpointThresholds : baseThresholds()),
    ...endpointThresholds(['quotes', 'pizza'], TYPE === 'breakpoint' ? 1500 : undefined),
  },
  tags: { test_type: TYPE },
};

export default function () {
  getQuotes();
  recommendPizza();
  sleep(1);
}

export function handleSummary(data) {
  return buildSummary(data, `test-types-${TYPE}`);
}
