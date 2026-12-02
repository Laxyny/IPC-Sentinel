import assert from 'node:assert/strict';
import { access, lstat, mkdtemp, rename } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import os from 'node:os';

const root = fileURLToPath(new URL('../', import.meta.url));
const dist = path.join(root, 'dist');
const exists = async (file) =>
  access(file).then(
    () => true,
    () => false,
  );
assert(process.env.npm_execpath, 'Run through npm run validate:clean');
assert(!(await exists(dist)), 'Start from a clean checkout without dist');
const archive = await mkdtemp(path.join(os.tmpdir(), 'ipc-clean-builds-'));
const commands = [
  ['test'],
  ['run', 'test:coverage'],
  ['run', 'validate'],
  ['run', 'benchmark:security', '--', '--check'],
  ['run', 'test:package'],
];
for (const [index, args] of commands.entries()) {
  if (index) {
    const stat = await lstat(dist);
    assert(
      stat.isDirectory() && !stat.isSymbolicLink(),
      'Expected generated build directory',
    );
    // Preserve each build outside the checkout; never delete developer files.
    await rename(dist, path.join(archive, String(index)));
  }
  assert(!(await exists(dist)), 'Command must start without build artifacts');
  console.log(`Clean prerequisite check: npm ${args.join(' ')}`);
  execFileSync(process.execPath, [process.env.npm_execpath, ...args], {
    cwd: root,
    stdio: 'inherit',
  });
  await access(path.join(dist, 'index.js'));
  await access(path.join(dist, 'cli.js'));
}
console.log(
  'All five commands passed independently without pre-existing dist.',
);
