# Contributing

Use Node.js 22.13+ or 24 LTS and npm 11.6.4. Clone the repository, run `npm ci`, and run `npm run validate`. Run `npm run test:coverage` for a coverage report and `npm run benchmark` for a synthetic measurement.

Vitest global setup compiles the scanner once before any test workers start, including filtered suites and coverage. Suites must not compile shared artifacts themselves. Packed-package, benchmark and public-validation npm commands also build explicitly. Direct `node` invocations of their underlying scripts still require an explicit build.

From a fresh checkout after `npm ci --ignore-scripts`, run `npm run validate:clean` to verify `npm test`, coverage, full validation, the security benchmark and packed installation independently. Each command starts without `dist`; previous generated builds are preserved under ignored `node_modules` on the same filesystem. This command deliberately rejects a checkout that already has `dist`.

For a rule change, include a realistic insecure fixture, a secure counterexample, accurate locations, expected confidence, and documented limitations. Prefer conservative findings to unsupported vulnerability claims. Add a regression test for each correctness bug. Preserve stable rule IDs. Do not execute target source or add scan-time network traffic. Keep production dependencies small and pinned.

Run `npm run benchmark:security -- --check` after `npm run build`. The original corpus, labels, matching policy and limitations are documented in `benchmarks/README.md`. Ground-truth changes require a behavioral justification; never relabel a miss to improve a score. Review and unsupported cases are retained separately. Do not copy external benchmark cases or implementations.

Use professional English without emojis. Follow Conventional Commits and keep changes reviewable. Update rule documentation, configuration schema, changelog and public examples when behavior changes. Formatting, linting, strict type checks, tests, build, packed consumer tests and dependency audit must pass before release.

Report normal bugs through GitHub issues with minimized source, configuration and observed/expected findings. Do not attach secrets or proprietary application source. Report sensitive vulnerabilities through the process in SECURITY.md.

Publishing requires explicit approval for the exact name, version and revision. Never push a publication-triggering tag, publish a package or create a public release without authorization. The manual workflow requires a protected environment and configured npm identity; see docs/ci-integration.md.
