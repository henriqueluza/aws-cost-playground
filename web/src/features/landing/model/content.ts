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

export const STEPS: ReadonlyArray<{ title: string; text: string }> = [
  { title: 'Abra o template', text: 'O template de 20 blocos já vem calculado.' },
  {
    title: 'Troque o desenho',
    text: 'Mude blocos, atributos e conexões; o preço recalcula na hora.',
  },
  {
    title: 'Descreva a carga',
    text: 'Escreva o uso em português. Precisa de conta e há limite diário: até 5 estimativas por pessoa, dentro de um total do serviço.',
  },
  {
    title: 'Exporte ou compare',
    text: 'Gere o Terraform ou compare dois designs. Salvar na conta pede login.',
  },
];

/** Texto fixo do DESIGN.md, "Ícones oficiais da AWS e aviso de não afiliação". */
export const NOT_AFFILIATED =
  'Cost Playground for AWS é um projeto independente: não é afiliado, patrocinado nem endossado pela Amazon Web Services. Amazon Web Services, AWS e os nomes e ícones dos serviços são marcas da Amazon.com, Inc. ou de suas afiliadas.';
