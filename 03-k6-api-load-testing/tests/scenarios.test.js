// Mixed workload, open model.
// Two user types run in parallel, each with its own arrival rate (iterations/s),
// like real traffic that does not slow down when the server does.
//
// VU pool sizing with Little's Law:  VUs = arrival rate × iteration duration
//   browsers: 5 it/s × up to 2.3 s (first iterations, TLS warm-up) ≈ 12 VUs
//   buyers:   3 it/s × ~1.4 s ≈ 5 VUs, up to 15 if the server slows down
//
// dropped_iterations must be 0: otherwise the planned load was NOT applied
// and latency results are invalid.
//
//   k6 run tests/scenarios.test.js

import { sleep } from 'k6';
import { getQuotes, recommendPizza, ratePizza } from '../lib/api.js';
import { baseThresholds, endpointThresholds, SUMMARY_TREND_STATS } from '../lib/thresholds.js';
import { buildSummary } from '../lib/summary.js';

export const options = {
  scenarios: {
    browsers: {
      executor: 'constant-arrival-rate',
      exec: 'browse',
      rate: 5,
      timeUnit: '1s',
      duration: '1m',
      preAllocatedVUs: 12,
      maxVUs: 20,
      tags: { journey: 'browse' },
    },
    buyers: {
      executor: 'ramping-arrival-rate',
      exec: 'buy',
      startTime: '10s',
      startRate: 0,
      timeUnit: '1s',
      preAllocatedVUs: 5,
      maxVUs: 15,
      stages: [
        { duration: '15s', target: 3 },
        { duration: '30s', target: 3 },
        { duration: '5s', target: 0 },
      ],
      tags: { journey: 'buy' },
    },
  },
  summaryTrendStats: SUMMARY_TREND_STATS,
  thresholds: {
    ...baseThresholds(),
    ...endpointThresholds(['quotes', 'pizza', 'ratings']),
    // SLA per user type (k6 tags every metric with its scenario name)
    'http_req_duration{scenario:browsers}': ['p(95)<500'],
    'http_req_duration{scenario:buyers}': ['p(95)<1000'],
    // Validity of the test itself
    dropped_iterations: ['count<1'],
  },
  tags: { test_type: 'mixed-workload' },
};

export function browse() {
  getQuotes();
  sleep(1);
}

export function buy() {
  const { pizzaId } = recommendPizza();
  if (pizzaId) ratePizza(pizzaId, 5);
  sleep(1);
}

export function handleSummary(data) {
  return buildSummary(data, 'scenarios');
}
