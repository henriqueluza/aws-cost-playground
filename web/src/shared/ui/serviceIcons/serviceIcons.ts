import lambda from './lambda.svg';
import s3 from './s3.svg';
import sqs from './sqs.svg';
import dynamodb from './dynamodb.svg';
import ec2 from './ec2.svg';
import rds from './rds.svg';
import elasticache from './elasticache.svg';
import cloudfront from './cloudfront.svg';
import alb from './alb.svg';
import cloudwatch from './cloudwatch.svg';
import natGateway from './nat-gateway.svg';
import waf from './waf.svg';
import cognito from './cognito.svg';
import secretsManager from './secrets-manager.svg';
import cloudtrail from './cloudtrail.svg';
import route53 from './route53.svg';
import codepipeline from './codepipeline.svg';
import iam from './iam.svg';
import cloudformation from './cloudformation.svg';
import ecs from './ecs.svg';

/**
 * Ícone oficial de cada serviço (AWS Architecture Icons; origem em `origin.json`). As chaves são
 * os tipos de bloco do contrato; `shared` não importa `pricing`, então quem confere os 20 é
 * `serviceIcons.test.ts`, no lugar da checagem de completude do compilador.
 */
export const SERVICE_ICONS = {
  'aws.lambda': lambda,
  'aws.s3': s3,
  'aws.sqs': sqs,
  'aws.dynamodb': dynamodb,
  'aws.ec2': ec2,
  'aws.rds': rds,
  'aws.elasticache': elasticache,
  'aws.cloudfront': cloudfront,
  'aws.alb': alb,
  'aws.cloudwatch': cloudwatch,
  'aws.nat-gateway': natGateway,
  'aws.waf': waf,
  'aws.cognito': cognito,
  'aws.secrets-manager': secretsManager,
  'aws.cloudtrail': cloudtrail,
  'aws.route53': route53,
  'aws.codepipeline': codepipeline,
  'aws.iam': iam,
  'aws.cloudformation': cloudformation,
  'aws.ecs': ecs,
} as const satisfies Readonly<Record<string, string>>;
