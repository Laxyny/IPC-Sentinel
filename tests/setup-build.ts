import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

// One build completes before Vitest creates workers, including filtered runs
// and coverage. Suites must never compile shared artifacts independently.
export default function setup(): void {
  const root = fileURLToPath(new URL('../', import.meta.url));
  execFileSync(
    process.execPath,
    [
      fileURLToPath(
        new URL('../node_modules/typescript/bin/tsc', import.meta.url),
      ),
      '-p',
      fileURLToPath(new URL('../tsconfig.build.json', import.meta.url)),
    ],
    { cwd: root, stdio: 'inherit' },
  );
}
