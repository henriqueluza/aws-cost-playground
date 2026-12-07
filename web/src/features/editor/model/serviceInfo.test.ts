import { describe, expect, it } from 'vitest';
import contract from '../../../../../contracts/blocks.json';
import { CLIENT_NODE_ID } from '../../../shared/lib/design';
import { edgeKindsFor } from '../../pricing';
import { SERVICE_INFO, SERVICE_INFO_LIMITS, type ServiceInfo } from './serviceInfo';
import source from './serviceInfo.ts?raw';

const FIELDS = ['what', 'howToUse'] as const;
const blocks = contract.blocks;
const contractTypes = blocks.map((block) => block.type);

const infoOf = (type: string): ServiceInfo => {
  const info = Object.hasOwn(SERVICE_INFO, type)
    ? SERVICE_INFO[type as keyof typeof SERVICE_INFO]
    : undefined;
  if (info === undefined) throw new Error(`sem texto de ajuda para ${type}`);
  return info;
};

/** Cada texto com o tipo e o campo, para a mensagem de falha dizer onde está o problema. */
const texts = contractTypes.flatMap((type) =>
  FIELDS.map((field) => ({ where: `${type}.${field}`, field, text: infoOf(type)[field] })),
);

/** O nome aparece como palavra inteira: "EC2" não casa dentro de outra palavra. */
const mentions = (text: string, name: string): boolean =>
  new RegExp(
    `(?<![\\p{L}\\p{N}])${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}])`,
    'u',
  ).test(text);

/** O contrato de arestas aceita uma conexão entre os dois tipos, em algum sentido. */
const connectable = (a: string, b: string): boolean =>
  edgeKindsFor(a, b).length > 0 || edgeKindsFor(b, a).length > 0;

/** Os outros serviços do contrato citados no `howToUse` do tipo. */
const mentionedBlocks = (type: string) =>
  blocks.filter((other) => other.type !== type && mentions(infoOf(type).howToUse, other.name));

