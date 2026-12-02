# Changelog

## 0.2.1 - Unreleased

- Make compiled-test prerequisites deterministic with one Vitest global build and independent clean-checkout checks for test, coverage, full validation, benchmark and packed installation commands.
- Reuse discovery metadata instead of a duplicate `lstat`, retaining all file boundaries and change checks, with replacement/growth regression coverage.

- Bound actual source/configuration reads, check file identity and canonical source containment, and limit directory depth and configuration collections.
- Report observed parser nesting exhaustion as incomplete analysis instead of throwing an uncaught RangeError; use iterative shared AST traversal.
- Resolve quoted/computed string Electron destructuring aliases; normalize static URL protocols and ignore inherited Object.prototype preference names.
- Add an original, local 39-scenario IPC benchmark with separate security, architectural, review and unsupported results, baseline measurements and CI regression checks.
- Reject newly introduced dependency lifecycle scripts in opt-in patch maintenance.
- Update development tooling, including cross-spawn 7.1.2 (patched line starts at 7.1.0) to address GHSA-ghv9-86vm-4v8m; runtime dependencies are unchanged.
- Correct supported-version/security documentation, narrow packaged documentation to user-facing guides and make package validation version-aware.

Compatibility: no new rules, report schema or exit-code changes. Very large configuration collections and directory trees deeper than 128 levels are now rejected or reported incomplete. Corrected findings can change existing baselines. This candidate has not been published; publication requires maintainer approval.

## 0.2.0 - 2026-10-19

- Resolve enum channels, bounded local CommonJS exports and simple forwarded IPC wrappers at caller locations.
- Add optional applicationRoots and endpoint scope to isolate independent application graphs.
- Detect parameter-selected channels through aliases and event forwarding through spreads and shorthand objects.
- Accept fixed-channel bound request methods; distinguish listener cleanup from request exposure.
- Skip uncalled nested helpers in privileged-handler review and follow bounded BrowserWindow aliases.
- Exclude bundled Yarn sources, add pinned public-source regressions and paired performance measurements.
- Upgrade Vitest and its coverage provider together; group future testing updates in Dependabot.

- Add conservative Electron package graph discovery, inherited root-contained tsconfig aliases and ordered config overrides.
- Expand pure closure factories and constant wrapper preludes; memoize scan-local function and handler summaries.
- Attach optional IPC002 validation/input evidence to JSON and SARIF without suppressing review.
- Review renderer-controlled privileged bridge calls, event aliases, shell/application configuration operations and unconditional window opening.
- Add CLI --application-root, opt-in approved development-patch maintenance and stronger release validation.
- Upgrade typescript-eslint to 8.71.2 and paired Vitest/coverage to 5.0.5 after isolated validation and final CI.
- Prepare actual 0.2.0 tarball and compile a typed consumer against installed declarations.

See docs/migration-v0.2.md for additive API fields, configuration changes and changed findings.

## 0.1.0 - 2026-10-12

- Initial local-first TypeScript/JavaScript Electron analyzer and typed API.
- IPC relationships, method mismatches, duplicate invoke registrations and dynamic-channel observations.
- Conservative bridge, privileged-handler, explicit preference and external URL rules.
- Configured rule severities and auditable one-line/configuration suppressions.
- Text, JSON, SARIF and CI exit codes.
- Cross-platform CI and guarded manual npm release workflow.
- Secure/unsafe fixtures and packed installation validation.

App-scoped graphs, full wrapper expansion, semantic contract comparison, comprehensive sender/argument control-flow validation, CSP and binary fuse auditing are deferred.
