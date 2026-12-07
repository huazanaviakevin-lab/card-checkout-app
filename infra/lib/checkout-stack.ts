import {
  CfnOutput,
  Duration,
  Fn,
  RemovalPolicy,
  Stack,
  type StackProps,
} from 'aws-cdk-lib';
import * as apigw from 'aws-cdk-lib/aws-apigatewayv2';
import { HttpLambdaIntegration } from 'aws-cdk-lib/aws-apigatewayv2-integrations';
import * as cloudfront from 'aws-cdk-lib/aws-cloudfront';
import * as origins from 'aws-cdk-lib/aws-cloudfront-origins';
import * as ec2 from 'aws-cdk-lib/aws-ec2';
import * as iam from 'aws-cdk-lib/aws-iam';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as logs from 'aws-cdk-lib/aws-logs';
import * as rds from 'aws-cdk-lib/aws-rds';
import * as s3 from 'aws-cdk-lib/aws-s3';
import * as s3deploy from 'aws-cdk-lib/aws-s3-deployment';
import * as ssm from 'aws-cdk-lib/aws-ssm';
import * as triggers from 'aws-cdk-lib/triggers';
import type { Construct } from 'constructs';

/** Where the payment provider settings live in SSM Parameter Store. */
export const PAYMENT_PARAMETERS_PATH = '/card-checkout/payment/';

export interface CheckoutStackProps extends StackProps {
  /** Folder made by `npm run package:lambda` in the backend. */
  lambdaCodePath: string;
  /** Folder made by the frontend build (`dist`). */
  sitePath: string;
  fees: { baseFee: number; deliveryFee: number };
}

/**
 * The whole app in one stack:
 * CloudFront serves the SPA from a private S3 bucket and sends `/api/*` to
 * API Gateway → Lambda (NestJS), which talks to RDS PostgreSQL over SSL.
 *
 * The database has a public endpoint (no NAT Gateway, to stay in the free
 * tier): it only accepts SSL connections and a generated password kept in
 * Secrets Manager. A production setup would keep it in private subnets.
 */
