import { constants, type Stats } from 'node:fs';
import { lstat, open, realpath } from 'node:fs/promises';
import path from 'node:path';

export function inside(root: string, file: string): boolean {
  const relative = path.relative(root, file);
  return (
    relative !== '..' &&
    !relative.startsWith('..' + path.sep) &&
    !path.isAbsolute(relative)
  );
}

// Bound the actual read, not only a preceding stat. No source is evaluated.
export async function readInput(
  file: string,
  limit: number,
  root?: string,
  discovered?: Stats,
): Promise<string> {
  if (root && !inside(root, await realpath(file)))
    throw new Error('Input escapes scan root');
  // Discovery's earlier snapshot is at least as conservative for identity
  // comparison as re-statting here. All handle/containment checks still run.
  const before = discovered ?? (await lstat(file));
  if (!before.isFile() || before.isSymbolicLink() || before.size > limit)
    throw new Error('Input must be a regular file within the byte limit');
  const handle = await open(
    file,
    constants.O_RDONLY |
      (constants.O_NOFOLLOW ?? 0) |
      (constants.O_NONBLOCK ?? 0),
  );
  try {
    const stat = await handle.stat();
    if (
      !stat.isFile() ||
      stat.dev !== before.dev ||
      stat.ino !== before.ino ||
      stat.size > limit
    )
      throw new Error('Input changed during discovery');
    const chunks: Buffer[] = [];
    let bytes = 0;
    while (bytes <= limit) {
      const buffer = Buffer.alloc(
        Math.min(65536, limit + 1 - bytes, stat.size + 1 - bytes),
      );
      const { bytesRead } = await handle.read(buffer, 0, buffer.length, null);
      if (!bytesRead) break;
      bytes += bytesRead;
      if (bytes > limit || bytes > stat.size)
        throw new Error('Input grew while reading');
      chunks.push(buffer.subarray(0, bytesRead));
    }
    const after = await handle.stat();
    if (after.size !== stat.size || after.mtimeMs !== stat.mtimeMs)
      throw new Error('Input changed while reading');
    return Buffer.concat(chunks).toString('utf8');
  } finally {
    await handle.close();
  }
}
