// Builds the folder uploaded to AWS Lambda: the compiled app plus the
// production dependencies only. Run after `nest build`.
import { execSync } from 'node:child_process';
import { cpSync, existsSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, '.lambda');

if (!existsSync(join(root, 'dist', 'lambda', 'api-handler.js'))) {
  throw new Error(
    'Run `nest build` first: dist/lambda/api-handler.js is missing',
  );
}

rmSync(out, { recursive: true, force: true });
// Type declarations and source maps are not needed at runtime, and the
// migrations glob would otherwise pick up the .d.ts files.
cpSync(join(root, 'dist'), out, {
  recursive: true,
  filter: (src) => !/\.(d\.ts|js\.map|tsbuildinfo)$/.test(src),
});
for (const file of ['package.json', 'package-lock.json']) {
  cpSync(join(root, file), join(out, file));
}
execSync('npm ci --omit=dev --ignore-scripts --no-audit --no-fund', {
  cwd: out,
  stdio: 'inherit',
});
console.log(`Lambda package ready in ${out}`);
