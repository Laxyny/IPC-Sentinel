import {
  mkdtemp,
  mkdir,
  writeFile,
  symlink,
  access,
  lstat,
  rename,
  realpath,
} from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { it, expect } from 'vitest';
import { scanProject, validateConfig } from '../src/index.js';
import { readInput } from '../src/input.js';
import { execFileSync } from 'node:child_process';

// Match discovery's canonical-root contract (e.g. /var -> /private/var on macOS,
// or junction-backed runner temp directories on Windows).
const project = async () =>
  realpath(await mkdtemp(path.join(os.tmpdir(), 'ipc-boundary-')));
it('rejects a replaced or grown file when reusing the discovery snapshot', async () => {
  const root = await project();
  const file = path.join(root, 'app.js');
  await writeFile(file, 'original');
  const snapshot = await lstat(file);
  await rename(file, path.join(root, 'original.js'));
  await writeFile(file, 'replacement');
  await expect(readInput(file, 100, root, snapshot)).rejects.toThrow('changed');
  const replacement = await lstat(file);
  await writeFile(file, 'x'.repeat(101));
  await expect(readInput(file, 100, root, replacement)).rejects.toThrow(
    'changed',
  );
});
it('scans with network and process creation APIs forbidden in an isolated runtime', async () => {
  const root = await project();
  await writeFile(
    path.join(root, 'app.js'),
    "import 'https://example.test/plugin.js'; fetch('https://example.test'); require('node:child_process').execSync('never-execute');",
  );
  const entry = new URL('../dist/index.js', import.meta.url).href;
  const code = `import {syncBuiltinESMExports} from 'node:module';
const deny=()=>{throw Error('Forbidden runtime operation')};
for(const name of ['http','https','net','tls','dns','child_process']){
 const mod=(await import('node:'+name)).default;
 for(const key of ['request','get','connect','createConnection','lookup','resolve','exec','execSync','execFile','execFileSync','spawn','spawnSync','fork'])if(typeof mod[key]==='function')mod[key]=deny;
}
globalThis.fetch=deny;syncBuiltinESMExports();
const {scanProject}=await import(${JSON.stringify(entry)});
const result=await scanProject({root:${JSON.stringify(root)}});
if(result.files.length!==1)throw Error('Source was not scanned');`;
  expect(() =>
    execFileSync(process.execPath, ['--input-type=module', '-e', code], {
      timeout: 10000,
    }),
  ).not.toThrow();
});
it('bounds reads and rejects symbolic links and paths outside the root', async () => {
  const root = await project();
  const outside = await project();
  await writeFile(path.join(outside, 'app.js'), 'secret');
  await writeFile(path.join(root, 'app.js'), '12345');
  await expect(readInput(path.join(root, 'app.js'), 4, root)).rejects.toThrow();
  await expect(
    readInput(path.join(outside, 'app.js'), 20, root),
  ).rejects.toThrow('escapes');
  await symlink(outside, path.join(root, 'link'), 'junction');
  const report = await scanProject({ root });
  expect(report.files).toEqual(['app.js']);
  expect(report.observations).toContain('Skipped symbolic link: link');
});
it('never loads project modules, plugins, scripts or executable configuration', async () => {
  const root = await project();
  const marker = path.join(root, 'executed');
  const payload = `require('node:fs').writeFileSync(${JSON.stringify(marker)},'executed');`;
  await writeFile(path.join(root, 'app.cjs'), payload);
  await writeFile(path.join(root, 'ipc-sentinel.config.js'), payload);
  await writeFile(
    path.join(root, 'package.json'),
    JSON.stringify({ scripts: { preinstall: payload }, main: 'app.cjs' }),
  );
  await writeFile(
    path.join(root, 'tsconfig.json'),
    JSON.stringify({ compilerOptions: { plugins: [{ name: './app.cjs' }] } }),
  );
  const report = await scanProject({ root });
  expect(report.files).toEqual(['app.cjs', 'ipc-sentinel.config.js']);
  await expect(access(marker)).rejects.toThrow();
});
it('reports parser nesting exhaustion instead of throwing an uncaught RangeError', async () => {
  const root = await project();
  await writeFile(
    path.join(root, 'app.ts'),
    'const x=' + '('.repeat(5000) + '1' + ')'.repeat(5000),
  );
  const report = await scanProject({ root });
  expect(report.complete).toBe(false);
  expect(report.diagnostics.some((d) => d.ruleId === 'IPC008')).toBe(true);
});
it('stops deep directory traversal with an incomplete report', async () => {
  const root = await project();
  const deep = path.join(root, ...Array<string>(130).fill('a'));
  await mkdir(deep, { recursive: true });
  await writeFile(path.join(deep, 'app.js'), 'const x=1;');
  expect((await scanProject({ root })).complete).toBe(false);
});
it('rejects excessive configuration collections and suppression patterns', () => {
  expect(() =>
    validateConfig({ include: Array<string>(1001).fill('**/*.js') }),
  ).toThrow();
  expect(() =>
    validateConfig({
      suppressions: [{ ruleId: 'IPC001', file: 'a'.repeat(513) }],
    }),
  ).toThrow();
  expect(() =>
    validateConfig(JSON.parse('{"__proto__":{"polluted":true}}')),
  ).toThrow();
  expect(({} as Record<string, unknown>).polluted).toBeUndefined();
});
it('recognizes quoted destructured Electron aliases and normalized URLs', async () => {
  const root = await project();
  await writeFile(
    path.join(root, 'app.cjs'),
    `const { ['ipcRenderer']: ipc, BrowserWindow, shell }=require('electron');
ipc.invoke('read');
const w=new BrowserWindow({});
w.loadURL('  http://example.test');
shell.openExternal('https:// bad');`,
  );
  const report = await scanProject({ root });
  expect(report.endpoints.map((e) => e.channel)).toEqual(['read']);
  expect(report.diagnostics.map((d) => d.ruleId)).toEqual([
    'IPC003',
    'IPC009',
    'IPC006',
  ]);
});
