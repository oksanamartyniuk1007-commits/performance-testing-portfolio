// Load test: does the system meet its SLA under EXPECTED load?
// Realistic user journey split into groups, ramp-up -> steady state -> ramp-down,
// SLA per endpoint and per journey step.
//
//   k6 run tests/load.test.js
//   k6 run -e SLA_P95=500 tests/load.test.js

import { group, sleep } from 'k6';
import { getQuotes, getTools, recommendPizza, ratePizza } from '../lib/api.js';
import { baseThresholds, endpointThresholds, SUMMARY_TREND_STATS } from '../lib/thresholds.js';
import { buildSummary } from '../lib/summary.js';

export const options = {
  stages: [
    { duration: '30s', target: 10 }, // ramp-up
    { duration: '1m', target: 10 },  // steady state: conclusions are drawn from here
    { duration: '20s', target: 0 },  // ramp-down
  ],
  summaryTrendStats: SUMMARY_TREND_STATS,
  thresholds: {
    ...baseThresholds(),
    ...endpointThresholds(['quotes', 'tools', 'pizza', 'ratings']),
    // SLA for a whole business step, not just a single request
    'group_duration{group:::03 recommend pizza}': ['p(95)<1500'],
  },
  tags: { test_type: 'load' },
};

export default function () {
  let pizzaId;

  group('01 open home', () => {
    getQuotes();
  });
  sleep(1);

  group('02 browse tools', () => {
    getTools();
  });
  sleep(1);

  group('03 recommend pizza', () => {
    pizzaId = recommendPizza().pizzaId;
  });
  sleep(1);

  group('04 rate pizza', () => {
    if (pizzaId) ratePizza(pizzaId, 5);
  });
  sleep(2); // think time before the next iteration
}

export function handleSummary(data) {
  return buildSummary(data, 'load');
}
