# IPC Sentinel 0.2.1 — draft, unpublished

This maintenance candidate hardens scanning of untrusted project data and corrects existing Electron analysis paths.

- Bound actual file reads, check file identity/containment, limit directory depth and configuration collections, and recover the demonstrated parser nesting failure as incomplete analysis.
- Restore quoted/computed string CommonJS Electron aliases; recognize normalized HTTP destinations and invalid HTTPS literals; avoid inherited-property false incomplete observations.
- Add an original 39-scenario IPC benchmark with reproducible JSON/Markdown results and explicit unsupported cases. Security findings, architecture diagnostics and manual-review observations are measured separately.
- Update development tooling and cross-spawn's patched line, keep runtime dependencies unchanged, and reject newly introduced lifecycle scripts in opt-in patch maintenance.
- Correct security/support documentation and ship user-facing guides without internal audit/benchmark assets.
- Compile once before Vitest workers start, remove suite-order dependencies and verify each compiled-artifact command independently without pre-existing `dist`.
- Reuse discovery's file metadata snapshot to remove a duplicate `lstat`, retaining containment, identity, size and change checks. Comparable timings are mixed; no uniform speedup is claimed.

Rule IDs IPC001–IPC009, report schema version 1, SARIF 2.1.0, CLI exit codes and Node >=22.13 support remain. Oversized configuration collections and directory trees deeper than 128 levels now fail closed or produce incomplete scans. Finding baselines can change for corrected cases. Stronger file checks have measured overhead; this release does not claim a speedup or comprehensive vulnerability detection.

Prepared validation includes 85 tests, 27 maintenance-policy tests, unchanged coverage thresholds, clean-checkout command checks, package/type/CLI installation checks, the original benchmark and four pinned public-source regressions. See `docs/audit-2026-12.md` for original and finalization evidence and residual risks.

Maintainer approval for the final commit is required before merge/publication. No tag or public release has been created for this candidate.