describe('textos de ajuda dos serviços', () => {
  it('cobre todo tipo do contrato e não sobra chave', () => {
    expect(contractTypes).toHaveLength(20);
    expect(Object.keys(SERVICE_INFO).sort()).toEqual([...contractTypes].sort());
  });

  it('tem os dois textos, e só eles, em todo tipo', () => {
    for (const type of contractTypes) {
      expect(Object.keys(infoOf(type)).sort(), type).toEqual([...FIELDS].sort());
    }
    for (const { where, text } of texts) expect(text.trim(), where).not.toBe('');
  });

  it('respeita o limite de tamanho de cada texto', () => {
    expect(SERVICE_INFO_LIMITS).toEqual({ what: 240, howToUse: 320 });
    for (const { where, field, text } of texts) {
      expect(text.length, where).toBeLessThanOrEqual(SERVICE_INFO_LIMITS[field]);
      expect(text.length, where).toBeGreaterThanOrEqual(40);
    }
  });

  it('é texto puro: sem HTML, entidade, marcação, quebra de linha ou caractere de controle', () => {
    for (const { where, text } of texts) {
      expect(text, where).not.toMatch(/[<>]|&[#\w]+;|[`*_[\]{}]|https?:|\p{Cc}/u);
      expect(text, where).toBe(text.trim());
      expect(text, where).not.toMatch(/ {2}/);
      expect(text, where).toMatch(/\.$/);
    }
  });

  it('não fala de preço nem de custo: sem valor, moeda, cobrança, gratuidade ou economia', () => {
    const price =
      /[$€%]|d[oó]lar|\breais\b|centavo|pre[çc]o|\bcust(?:a|am|ar|o|os)\b|cobra|\bpag(?:a|am|ue|ar|amento)s?\b|tarifa|gr[aá]tis|gratuit|de graça|barat|econ[oô]m|desconto|franquia|mais em conta/iu;
    for (const { where, text } of texts) expect(text, where).not.toMatch(price);
    for (const promise of ['Você só paga pelo uso.', 'Tem custo baixo.', 'É mais econômico.']) {
      expect(promise).toMatch(price);
    }
  });

  it('é texto fixo no código: o módulo só importa tipos, sem rede, LLM ou texto montado', () => {
    const imports = source.match(/^import\b.*$/gm) ?? [];
    for (const line of imports) expect(line).toMatch(/^import type /);
    expect(source).not.toMatch(
      /\bfetch\b|XMLHttpRequest|\bimport\s*\(|\brequire\s*\(|\bawait\b|\$\{/,
    );
  });

  // Quais campos cada modo lê: `pricing/model/blocks/dynamodb.ts` e `codepipeline.ts`.
  it('liga cada campo ao modo que o usa, no DynamoDB e no CodePipeline', () => {
    const dynamodb = SERVICE_INFO['aws.dynamodb'].howToUse;
    expect(dynamodb).toMatch(/sob demanda[^;.]*leituras por mês[^;.]*escritas por mês/i);
    expect(dynamodb).toMatch(/provisionada[^;.]*leitura provisionada[^;.]*escrita provisionada/i);
    const codepipeline = SERVICE_INFO['aws.codepipeline'].howToUse;
    expect(codepipeline).toMatch(/V1[^;.]*pipelines ativos/);
    expect(codepipeline).toMatch(/V2[^;.]*minutos de execução por mês/);
  });

  it('diz o que configurar no bloco, conforme os campos do contrato', () => {
    for (const block of blocks) {
      const howToUse = infoOf(block.type).howToUse;
      if (block.attributes.length > 0) expect(howToUse, block.type).toMatch(/\bescolha\b/i);
      if (block.usage.length > 0) expect(howToUse, block.type).toMatch(/\binforme\b/i);
      if (block.attributes.length === 0 && block.usage.length === 0) {
        expect(howToUse, block.type).toMatch(/^Não há campos para preencher/);
      } else {
        expect(howToUse, block.type).not.toMatch(/não há campos/i);
      }
    }
  });

  it('diz a que conectar, e só cita conexão que o contrato de arestas aceita', () => {
    for (const type of contractTypes) {
      const cited = mentionedBlocks(type);
      expect(infoOf(type).howToUse, type).toMatch(/\bconex(?:ão|ões)\b|\bconect/i);
      expect(cited.length, `${type} não cita outro serviço`).toBeGreaterThan(0);
      for (const other of cited) {
        expect(connectable(type, other.type), `${type} cita ${other.name}`).toBe(true);
      }
    }
  });

  it('só fala da Internet em bloco que o contrato deixa conectar a ela', () => {
    const toInternet = contractTypes.filter(
      (type) => edgeKindsFor(type, CLIENT_NODE_ID).length > 0,
    );
    expect(toInternet.length).toBeGreaterThan(0);
    for (const type of contractTypes) {
      const cites = /internet/i.test(infoOf(type).howToUse);
      if (cites) expect(toInternet, `${type} cita a Internet`).toContain(type);
    }
  });

  it('chama de única a conexão de logs só quando o contrato não aceita outra', () => {
    for (const type of contractTypes) {
      const others = contractTypes.filter((other) => other !== type && connectable(type, other));
      const onlyLogs = others.length === 1 && edgeKindsFor(type, 'aws.cloudwatch').includes('logs');
      expect(/única conexão/i.test(infoOf(type).howToUse), type).toBe(onlyLogs);
    }
  });

  it('cita o ECS sobre EC2 como o contrato modela: conexão "Executa em" e NAT Gateway', () => {
    expect(edgeKindsFor('aws.ecs', 'aws.ec2')).toContain('runs-on');
    expect(SERVICE_INFO['aws.ecs'].howToUse).toContain('"Executa em"');
    expect(mentionedBlocks('aws.ecs').map((block) => block.type)).toEqual(
      expect.arrayContaining(['aws.ec2', 'aws.nat-gateway']),
    );
  });
});
