import type { BlockCategory, BlockType } from '../../pricing';

/** Os 20 serviços do PRD (F2), nas oito categorias do DESIGN.md ("Categorias dos blocos"). */
export const SERVICE_GROUPS: ReadonlyArray<{
  category: BlockCategory;
  title: string;
  services: ReadonlyArray<{ type: BlockType; name: string }>;
}> = [
  {
    category: 'compute',
    title: 'Computação',
    services: [
      { type: 'aws.ec2', name: 'EC2' },
      { type: 'aws.ecs', name: 'ECS' },
      { type: 'aws.lambda', name: 'Lambda' },
    ],
  },
  { category: 'storage', title: 'Armazenamento', services: [{ type: 'aws.s3', name: 'S3' }] },
  {
    category: 'database',
    title: 'Banco de dados',
    services: [
      { type: 'aws.rds', name: 'RDS' },
      { type: 'aws.dynamodb', name: 'DynamoDB' },
      { type: 'aws.elasticache', name: 'ElastiCache' },
    ],
  },
  {
    category: 'networking',
    title: 'Rede',
    services: [
      { type: 'aws.route53', name: 'Route 53' },
      { type: 'aws.cloudfront', name: 'CloudFront' },
      { type: 'aws.alb', name: 'ALB' },
      { type: 'aws.nat-gateway', name: 'NAT Gateway' },
    ],
  },
  { category: 'integration', title: 'Integração', services: [{ type: 'aws.sqs', name: 'SQS' }] },
  {
    category: 'security',
    title: 'Segurança',
    services: [
      { type: 'aws.waf', name: 'WAF' },
      { type: 'aws.cognito', name: 'Cognito' },
      { type: 'aws.iam', name: 'IAM' },
      { type: 'aws.secrets-manager', name: 'Secrets Manager' },
    ],
  },
  {
    category: 'management',
    title: 'Gerenciamento',
    services: [
      { type: 'aws.cloudwatch', name: 'CloudWatch' },
      { type: 'aws.cloudtrail', name: 'CloudTrail' },
      { type: 'aws.cloudformation', name: 'CloudFormation' },
    ],
  },
  {
    category: 'devtools',
    title: 'Ferramentas de desenvolvimento',
    services: [{ type: 'aws.codepipeline', name: 'CodePipeline' }],
  },
];

export const NO_COST_NOTE =
  'IAM, CloudFormation e ECS não têm custo próprio; no ECS, o custo é o do EC2.';
