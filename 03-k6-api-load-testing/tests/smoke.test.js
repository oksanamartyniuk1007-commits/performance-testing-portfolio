// Smoke test: is the script valid and is the system alive?
// Always run first: there is no point running a 1-hour test with a broken script.
// Also used as the CI gate on every push / pull request.
//
//   k6 run tests/smoke.test.js

import { sleep } from 'k6';
import { getHomePage, getQuotes, recommendPizza } from '../lib/api.js';
import { baseThresholds, endpointThresholds, SUMMARY_TREND_STATS } from '../lib/thresholds.js';
import { buildSummary } from '../lib/summary.js';

export const options = {
  vus: 1,
  duration: '30s',
  summaryTrendStats: SUMMARY_TREND_STATS,
  thresholds: {
    ...baseThresholds(),
    ...endpointThresholds(['home', 'quotes', 'pizza']),
  },
  tags: { test_type: 'smoke' },
};

export default function () {
  getHomePage();
  getQuotes();
  recommendPizza();
  sleep(1);
}

export function handleSummary(data) {
  return buildSummary(data, 'smoke');
}
