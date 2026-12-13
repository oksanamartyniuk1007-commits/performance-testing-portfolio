import { SLA } from './config.js';

// Global pass/fail criteria shared by every test.
export function baseThresholds() {
  return {
    http_req_failed: [`rate<${SLA.errorRate}`],
    http_req_duration: [`p(95)<${SLA.p95}`],
    checks: [`rate>${SLA.checksRate}`],
  };
}

// Per-endpoint SLA. A threshold on a tagged metric also creates a sub-metric,
// which makes per-endpoint numbers appear in the summary and in handleSummary().
// 'max>=0' never fails: it only exposes server time (waiting / TTFB) per endpoint
// for bottleneck analysis.
export function endpointThresholds(names, p95 = SLA.p95) {
  const t = {};
  for (const name of names) {
    t[`http_req_duration{name:${name}}`] = [`p(95)<${p95}`];
    t[`http_req_waiting{name:${name}}`] = ['max>=0'];
  }
  return t;
}

export const SUMMARY_TREND_STATS = ['avg', 'min', 'med', 'p(90)', 'p(95)', 'p(99)', 'max', 'count'];
