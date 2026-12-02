// Offline inventory of an already unpacked package; never import its code.
import { readdir, readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
const root = path.resolve(process.argv[2]);
const output = path.resolve(
  process.argv[3] ?? '.bench/distribution-audit.json',
);
const urls = [];
const files = [];
async function walk(dir) {
  for (const entry of (await readdir(dir, { withFileTypes: true })).sort(
    (a, b) => a.name.localeCompare(b.name),
  )) {
    const file = path.join(dir, entry.name);
    const rel = path.relative(root, file).replaceAll('\\', '/');
    if (entry.isDirectory()) {
      await walk(file);
      continue;
    }
    if (!entry.isFile()) throw Error('Nonregular package member');
    const data = await readFile(file);
    files.push({
      file: rel,
      bytes: data.length,
      sha256: createHash('sha256').update(data).digest('hex'),
    });
    const text = data.toString('utf8');
    for (const [i, line] of text.split('\n').entries())
      for (const match of line.matchAll(
        /https?:\/\/[^\s"'<>\\`]+|\b(?:\d{1,3}\.){3}\d{1,3}\b/g,
      )) {
        const url = match[0].replace(/[),.;]+$/, '');
        const purpose = rel.endsWith('.map')
          ? 'source-map copy'
          : rel.startsWith('dist/')
            ? 'report metadata or source literal'
            : rel === 'package.json'
              ? 'package metadata'
              : 'documentation or schema';
        urls.push({
          file: rel,
          line: i + 1,
          value: url,
          purpose,
          inTarball: true,
          reachableDuringNormalScan: [
            'dist/formatters.js',
            'dist/rules.js',
          ].includes(rel),
          initiatesRequest: false,
        });
      }
  }
}
await walk(root);
await mkdir(path.dirname(output), { recursive: true });
await writeFile(
  output,
  JSON.stringify(
    {
      package: JSON.parse(
        await readFile(path.join(root, 'package.json'), 'utf8'),
      ).version,
      files,
      urls,
    },
    null,
    2,
  ) + '\n',
);
console.log(
  JSON.stringify(
    {
      files: files.length,
      unpackedBytes: files.reduce((s, f) => s + f.bytes, 0),
      urlOccurrences: urls.length,
      uniqueValues: [...new Set(urls.map((u) => u.value))],
    },
    null,
    2,
  ),
);
