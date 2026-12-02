# Scanner security model

Analysis reads untrusted JavaScript/TypeScript and JSON as data. It does not import the analyzed application, run its scripts or plugins, or contact a service. The compiler host resolves only sources selected during discovery; package TypeScript plugins and package-based `extends` are not loaded. This is static analysis, not a sandbox for running software.

The CLI writes only when explicitly asked to `init`, using exclusive creation. Scan reports go to stdout; shell redirection is controlled by the caller. Reports include paths and channel names and should be reviewed before sharing.

## Input boundaries

Defaults are 10,000 source files, 2 MiB per file, and 32 MiB total source bytes. Directory enumeration is capped at 100,000 entries and 128 directory levels. JSON inputs are regular files of at most 1 MiB. Include/exclude and suppression collections accept at most 1,000 entries; patterns are at most 512 characters. Explicit `--config` paths are user-selected and may be outside the scan root. Automatic tsconfig inheritance stays root-contained and has cycle/depth limits.

Source reads check canonical containment, reject symlinks/nonregular files, check the opened file identity, and bound bytes read even when the file grows. Discovery skips symbolic links and junctions. Parser nesting exhaustion produces IPC008 and an incomplete report. These protections reduce accidental or malicious resource consumption; they do **not** make arbitrary concurrent directory mutation safe. Ancestor replacement and hard links are not a portable filesystem sandbox. Scan immutable, permission-restricted copies of hostile projects, with OS CPU/memory/time limits when needed.

When discovery has already obtained a regular-file `lstat` snapshot, the reader reuses that snapshot rather than repeating `lstat`. Canonical containment, regular-file/symlink/size checks, identity comparison with the opened handle, both handle-stat checks, bounded reads, and growth/change rejection still run. An earlier snapshot also rejects replacement between discovery and open; it is not treated as authorization to read an unchecked file.

TypeScript parsing and checking can still consume substantial CPU and memory within byte limits. In-process library calls do not have a preemptive wall-clock limit. Parser recovery handles observed nesting exhaustion; it does not guarantee recovery from every engine allocation failure or stack exhaustion path.

`ScanOptions.config` is a trusted host API object. Do not construct it from executable untrusted getters/proxies. Use JSON and `validateConfig` for untrusted configuration. Source values are omitted from parse-error messages; filesystem paths may still appear in errors. Terminal text escapes control characters. JSON/SARIF consumers must escape text when rendering HTML.

## Distribution and dependencies

Runtime dependencies remain TypeScript and picomatch. They are installed separately, not bundled. Installing development tooling can execute trusted tooling; CI uses `npm ci --ignore-scripts`. The package's `prepack` compiles this repository. Ordinary installation has no package install/postinstall hook.

URLs in schema identifiers, SARIF metadata, help text, badges and documentation are not scanner network requests. Rendering the README in a browser can fetch badge images; clicking links or a consumer resolving schema URLs can also use the network. The scanner itself does neither. Socket popularity warnings are not vulnerability findings. See the repository audit report for the exact published-package URL inventory and limits of this assessment.

## Interpretation

IPC002 and IPC006 are review recommendations, not proven vulnerabilities. An observed guard is not proof of correct validation. IPC003/IPC004 describe a discovered graph; runtime registration order and mutually exclusive applications can change their meaning. IPC007/IPC008 describe uncertainty. Absence of findings is not a security certification.

References: [Electron security recommendations](https://www.electronjs.org/docs/latest/tutorial/security), [Node filesystem APIs](https://nodejs.org/docs/latest-v22.x/api/fs.html), and [TypeScript compiler API](https://github.com/microsoft/TypeScript/wiki/Using-the-Compiler-API). Project-specific hardening and benchmark components are original IPC Sentinel work.
