// Builds what the stack uploads: the backend Lambda package and the SPA.
// The SPA calls the API on its own domain (CloudFront sends /api/* to it).
import { execSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const run = (command, cwd, env = {}) =>
  execSync(command, {
    cwd: join(root, cwd),
    stdio: 'inherit',
    env: { ...process.env, ...env },
  });

run('npm run package:lambda', 'backend');
run('npm run build', 'frontend', { VITE_API_URL: '/api/v1' });
