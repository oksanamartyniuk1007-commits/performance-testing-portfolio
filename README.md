# Performance Testing Portfolio

**Oksana Martyniuk**, Performance / QA Engineer

I plan, script, run and analyze load tests, and I write reports that answer the questions teams care about: *Do we meet the SLA? Where is the limit? What is the bottleneck, and is it the application or the test environment?*

`JMeter` · `Gatling (Java, Scala)` · `k6 (JavaScript)` · `Lighthouse / Puppeteer` · `Apptim` · `Charles Proxy` · `InfluxDB + Telegraf + Grafana` · `Jenkins` · `GitHub Actions` · `Docker`

---

## Projects

| # | Project | What it shows |
|---|---|---|
| 1 | [**E-commerce load testing**](01-ecommerce-load-testing/) | Capacity, 30-min response-time and **4-hour stability** tests in **JMeter and Gatling**, **Lighthouse** Web Vitals user flow, **Grafana** monitoring, a full report with root-cause analysis, and a **Jenkins** pipeline ([repo](https://github.com/oksanamartyniuk1007-commits/performance-testing-pipeline)) |
| 2 | [**Mobile app performance**](02-mobile-app-performance/) | Android app profiling with **Apptim** (CPU, memory, janks, FPS, version comparison) plus traffic recording with **Charles Proxy** turned into a **JMeter** plan |
| 3 | [**API load testing with k6**](03-k6-api-load-testing/) | Modular k6 project: API client, SLA thresholds, correlation, data-driven tests, open-model scenarios, 6 test types, custom reports, **CI performance gate** |

## Highlights

- **Found the capacity limit and the breaking point:** saturation at ~70 threads / 60 VUs (~16–19 req/s, CPU-bound). Gatling broke at 70 VUs with 23% HTTP 500. → [charts](01-ecommerce-load-testing/#capacity-where-the-system-stops-scaling)
- **Ran a 4-hour stability test:** 264,617 requests, 0.002% errors, flat throughput. I proved that a slow p95 drift came from the **load generator's** memory, not from an application leak.
- **Separated environment noise from real problems:** correlated every latency spike with CPU, memory and paging on the host, instead of reporting it as an application issue.
- **Pinpointed the bottleneck:** order placement was the slowest and least reliable transaction in every test (p95 3.1–3.4 s), so it became the top optimization item, with concrete next steps (slow logs, worker pool, caching).
- **Cross-checked tools:** compared JMeter and Gatling results on the same system and explained why their VU-based capacity differs while throughput agrees.
- **Front end and mobile too:** Lighthouse user flow (LCP 1.41 s, CLS 0, INP ≤ 66 ms) and Apptim profiling of an Android app, where I found that custom thresholds silently hide unlisted metrics.

## How I work

1. **Clarify the question and the SLA** before writing a script (p95 / p99, error rate, throughput, for each transaction).
2. **Model the real workload:** user flows and their mix, think time, test data, correlation, open vs closed model.
3. **Smoke first**, then load, then stress / spike / soak / breakpoint, each test answering one question.
4. **Predict, then verify:** expected throughput from Little's Law, compared with the steady-state plateau.
5. **Monitor both sides:** application metrics and the load generator, so environment problems are not blamed on the application.
6. **Report for decisions:** verdict against the SLA, bottlenecks with evidence, limitations, prioritized recommendations.

## Contact

- LinkedIn: https://www.linkedin.com/in/oksana-martyniuk-qa/
- Email: oksanamartyniuk1007@gmail.com
- Upwork / Fiverr: _add profile links_
