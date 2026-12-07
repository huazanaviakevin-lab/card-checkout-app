import { App } from 'aws-cdk-lib';
import { Match, Template } from 'aws-cdk-lib/assertions';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { CheckoutStack, PAYMENT_PARAMETERS_PATH } from '../lib/checkout-stack';

const folderWith = (file: string) => {
  const dir = mkdtempSync(join(tmpdir(), 'checkout-'));
  writeFileSync(join(dir, file), 'x');
  return dir;
};

const template = Template.fromStack(
  new CheckoutStack(new App(), 'TestStack', {
    env: { account: '123456789012', region: 'us-east-1' },
    lambdaCodePath: folderWith('index.js'),
    sitePath: folderWith('index.html'),
    fees: { baseFee: 30000, deliveryFee: 10000 },
  }),
);

describe('CheckoutStack', () => {
  it('creates a small encrypted PostgreSQL 16 that only accepts SSL', () => {
    template.hasResourceProperties('AWS::RDS::DBInstance', {
      Engine: 'postgres',
      EngineVersion: Match.stringLikeRegexp('^16'),
      DBInstanceClass: 'db.t4g.micro',
      AllocatedStorage: '20',
      StorageEncrypted: true,
      PubliclyAccessible: true,
      MultiAZ: false,
    });
    template.hasResourceProperties('AWS::RDS::DBParameterGroup', {
      Parameters: { 'rds.force_ssl': '1' },
    });
  });

  it('keeps the database password in Secrets Manager, not in the template', () => {
    template.resourceCountIs('AWS::SecretsManager::Secret', 1);
    template.hasResourceProperties('AWS::SecretsManager::Secret', {
      GenerateSecretString: Match.objectLike({
        SecretStringTemplate: '{"username":"checkout"}',
      }),
    });
  });

  it('uses no NAT Gateway', () => {
    template.resourceCountIs('AWS::EC2::NatGateway', 0);
  });

  it('gives the functions references to the secrets, never their values', () => {
    const functions = template.findResources('AWS::Lambda::Function', {
      Properties: { Handler: Match.stringLikeRegexp('^lambda/') },
    });
    const handlers = Object.values(functions).map(
      (fn) => (fn as { Properties: { Handler: string } }).Properties.Handler,
    );
    expect(handlers.sort()).toEqual([
      'lambda/api-handler.handler',
      'lambda/migrate-handler.handler',
    ]);

    for (const fn of Object.values(functions)) {
      const { Variables } = (
        fn as {
          Properties: { Environment: { Variables: Record<string, unknown> } };
        }
      ).Properties.Environment;
      expect(Variables).toMatchObject({
        NODE_ENV: 'production',
        DB_SSL: 'true',
        DB_POOL_MAX: '2',
        NODE_EXTRA_CA_CERTS: '/var/runtime/ca-cert.pem',
        PAYMENT_PARAMETERS_PATH,
        CHECKOUT_BASE_FEE: '30000',
        CHECKOUT_DELIVERY_FEE: '10000',
      });
      expect(Variables.DB_SECRET_ARN).toEqual({ Ref: expect.any(String) });
      expect(Object.keys(Variables)).not.toEqual(
        expect.arrayContaining(['DB_PASSWORD', 'PAYMENT_PRIVATE_KEY']),
      );
    }
  });

  it('lets the functions read only the payment parameters path', () => {
    template.hasResourceProperties('AWS::IAM::Policy', {
      PolicyDocument: {
        Statement: Match.arrayWith([
          Match.objectLike({
            Action: 'ssm:GetParametersByPath',
            Resource: [
              Match.objectLike({
                'Fn::Join': Match.arrayWith([
                  Match.arrayWith([
                    Match.stringLikeRegexp(':parameter/card-checkout/payment$'),
                  ]),
                ]),
              }),
              Match.objectLike({
                'Fn::Join': Match.arrayWith([
                  Match.arrayWith([
                    Match.stringLikeRegexp(
                      ':parameter/card-checkout/payment/$',
                    ),
                  ]),
                ]),
              }),
            ],
          }),
        ]),
      },
    });
  });

  it('runs the migrations after the database exists', () => {
    template.hasResource('Custom::Trigger', {
      DependsOn: Match.arrayWith([Match.stringLikeRegexp('^Database')]),
    });
  });

  it('throttles the API', () => {
    template.hasResourceProperties('AWS::ApiGatewayV2::Stage', {
      StageName: '$default',
      DefaultRouteSettings: {
        ThrottlingRateLimit: 20,
        ThrottlingBurstLimit: 40,
      },
    });
  });

  it('serves the SPA over HTTPS and sends /api/* to the API', () => {
    template.hasResourceProperties('AWS::CloudFront::Distribution', {
      DistributionConfig: Match.objectLike({
        DefaultRootObject: 'index.html',
        DefaultCacheBehavior: Match.objectLike({
          ViewerProtocolPolicy: 'redirect-to-https',
        }),
        CacheBehaviors: [
          Match.objectLike({
            PathPattern: '/api/*',
            ViewerProtocolPolicy: 'redirect-to-https',
            AllowedMethods: Match.arrayWith(['PATCH', 'POST']),
          }),
        ],
      }),
    });
  });

  it('keeps the site bucket private and HTTPS only', () => {
    template.hasResourceProperties('AWS::S3::Bucket', {
      PublicAccessBlockConfiguration: {
        BlockPublicAcls: true,
        BlockPublicPolicy: true,
        IgnorePublicAcls: true,
        RestrictPublicBuckets: true,
      },
    });
    template.hasResourceProperties('AWS::S3::BucketPolicy', {
      PolicyDocument: {
        Statement: Match.arrayWith([
          Match.objectLike({
            Effect: 'Deny',
            Condition: { Bool: { 'aws:SecureTransport': 'false' } },
          }),
        ]),
      },
    });
  });

  it('never forwards the viewer Host header to API Gateway', () => {
    template.hasResourceProperties('AWS::CloudFront::CachePolicy', {
      CachePolicyConfig: Match.objectLike({
        DefaultTTL: 0,
        ParametersInCacheKeyAndForwardedToOrigin: Match.objectLike({
          HeadersConfig: { HeaderBehavior: 'none' },
          QueryStringsConfig: { QueryStringBehavior: 'all' },
        }),
      }),
    });
  });

  it('adds the security headers to the SPA', () => {
    template.hasResourceProperties('AWS::CloudFront::ResponseHeadersPolicy', {
      ResponseHeadersPolicyConfig: Match.objectLike({
        SecurityHeadersConfig: Match.objectLike({
          StrictTransportSecurity: Match.objectLike({
            AccessControlMaxAgeSec: 63072000,
            IncludeSubdomains: true,
          }),
          FrameOptions: { FrameOption: 'DENY', Override: true },
          ContentTypeOptions: { Override: true },
          ContentSecurityPolicy: Match.objectLike({ Override: true }),
        }),
      }),
    });
  });
});
