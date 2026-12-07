// Copies the payment provider settings from backend/.env to SSM Parameter
// Store, where the Lambda functions read them. The keys are never printed.
// Run it yourself with the AWS CLI configured: npm run payment-params
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const PATH = '/card-checkout/payment/';
const PARAMETERS = [
  { env: 'PAYMENT_API_URL', name: 'api-url', type: 'String' },
  { env: 'PAYMENT_PUBLIC_KEY', name: 'public-key', type: 'String' },
  { env: 'PAYMENT_PRIVATE_KEY', name: 'private-key', type: 'SecureString' },
  { env: 'PAYMENT_INTEGRITY_KEY', name: 'integrity-key', type: 'SecureString' },
];

const envFile = join(
  dirname(fileURLToPath(import.meta.url)),
  '..',
  '..',
  'backend',
  '.env',
);
const values = Object.fromEntries(
  readFileSync(envFile, 'utf8')
    .split(/\r?\n/)
    .map((line) => line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/))
    .filter(Boolean)
    .map(([, key, value]) => [key, value.replace(/^(['"])(.*)\1$/, '$2')]),
);

for (const { env, name, type } of PARAMETERS) {
  const value = values[env];
  if (!value) {
    console.error(`Missing ${env} in backend/.env`);
    process.exit(1);
  }
  execFileSync(
    'aws',
    [
      'ssm',
      'put-parameter',
      '--name',
      `${PATH}${name}`,
      '--type',
      type,
      '--value',
      value,
      '--overwrite',
      '--no-cli-pager',
    ],
    { stdio: ['ignore', 'ignore', 'inherit'] },
  );
  console.log(`Saved ${PATH}${name} (${type})`);
}
