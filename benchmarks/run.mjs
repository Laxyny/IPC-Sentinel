import { readFile, writeFile, mkdir, mkdtemp, readdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import os from 'node:os';
import assert from 'node:assert/strict';
import { metrics } from './metrics.mjs';
const root = fileURLToPath(new URL('../', import.meta.url));
const labels = JSON.parse(
  await readFile(new URL('./labels.json', import.meta.url), 'utf8'),
);
const corpusText = await readFile(
  new URL('./corpus.json', import.meta.url),
  'utf8',
);
const corpus = JSON.parse(corpusText);
const arg = (flag, fallback) =>
  process.argv.includes(flag)
    ? process.argv[process.argv.indexOf(flag) + 1]
    : fallback;
const implementation = path.resolve(
  arg('--implementation', path.join(root, 'dist/index.js')),
);
const implementationHash = createHash('sha256');
for (const name of (await readdir(path.dirname(implementation)))
  .filter((n) => n.endsWith('.js'))
  .sort()) {
  implementationHash
    .update(name)
    .update(await readFile(path.join(path.dirname(implementation), name)));
}
const output = path.resolve(
  arg('--output', path.join(root, '.bench/latest.json')),
);
const temp = await mkdtemp(path.join(os.tmpdir(), 'ipc-corpus-'));
const rows = [];
for (const label of labels.cases) {
  assert(/^S\d{3}$/.test(label.id));
  const dir = path.join(temp, label.id);
  for (const [file, text] of Object.entries(corpus[label.id])) {
    assert(!path.isAbsolute(file) && !file.split(/[\\/]/).includes('..'));
    const target = path.join(dir, file);
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, text);
  }
  const run = spawnSync(
    process.execPath,
    [
      fileURLToPath(new URL('./worker.mjs', import.meta.url)),
      implementation,
      dir,
    ],
    { encoding: 'utf8', timeout: 60000, maxBuffer: 1024 * 1024 },
  );
  if (run.status !== 0) {
    rows.push({
      ...label,
      error: run.error?.code ?? 'analysis-failed',
      matched: false,
    });
    continue;
  }
  const result = JSON.parse(run.stdout);
  const matched = result.findings.some(
    (d) =>
      d.rule === label.rule &&
      (label.expect === 'absent' ||
        (d.file === label.file && d.line === label.line)),
  );
  rows.push({
    ...label,
    ...result,
    matched,
    endpointMismatch:
      label.endpointCount !== undefined &&
      result.endpoints !== label.endpointCount,
    otherFindings: result.findings.filter(
      (d) =>
        !(
          d.rule === label.rule &&
          d.file === label.file &&
          d.line === label.line
        ),
    ).length,
  });
}
const by = (key) =>
  Object.fromEntries(
    [...new Set(rows.map((r) => r[key]))].map((k) => [
      k,
      metrics(rows.filter((r) => r[key] === k)),
    ]),
  );
const report = {
  benchmarkVersion: labels.version,
  corpusSha256: createHash('sha256')
    .update(corpusText)
    .update(JSON.stringify(labels))
    .digest('hex'),
  implementation,
  implementationSha256: implementationHash.digest('hex'),
  repositoryDirty: !!execFileSync('git', ['status', '--porcelain'], {
    cwd: root,
    encoding: 'utf8',
  }).trim(),
  engineVersion: rows.find((r) => r.version)?.version,
  repositoryCommit: execFileSync('git', ['rev-parse', 'HEAD'], {
    cwd: root,
    encoding: 'utf8',
  }).trim(),
  environment: {
    node: process.version,
    platform: process.platform,
    arch: process.arch,
  },
  caseCount: rows.length,
  analysisFailures: rows.filter((r) => r.error).length,
  total: metrics(rows),
  byRule: by('rule'),
  byCategory: by('category'),
  bySplit: by('split'),
  review: rows
    .filter((r) => r.expect === 'review')
    .map((r) => ({ id: r.id, matched: r.matched, error: r.error ?? null })),
  unsupported: rows
    .filter((r) => r.expect === 'unsupported')
    .map((r) => ({ id: r.id, matched: r.matched, error: r.error ?? null })),
  elapsedMs: rows.reduce((s, r) => s + (r.elapsedMs ?? 0), 0),
  peakRssMiB: Math.max(...rows.map((r) => r.peakRssMiB ?? 0)),
  rows,
};
await mkdir(path.dirname(output), { recursive: true });
await writeFile(output, JSON.stringify(report, null, 2) + '\n');
const md =
  `# IPC Sentinel original benchmark\n\nEngine ${report.engineVersion}; corpus ${report.corpusSha256}; ${rows.length} scenarios.\n\n` +
  Object.entries(report.byCategory)
    .map(([k, v]) => `${k}: ${JSON.stringify(v)}`)
    .join('\n\n') +
  `\n\nReview observations: ${JSON.stringify(report.review)}\n\nUnsupported cases retained: ${JSON.stringify(report.unsupported)}\n\nAnalysis time: ${report.elapsedMs.toFixed(1)} ms; maximum worker peak RSS: ${report.peakRssMiB.toFixed(1)} MiB.\n`;
await writeFile(output.replace(/\.json$/, '.md'), md);
console.log(md);
if (process.argv.includes('--check')) {
  const reference = JSON.parse(
    await readFile(new URL('./regressions.json', import.meta.url), 'utf8'),
  );
  assert.equal(
    report.corpusSha256,
    reference.corpusSha256,
    'Review corpus/labels changes explicitly',
  );
  for (const row of rows) {
    assert(!row.error, `${row.id}: analysis failed`);
    assert(!row.endpointMismatch, `${row.id}: endpoint discovery regression`);
    if (row.expect === 'unsupported') continue;
    const expected = row.expect !== 'absent';
    if (!reference.knownMismatches.includes(row.id))
      assert.equal(row.matched, expected, `${row.id}: finding regression`);
  }
}
