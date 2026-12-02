import { mkdtemp, writeFile, mkdir } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import os from 'node:os';
const root = await mkdtemp(path.join(os.tmpdir(), 'ipc-perf-'));
const implementations = {
  baseline: path.resolve(process.argv[2]),
  candidate: path.resolve('dist/index.js'),
};
const results = [];
for (const size of [10, 100, 1000]) {
  const dir = path.join(root, String(size));
  await mkdir(dir);
  for (let i = 0; i < size; i++)
    await writeFile(
      path.join(dir, `m${i}.ts`),
      `import {ipcMain,ipcRenderer} from 'electron';ipcMain.handle('c${i}',()=>1);ipcRenderer.invoke('c${i}');`,
    );
  for (let round = 0; round < 3; round++)
    for (const name of round % 2
      ? ['candidate', 'baseline']
      : ['baseline', 'candidate']) {
      const r = spawnSync(
        process.execPath,
        [
          fileURLToPath(new URL('./worker.mjs', import.meta.url)),
          implementations[name],
          dir,
        ],
        { encoding: 'utf8', timeout: 120000, maxBuffer: 1024 * 1024 },
      );
      if (r.status !== 0) throw Error('Performance worker failed');
      const d = JSON.parse(r.stdout);
      results.push({
        files: size,
        round,
        implementation: name,
        elapsedMs: d.elapsedMs,
        peakRssMiB: d.peakRssMiB,
        endpoints: d.endpoints,
        findings: d.findings.length,
      });
    }
}
console.log(
  JSON.stringify(
    {
      environment: {
        node: process.version,
        platform: process.platform,
        arch: process.arch,
      },
      results,
    },
    null,
    2,
  ),
);
