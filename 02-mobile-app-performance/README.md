# Mobile App Performance: Wikipedia for Android (Apptim · Charles Proxy · JMeter)

Two views of a mobile app's performance, done during the EPAM Performance Testing lab:

1. **Client side** with **Apptim**: CPU, memory, FPS, janks and energy on a real device; default vs custom thresholds; new vs old app version.
2. **Server side** with **Charles Proxy + JMeter**: the app's network traffic recorded and turned into a parameterized JMeter test plan.

---

## 1. Client-side profiling with Apptim

**Environment:** Samsung Galaxy A26 (Android 16, 8 cores, 8 GB RAM), Wikipedia app v50608 (new) and v50567 (old), Apptim Desktop 2.5.0, Wi-Fi.
**Flow:** search "EPAM" → open the first result → scroll to the end of the article.

### Results, v50608, default thresholds

| Metric | Value | Status |
|---|---|---|
| Avg / max app CPU | 30.8% / 108.5% | Pass |
| Avg / max app memory | 153.6 / 221.6 MB | Pass |
| Total janks | 25 | Pass |
| Max layout measure time | 18.4 ms (> 16.67 ms frame budget) | Warning |
| Avg FPS | 16 | Warning |
| Crashes | 0 | Pass |

**Findings**

- **Rendering is the main problem:** 25 janks and an 18.4 ms layout pass. Apptim points to many images uploaded to the GPU and a busy UI thread.
- App memory grows from ~120 MB to ~220 MB after the article opens and does not go down. **Candidate for a longer memory-leak test.**
- Low FPS is partly expected: Android does not draw new frames while the screen is static (for example, while typing).
- Network showed 0.0 MB although the article was downloaded, so the result is a **measurement problem, not a real value**.

### Default vs custom thresholds

I raised device-level limits to match an 8-core / 8 GB phone and tightened app-level limits (max app CPU 82%, max app memory 200 MB, janks 10).

| Metric | Default | Custom |
|---|---|---|
| Avg app CPU | 30.8%, Pass | 31.4%, **Warning** |
| Max app memory | 221.6 MB, Pass | 223.3 MB, **Warning** |
| Total janks | 25, Pass | 31, **Warning** |
| Max device CPU | 620%, Moderate | 701%, **Pass** |
| Avg FPS | 16, Warning | 15, **not checked** |

**Lesson:** custom thresholds *replace* the default set completely. Metrics left out of the custom set (FPS, layout time, crashes) are silently not evaluated, so the FPS problem disappeared from the report. A threshold set must cover every metric that matters, and the actual numbers should be read alongside the statuses.

### New vs old version (default thresholds)

| Metric | v50608 (new) | v50567 (old) |
|---|---|---|
| Avg app CPU | **30.8%** | 44.4% |
| Total janks | **25** | 43 |
| Avg energy score | **232.7** | 333.1 |
| Max app memory | 221.6 MB | 217.3 MB |
| Max layout measure time | 18.4 ms | **3.9 ms** |

The new version uses less CPU and energy and has fewer janks. Memory is the same, and layout time regressed. FPS varied between runs too much to compare.

---

## 2. Network recording → JMeter test plan

The app's traffic was captured with **Charles Proxy** and rebuilt as [`wikipedia-mobile-app.jmx`](wikipedia-mobile-app.jmx):

![Charles Proxy recording](images/charles-recording.png)

What the plan reproduces:

- **App launch:** home feed (`/api/rest_v1/feed/featured/{date}`) and stream config.
- **Search as the user types:** the app sends a `prefixsearch` request after every letter (`e`, `ep`, `epa`, `epam`), and the plan reproduces this with a loop over the search term's length and a typing pause.
- **Open the first result:** page summary, categories, mobile-html and CSS/JS assets, with correlation of the selected title from the search response.
- A **unique app install ID (`X-WMF-UUID`) per virtual user**, app-specific headers, and assertions on every step.
- Parameterized via properties: `users`, `loops`, `searchTerm`.

```bash
jmeter -n -t wikipedia-mobile-app.jmx -Jusers=1 -Jloops=1 -JsearchTerm=EPAM -l results.jtl -e -o report
```

> Wikipedia is a public production service, so the defaults are 1 user × 1 loop. The plan demonstrates mobile traffic recording and scripting; it is not intended for load against the real service.
