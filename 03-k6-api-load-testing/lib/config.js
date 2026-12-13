// Central configuration. Everything environment-specific comes from __ENV,
// so the same scripts run against local / staging / CI without code changes:
//   k6 run -e BASE_URL=https://staging.example.com -e SLA_P95=500 tests/load.test.js

export const BASE_URL = __ENV.BASE_URL || 'https://quickpizza.grafana.com';

// QuickPizza accepts any 16-character token for anonymous API access.
const API_TOKEN = __ENV.API_TOKEN || 'abcdef0123456789';

export function authHeaders(token = API_TOKEN) {
  return {
    'Content-Type': 'application/json',
    Authorization: `token ${token}`,
  };
}

// Service Level Objectives used by thresholds across all tests.
export const SLA = {
  p95: Number(__ENV.SLA_P95 || 800), // ms
  errorRate: Number(__ENV.SLA_ERROR_RATE || 0.01),
  checksRate: 0.99,
};
