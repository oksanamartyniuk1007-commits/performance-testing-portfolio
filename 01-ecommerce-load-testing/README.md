# E-commerce Load Testing: JMeter · Gatling · Lighthouse · Jenkins · Grafana

End-to-end performance testing of a WordPress e-commerce application ("Performance Testing Essentials" training app), carried out during the EPAM Performance Testing lab (October 2026).

**Scope:** capacity, response time (30 min) and stability (4 h) tests in two tools, a front-end Web Vitals test, monitoring with InfluxDB + Telegraf + Grafana, a Jenkins pipeline, and a full written report with root-cause analysis and recommendations.

📄 **Full report:** [`report/Performance_Testing_Report.docx`](report/Performance_Testing_Report.docx) (SLA, workload model, results per test, analysis, recommendations).

---

## Key findings

| | Result |
|---|---|
| **Capacity** | Saturation at **~70 threads (JMeter) / 60 VUs (Gatling)**, ~16–19 req/s; CPU 95–100% is the limiting resource |
| **Breaking point** | Gatling: **70 VUs** → 23% errors (98.7% HTTP 500), 77% errors at 80 VUs |
| **Response time, 30 min at 80% of saturation** | JMeter: 32,674 requests, 0.02% errors, p95 2,042 ms (⚠ above 1.5 s SLA because of a host memory-paging window; ~1 s outside it) · Gatling: 27,408 requests, 0.05% errors, p95 1,157 ms ✅ |
| **Stability, 4 h** | 264,617 requests, **0.002% errors**, flat ~16.7 TPS, median drift +6%, p95 drift +12% (⚠) correlated with the load generator's memory, not the app |
| **Front end (Lighthouse user flow, 6 runs)** | Score 88, LCP 1.41 s, TBT 0 ms, CLS 0, INP ≤ 66 ms, all Core Web Vitals "Good" |
| **Main bottleneck** | **Order placement** is the slowest and least reliable transaction in every backend test (p95 3.1–3.4 s, Apdex 0.50, 1.13% errors in Gatling) |
| **Overall verdict** | **PASSED WITH WARNINGS**, re-validation on isolated infrastructure recommended |

### Capacity: where the system stops scaling

![JMeter capacity test](images/jmeter-capacity-saturation.png)

![Gatling capacity test](images/gatling-capacity-breaking-point.png)

### Separating application problems from test-environment problems

Every response-time anomaly was correlated with host metrics. For example, the Gatling 30-minute test had a post-ramp degradation (CPU 100% and paging) and a ~22 s freeze of the whole host. Neither was caused by the application logic.

![Response time vs host resources](images/gatling-response-time-vs-host.png)

### 4-hour stability test (Grafana)

![Grafana p95 per transaction, 4 h](images/grafana-stability-4h-p95.png)

![Grafana host CPU and memory, 4 h](images/grafana-stability-4h-resources.png)

### Front end: Lighthouse user flow (6 runs)

![Lighthouse summary](images/lighthouse-summary.png)

### Tool reports

| JMeter dashboard | Gatling report | Lighthouse user flow |
|---|---|---|
| ![](images/jmeter-report.png) | ![](images/gatling-report.png) | ![](images/lighthouse-report.png) |

---

## Workload model

Three user flows with a probabilistic split, implemented identically in JMeter (Throughput Controllers) and Gatling (`randomSwitch`):

| Flow | Share | Steps |
|---|---|---|
| Baseline | 100% | Open app → Tables → product card → add to cart |
| Chairs | 50% | Chairs tab → random chair → add to cart |
| Checkout | 30% | Cart → checkout → fill the form → place the order |

The measured distribution matched the model (chairs 49.9–50.1%, checkout 29.2–29.9%).

<img src="images/workload-model.png" width="420" alt="Workload model">

---

## What's in this folder

```
jmeter/      test-plan.jmx       JMeter plan: correlation (regex/JSON extractors), CSV test data,
             order-data.csv      Throughput Controllers, Gaussian think time, assertions,
                                 properties (-Jthreads/-Jrampup/-Jduration), InfluxDB Backend Listener
gatling/     Java + Maven        Gatling 3.13 simulation: page objects (api/), scenario (scenarios/),
                                 configurable SLA assertions (assertions/), system properties (config/)
lighthouse/  user-flow.js        Puppeteer + Lighthouse user-flow API: 1 navigation + 6 timespans
reports/                         HTML reports (download and open index.html locally)
  jmeter-response-time-30min/    JMeter dashboard, 30-min response-time test
  gatling-response-time-30min/   Gatling report, 30-min response-time test
  lighthouse-user-flow.html      Lighthouse user-flow report (representative run)
report/      Performance_Testing_Report.docx
images/      charts and screenshots used in this README
```

