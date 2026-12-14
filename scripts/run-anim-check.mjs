import esbuild from 'esbuild';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const tempDir = mkdtempSync(join(tmpdir(), 'mockstage-check-'));
const outfile = join(tempDir, 'selfCheck.mjs');

try {
  await esbuild.build({
    entryPoints: ['src/studio/animation/selfCheck.ts'],
    bundle: true,
    platform: 'node',
    format: 'esm',
    outfile,
  });

  const stdout = execFileSync(process.execPath, [outfile], { encoding: 'utf8' });
  process.stdout.write(stdout);
} catch (err) {
  console.error(err);
  process.exitCode = 1;
} finally {
  try {
    rmSync(tempDir, { recursive: true, force: true });
  } catch {
    // ignore cleanup error
  }
}
