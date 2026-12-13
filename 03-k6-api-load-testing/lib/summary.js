// End-of-test reporting shared by all tests.
// Produces, for a test called <name>:
//   console                       - standard k6 text summary
//   results/<name>-summary.json   - all metrics, machine-readable (archive, run comparison)
//   results/<name>-junit.xml      - one testcase per threshold (CI test reports)
//   results/<name>-summary.md     - human-readable report: verdict, per-endpoint table, request phases
// Note: k6 does not create directories; results/ is kept in git via .gitkeep.

import { textSummary, jUnit } from 'https://jslib.k6.io/k6-summary/0.0.2/index.js';

export function buildSummary(data, name) {
  return {
    stdout: textSummary(data, { indent: ' ', enableColors: true }),
    [`results/${name}-summary.json`]: JSON.stringify(data, null, 2),
    [`results/${name}-junit.xml`]: jUnit(data),
    [`results/${name}-summary.md`]: markdownReport(data, name),
  };
}

const ms = (v) => (v === undefined ? '-' : `${v.toFixed(0)} ms`);

function markdownReport(data, name) {
  const m = data.metrics;

  const failed = [];
  for (const [metric, def] of Object.entries(m)) {
    for (const [expr, res] of Object.entries(def.thresholds || {})) {
      if (!res.ok) failed.push(`\`${metric}\`: \`${expr}\``);
    }
  }
  const verdict = failed.length === 0 ? '✅ PASS' : '❌ FAIL';

  // Per-endpoint rows, discovered from tagged sub-metrics.
  const endpoints = Object.keys(m)
    .map((k) => k.match(/^http_req_duration\{name:(.+)\}$/))
    .filter(Boolean)
    .map((match) => match[1]);

  const rows = endpoints.map((ep) => {
    const d = m[`http_req_duration{name:${ep}}`].values;
    const w = m[`http_req_waiting{name:${ep}}`];
    const share = w && d.avg > 0 ? `${((w.values.avg / d.avg) * 100).toFixed(0)}%` : '-';
    return `| ${ep} | ${d.count} | ${ms(d.med)} | ${ms(d['p(95)'])} | ${ms(d['p(99)'])} | ${ms(d.max)} | ${share} |`;
  });

  const phases = ['blocked', 'connecting', 'tls_handshaking', 'sending', 'waiting', 'receiving']
    .filter((p) => m[`http_req_${p}`])
    .map((p) => {
      const v = m[`http_req_${p}`].values;
      return `| ${p} | ${ms(v.avg)} | ${ms(v['p(95)'])} | ${ms(v.max)} |`;
    });

  const reqs = m.http_reqs ? m.http_reqs.values : { count: 0, rate: 0 };
  const errors = m.http_req_failed ? (m.http_req_failed.values.rate * 100).toFixed(2) : '0.00';
  const checks = m.checks ? (m.checks.values.rate * 100).toFixed(2) : '-';
  const dropped = m.dropped_iterations ? m.dropped_iterations.values.count : 0;
  const vusMax = m.vus_max ? m.vus_max.values.max : '-';

  return `# ${name}: ${verdict}

| | |
|---|---|
| Duration | ${(data.state.testRunDurationMs / 1000).toFixed(0)} s |
| Max VUs | ${vusMax} |
| Requests | ${reqs.count} (avg ${reqs.rate.toFixed(1)} req/s over the whole run) |
| Error rate | ${errors}% |
| Checks passed | ${checks}% |
| Dropped iterations | ${dropped} |

${failed.length ? '## Failed thresholds\n\n' + failed.map((f) => `- ${f}`).join('\n') + '\n' : ''}
## Endpoints (http_req_duration)

| Endpoint | Requests | p50 | p95 | p99 | max | Server share (waiting / duration) |
|---|---|---|---|---|---|---|
${rows.join('\n')}

## Request phases (all requests)

| Phase | avg | p95 | max |
|---|---|---|---|
${phases.join('\n')}
`;
}
