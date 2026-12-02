# Original Electron IPC benchmark, revision 1

This is an original IPC Sentinel corpus and evaluator. No external benchmarks, datasets, cases or implementations were incorporated. Existing public-app validation is a separate activity and supplied no benchmark source. Reference requirements come from [Electron security recommendations](https://www.electronjs.org/docs/latest/tutorial/security).

## Reproduce

Use the repository with Node 22.13+ or 24, then:

```sh
npm ci --ignore-scripts
npm run build
npm run benchmark:security -- --check
node benchmarks/run.mjs --output .bench/my-results.json
```

For a trusted built comparison implementation, pass `--implementation /absolute/path/dist/index.js`. The audit baseline is the actual npm `ipc-sentinel@0.2.0` distribution (integrity recorded in the audit report). Workers load the scanner, **never** the scenario modules. No network is needed for the synthetic benchmark. JSON and Markdown outputs go to `.bench/`; pass an output path ending in `.json`. Sources and labels are separate JSON documents. Generated temporary project directories contain only source files and neutral case IDs, not ground-truth labels. No benchmark-specific logic exists in the scanner.

The npm benchmark command now builds its prerequisites explicitly; the separate build above is optional for that command, but required before direct `node benchmarks/run.mjs`. Finalization evidence is recorded separately in `validation/audit/finalization-*.json`; the original corpus, labels, accepted mismatches and initial measurements are preserved.

## Ground truth and matching

There are 39 scenarios: 28 binary finding decisions, nine manual-review/uncertainty cases, and two explicitly unsupported challenges. Security decisions (17) are kept separate from architectural decisions (8), review-rule negatives (2), and an incomplete-analysis negative (1). Sources cover TS, CommonJS, JavaScript main/preload/renderer files, aliases, wrappers, event forwarding, unsafe and safe preferences, HTTP/HTTPS, malformed input, guarded sinks, dynamic channels and mutation/receiver limitations.

Each label specifies a rule, source file, line, reason, split and applicable CWE. Ground truth describes the actual source behavior and rule contract. It is not inferred from scanner output. A positive requires the specified rule at the specified file and line. A negative requires no finding for that rule anywhere in the scenario. Repeated findings collapse to one case decision; all other findings remain in each JSON row for inspection. Endpoint-count assertions separately catch discovery failures even where absence of a diagnostic alone would look correct (notably quoted Electron aliases). Cases have no suppressions.

TP/FN are matched/missed positive decisions; FP/TN are flagged/unflagged negatives. Precision = TP/(TP+FP), recall = TP/(TP+FN), F1 = 2TP/(2TP+FP+FN), FPR = FP/(FP+TN), FNR = FN/(FN+TP), accuracy = (TP+TN)/(TP+TN+FP+FN). Undefined ratios are JSON `null`. Failed workers are explicit failures, not true negatives. Manual-review/uncertainty and unsupported rows do not enter binary confusion matrices; their outputs and failures are reported separately. These are **finding detection metrics**, not estimates of exploitability or real-world vulnerability prevalence.

The named development/evaluation strata support future regression work. The evaluator was written in the same engineering exercise as the fixes: this is **not a blind independent holdout**, and neither stratum justifies generalization claims. Cases S034 and S035 deliberately retain unsupported mutation and computed-webContents challenges. Their misses are not reclassified as secure. Future additions should challenge these limitations rather than reproduce only recognized patterns.

## Measured audit results

Windows x64, Node 24.22.1; see `validation/audit/{baseline,candidate}.json` for corpus hash, versions, implementation hash, dirty-tree provenance, all cases and per-rule/per-category metrics.

| Decision group                                          | Published 0.2.0                        | Candidate 0.2.1               |
| ------------------------------------------------------- | -------------------------------------- | ----------------------------- |
| Security TP / TN / FP / FN                              | 8 / 8 / 0 / 1                          | 9 / 8 / 0 / 0                 |
| Security precision / recall / F1                        | 100% / 88.89% / 94.12%                 | 100% / 100% / 100%            |
| Security FPR / FNR / accuracy                           | 0% / 11.11% / 94.12%                   | 0% / 0% / 100%                |
| Architecture TP / TN / FP / FN                          | 3 / 5 / 0 / 0                          | 3 / 5 / 0 / 0                 |
| Incorrect IPC008 on unrelated inherited-name preference | 1                                      | 0                             |
| Required review/uncertainty observations                | 7 matched, 1 missed, 1 failed analysis | 9 matched, no failed analysis |
| Known unsupported cases                                 | 2 misses                               | 2 misses                      |

IPC009 gains a whitespace-normalized HTTP load. IPC006 gains review of invalid static HTTPS text. Quoted CommonJS aliases restore missing endpoints. IPC008 recovers the demonstrated parser exhaustion and stops flagging an unrelated Object.prototype property. A perfect result on 17 security decisions is **not evidence of comprehensive Electron security coverage**. Many sources share simple constructions; small denominators make percentages fragile. Real-world projects have no independent ground truth here.

## Regression policy and performance

`regressions.json` pins the corpus/label hash and explicitly lists accepted mismatches (currently none among supported decisions). CI asserts successful analyses, required observations, negative decisions and declared endpoint counts. Unsupported cases stay visible. A new difficult case can introduce a documented accepted mismatch with review; perfect scores are not a project requirement. Version or corpus changes require explicit review rather than silently updating expected labels.

Each case runs in a fresh child process with a 60-second timeout and capped output. Analysis duration excludes worker startup/import time. Peak RSS is the worker process high-water mark including the scanner. `benchmarks/performance.mjs` measures three alternating paired runs on identical 10/100/1,000-file sources. Timings and memory are observations, not performance guarantees. Raw samples are in `validation/audit/performance.json`. The stronger file checks cost additional filesystem operations; no speedup is claimed. Larger publicly available targets are tested separately without installing or running those applications.