## How to run

```bash
# JMeter (non-GUI, results streamed to InfluxDB, HTML dashboard generated)
jmeter -n -t jmeter/test-plan.jmx -Jthreads=56 -Jrampup=180 -Jduration=1980 \
       -l response-time.jtl -e -o response-time-report

# Gatling (Maven)
cd gatling
mvn gatling:test -Dgatling.simulationClass=simulations.PerfTestSimulation \
    -DUSER_COUNT=48 -DRAMP_UP_PERIOD=180 -DCHAIRS_PERCENTAGE=50 -DCART_PERCENTAGE=30 \
    -DASSERTION_TYPE=ecommerceOrder

# Lighthouse user flow
cd lighthouse
npm install lighthouse puppeteer
node user-flow.js
```

`BASE_URL` (Gatling, `-DBASE_URL=...`) and `baseUrl` (Lighthouse) default to `http://localhost`, where the application ran in Docker (Rancher Desktop).

> The Gatling simulation in this folder is the scripted user journey with an open-model ramp. The capacity (step load) and response-time (ramp + constant concurrent users) injection profiles used for the report were configured per run; they are described in section 5 of the report.

---

## CI: Jenkins pipeline

📦 **Pipeline repository:** [performance-testing-pipeline](https://github.com/oksanamartyniuk1007-commits/performance-testing-pipeline): Jenkinsfile, shell scripts, JMeter plan, Gatling (Scala) simulation and Lighthouse flow.

A parameterized declarative pipeline that runs JMeter, Gatling and Lighthouse on demand and publishes three HTML reports in Jenkins:

- **The Jenkinsfile only orchestrates.** All execution logic lives in standalone `scripts/*.sh`, which can also run without Jenkins.
- **Fail-fast parameter validation:** at least one tool selected, numeric load parameters, non-empty target URL.
- **Self-provisioning agent:** JMeter is installed if missing, Node.js and Maven are verified, npm dependencies are installed.
- **Same load model in both tools:** `THREADS` / `RAMPUP` / `DURATION` are shared, and the Gatling scenario loops `during(duration)` to mirror JMeter's thread group.
- **Reports and artifacts:** `.jtl` files and HTML reports are archived per build, and `publishHTML` adds the JMeter, Gatling and Lighthouse tabs. The Jenkins CSP was adjusted so that the JMeter dashboard charts render.

| Parameters | Stages |
|---|---|
| ![](images/jenkins-parameters.png) | ![](images/jenkins-stages.png) |

| Published reports | Agent setup (built-in node has 0 executors) |
|---|---|
| ![](images/jenkins-artifacts.png) | ![](images/jenkins-nodes.png) |

| Pipeline status | Console output (Gatling stage) |
|---|---|
| ![](images/jenkins-status.png) | ![](images/jenkins-console.png) |

---

## Test environment and limitations

- One laptop: Intel Core i3-7020U (2 cores / 4 threads), 8 GB RAM, Windows 11, Rancher Desktop (WSL2).
- The application, the load generator and the monitoring stack shared the same machine. Capacity numbers are **"capacity of this host"**, not a clean application benchmark. The report says this explicitly and recommends re-testing on isolated infrastructure.
- Server-side profiling (PHP-FPM / MySQL slow logs, per-container metrics) was not available, so backend root causes are stated as hypotheses to verify.

## Recommendations (summary)

1. **Optimize order placement** (highest priority): profile DB writes, cart and stock updates, and synchronous e-mail sending.
2. **Root-cause HTTP 500 above saturation**: enable PHP-FPM slow log and MySQL slow query log, and check `pm.max_children`.
3. **Page/object cache** for catalog pages: page rendering dominates CPU, while AJAX cart calls stay fast (~130–150 ms).
4. **Isolate the load generator**, set explicit JVM heap and WSL2 memory limits, and add per-process and container monitoring.
5. **Front end**: remove render-blocking CSS and fonts (~1.3 s), use modern image formats (~471 KiB), set long cache lifetimes (~720 KiB).