export class CheckoutStack extends Stack {
  constructor(scope: Construct, id: string, props: CheckoutStackProps) {
    super(scope, id, props);

    // --- Network: public subnets only, so no NAT Gateway is needed --------
    const vpc = new ec2.Vpc(this, 'Vpc', {
      maxAzs: 2,
      natGateways: 0,
      subnetConfiguration: [
        { name: 'public', subnetType: ec2.SubnetType.PUBLIC, cidrMask: 24 },
      ],
    });

    const databaseSecurityGroup = new ec2.SecurityGroup(
      this,
      'DatabaseSecurityGroup',
      {
        vpc,
        description: 'PostgreSQL, SSL only (Lambda runs outside the VPC)',
        allowAllOutbound: false,
      },
    );
    databaseSecurityGroup.addIngressRule(
      ec2.Peer.anyIpv4(),
      ec2.Port.tcp(5432),
      'PostgreSQL from Lambda; SSL and password required',
    );

    // --- Database ----------------------------------------------------------
    const engine = rds.DatabaseInstanceEngine.postgres({
      version: rds.PostgresEngineVersion.VER_16,
    });
    const database = new rds.DatabaseInstance(this, 'Database', {
      engine,
      instanceType: ec2.InstanceType.of(
        ec2.InstanceClass.T4G,
        ec2.InstanceSize.MICRO,
      ),
      vpc,
      vpcSubnets: { subnetType: ec2.SubnetType.PUBLIC },
      publiclyAccessible: true,
      securityGroups: [databaseSecurityGroup],
      credentials: rds.Credentials.fromGeneratedSecret('checkout'),
      databaseName: 'checkout',
      parameterGroup: new rds.ParameterGroup(this, 'DatabaseParameters', {
        engine,
        parameters: { 'rds.force_ssl': '1' },
      }),
      allocatedStorage: 20,
      storageType: rds.StorageType.GP2,
      storageEncrypted: true,
      multiAz: false,
      backupRetention: Duration.days(1),
      deletionProtection: false,
      removalPolicy: RemovalPolicy.DESTROY,
    });
    const databaseSecret = database.secret!;

    // --- Lambda functions (same package, two handlers) --------------------
    const code = lambda.Code.fromAsset(props.lambdaCodePath);
    const environment = {
      NODE_ENV: 'production',
      DB_SECRET_ARN: databaseSecret.secretArn,
      DB_SSL: 'true',
      DB_POOL_MAX: '2',
      // Trust the RDS certificates so SSL verifies the server.
      NODE_EXTRA_CA_CERTS: '/var/runtime/ca-cert.pem',
      PAYMENT_PARAMETERS_PATH,
      CHECKOUT_BASE_FEE: String(props.fees.baseFee),
      CHECKOUT_DELIVERY_FEE: String(props.fees.deliveryFee),
    };
    // IAM compares the path as requested, with or without the last slash.
    const pathName = PAYMENT_PARAMETERS_PATH.replace(/^\/|\/$/g, '');
    const readPaymentParameters = new iam.PolicyStatement({
      actions: ['ssm:GetParametersByPath'],
      resources: [pathName, `${pathName}/`].map((resourceName) =>
        this.formatArn({ service: 'ssm', resource: 'parameter', resourceName }),
      ),
    });

    const apiFunction = new lambda.Function(this, 'ApiFunction', {
      description: 'Checkout API (NestJS)',
      runtime: lambda.Runtime.NODEJS_22_X,
      architecture: lambda.Architecture.ARM_64,
      handler: 'lambda/api-handler.handler',
      code,
      memorySize: 1024,
      timeout: Duration.seconds(29),
      environment,
      logGroup: new logs.LogGroup(this, 'ApiLogs', {
        retention: logs.RetentionDays.ONE_MONTH,
        removalPolicy: RemovalPolicy.DESTROY,
      }),
    });

    const migrateFunction = new triggers.TriggerFunction(
      this,
      'MigrateFunction',
      {
        description: 'Runs the migrations and the product seed after deploy',
        runtime: lambda.Runtime.NODEJS_22_X,
        architecture: lambda.Architecture.ARM_64,
        handler: 'lambda/migrate-handler.handler',
        code,
        memorySize: 512,
        timeout: Duration.minutes(5),
        environment,
        executeAfter: [database],
        logGroup: new logs.LogGroup(this, 'MigrateLogs', {
          retention: logs.RetentionDays.ONE_MONTH,
          removalPolicy: RemovalPolicy.DESTROY,
        }),
      },
    );

    for (const fn of [apiFunction, migrateFunction]) {
      databaseSecret.grantRead(fn);
      fn.addToRolePolicy(readPaymentParameters);
    }

    // --- API Gateway (HTTP API) --------------------------------------------
    const api = new apigw.HttpApi(this, 'Api', {
      description: 'Checkout API',
      defaultIntegration: new HttpLambdaIntegration(
        'ApiIntegration',
        apiFunction,
      ),
    });
    const stage = api.defaultStage!.node.defaultChild as apigw.CfnStage;
    stage.defaultRouteSettings = {
      throttlingRateLimit: 20,
      throttlingBurstLimit: 40,
    };

    // --- Frontend: private bucket behind CloudFront ------------------------
    const siteBucket = new s3.Bucket(this, 'SiteBucket', {
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      encryption: s3.BucketEncryption.S3_MANAGED,
      enforceSSL: true,
      removalPolicy: RemovalPolicy.DESTROY,
      autoDeleteObjects: true,
    });

    // The browser sends the card to the payment provider to get a token,
    // so the CSP allows that host. Its URL lives in SSM, not in the code.
    const paymentApiUrl = ssm.StringParameter.valueForStringParameter(
      this,
      `${PAYMENT_PARAMETERS_PATH}api-url`,
    );
    const paymentHost = Fn.select(2, Fn.split('/', paymentApiUrl));
    const contentSecurityPolicy = Fn.join('', [
      "default-src 'self'; script-src 'self'; style-src 'self'; ",
      "img-src 'self' data:; font-src 'self'; connect-src 'self' https://",
      paymentHost,
      "; object-src 'none'; base-uri 'self'; form-action 'self'; ",
      "frame-ancestors 'none'; upgrade-insecure-requests",
    ]);

    const securityHeaders = new cloudfront.ResponseHeadersPolicy(
      this,
      'SecurityHeaders',
      {
        comment: 'OWASP security headers for the SPA',
        securityHeadersBehavior: {
          contentSecurityPolicy: {
            contentSecurityPolicy,
            override: true,
          },
          strictTransportSecurity: {
            accessControlMaxAge: Duration.days(730),
            includeSubdomains: true,
            preload: true,
            override: true,
          },
          contentTypeOptions: { override: true },
          frameOptions: {
            frameOption: cloudfront.HeadersFrameOption.DENY,
            override: true,
          },
          referrerPolicy: {
            referrerPolicy:
              cloudfront.HeadersReferrerPolicy.STRICT_ORIGIN_WHEN_CROSS_ORIGIN,
            override: true,
          },
        },
        customHeadersBehavior: {
          customHeaders: [
            {
              header: 'Permissions-Policy',
              value: 'camera=(), microphone=(), geolocation=(), payment=()',
              override: true,
            },
          ],
        },
      },
    );

    // Caches only what the API marks with Cache-Control (product images).
    // The managed "UseOriginCacheControlHeaders" policies put Host in the
    // cache key, which forwards it and makes API Gateway answer 403.
    const apiCachePolicy = new cloudfront.CachePolicy(this, 'ApiCachePolicy', {
      comment: 'API: origin Cache-Control, no Host header',
      defaultTtl: Duration.seconds(0),
      minTtl: Duration.seconds(0),
      maxTtl: Duration.days(365),
      queryStringBehavior: cloudfront.CacheQueryStringBehavior.all(),
      headerBehavior: cloudfront.CacheHeaderBehavior.none(),
      cookieBehavior: cloudfront.CacheCookieBehavior.none(),
      enableAcceptEncodingGzip: true,
      enableAcceptEncodingBrotli: true,
    });

    const apiOrigin = new origins.HttpOrigin(
      `${api.apiId}.execute-api.${this.region}.${this.urlSuffix}`,
      {
        protocolPolicy: cloudfront.OriginProtocolPolicy.HTTPS_ONLY,
        readTimeout: Duration.seconds(30),
      },
    );

    const distribution = new cloudfront.Distribution(this, 'Distribution', {
      comment: 'Checkout SPA and API',
      defaultRootObject: 'index.html',
      httpVersion: cloudfront.HttpVersion.HTTP2_AND_3,
      priceClass: cloudfront.PriceClass.PRICE_CLASS_100,
      defaultBehavior: {
        origin: origins.S3BucketOrigin.withOriginAccessControl(siteBucket),
        viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
        cachePolicy: cloudfront.CachePolicy.CACHING_OPTIMIZED,
        responseHeadersPolicy: securityHeaders,
        compress: true,
      },
      additionalBehaviors: {
        // Same origin for the SPA and the API: no CORS needed in the browser.
        '/api/*': {
          origin: apiOrigin,
          viewerProtocolPolicy:
            cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
          allowedMethods: cloudfront.AllowedMethods.ALLOW_ALL,
          // Only what the API marks as cacheable (product images) is cached.
          cachePolicy: apiCachePolicy,
          originRequestPolicy:
            cloudfront.OriginRequestPolicy.ALL_VIEWER_EXCEPT_HOST_HEADER,
          compress: true,
        },
      },
    });

    // Hashed assets are cached for a year; index.html is always revalidated.
    const assets = new s3deploy.BucketDeployment(this, 'DeploySiteAssets', {
      sources: [s3deploy.Source.asset(props.sitePath)],
      destinationBucket: siteBucket,
      exclude: ['index.html', 'favicon.svg'],
      cacheControl: [
        s3deploy.CacheControl.setPublic(),
        s3deploy.CacheControl.maxAge(Duration.days(365)),
        s3deploy.CacheControl.immutable(),
      ],
    });
    const entry = new s3deploy.BucketDeployment(this, 'DeploySiteEntry', {
      sources: [s3deploy.Source.asset(props.sitePath)],
      destinationBucket: siteBucket,
      exclude: ['*'],
      include: ['index.html', 'favicon.svg'],
      prune: false,
      cacheControl: [s3deploy.CacheControl.noCache()],
      distribution,
      distributionPaths: ['/*'],
    });
    entry.node.addDependency(assets);

    // --- Outputs -----------------------------------------------------------
    const siteUrl = `https://${distribution.distributionDomainName}`;
    new CfnOutput(this, 'SiteUrl', { value: siteUrl });
    new CfnOutput(this, 'SwaggerUrl', { value: `${siteUrl}/api/docs` });
    new CfnOutput(this, 'ApiGatewayUrl', { value: api.apiEndpoint });
    new CfnOutput(this, 'DatabaseEndpoint', {
      value: database.dbInstanceEndpointAddress,
    });
  }
}
