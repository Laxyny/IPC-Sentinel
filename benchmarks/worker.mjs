import { pathToFileURL } from 'node:url';
import { performance } from 'node:perf_hooks';
const { scanProject } = await import(pathToFileURL(process.argv[2]).href);
const start = performance.now();
const report = await scanProject({ root: process.argv[3] });
console.log(
  JSON.stringify({
    version: report.toolVersion,
    complete: report.complete,
    endpoints: report.endpoints.length,
    findings: report.diagnostics.map((d) => ({
      rule: d.ruleId,
      ...d.location,
      kind: d.kind,
    })),
    elapsedMs: performance.now() - start,
    peakRssMiB: process.resourceUsage().maxRSS / 1024,
  }),
);
