import { App, Tags } from 'aws-cdk-lib';
import { join } from 'node:path';
import { CheckoutStack } from '../lib/checkout-stack';

const app = new App();
const root = join(__dirname, '..', '..');

const stack = new CheckoutStack(app, 'CardCheckoutStack', {
  description: 'Card checkout: SPA, API, database',
  env: {
    account: process.env.CDK_DEFAULT_ACCOUNT,
    region: process.env.CDK_DEFAULT_REGION ?? 'us-east-1',
  },
  lambdaCodePath: join(root, 'backend', '.lambda'),
  sitePath: join(root, 'frontend', 'dist'),
  fees: {
    baseFee: Number(app.node.tryGetContext('baseFee') ?? 30000),
    deliveryFee: Number(app.node.tryGetContext('deliveryFee') ?? 10000),
  },
});

Tags.of(stack).add('project', 'card-checkout');
