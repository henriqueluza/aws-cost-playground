import { describe, expect, it } from 'vitest';
import { adrExampleDesign } from '../../../test/designFixtures';
import type { DesignDocument } from '../../../shared/lib/design';
import { ecsWithoutNat } from './ecsNatWarning';

const base = structuredClone(adrExampleDesign) as unknown as DesignDocument;
const usage = { source: 'default', values: {} } as unknown as DesignDocument['blocks'][0]['usage'];
const blk = (id: string, type: string) =>
  ({
    id,
    type,
    label: id,
    attributes: {},
    usage,
    overrides: {},
  }) as unknown as DesignDocument['blocks'][0];
const edge = (id: string, source: string, target: string, kind: string) =>
  ({ id, source, target, kind, usage, overrides: {} }) as unknown as DesignDocument['edges'][0];
const doc = (blocks: DesignDocument['blocks'], edges: DesignDocument['edges']) => ({
  ...base,
  blocks,
  edges,
});

describe('ecsWithoutNat', () => {
  const ecs = blk('blk_ecs', 'aws.ecs');
  const ec2 = blk('blk_ec2', 'aws.ec2');
  const nat = blk('blk_nat', 'aws.nat-gateway');
  const runsOn = edge('edg_1', 'blk_ecs', 'blk_ec2', 'runs-on');

  it('ECS com runs-on e sem NAT: devolve o id do ECS', () => {
    expect(ecsWithoutNat(doc([ecs, ec2], [runsOn]))).toEqual(['blk_ecs']);
  });
  it('com NAT Gateway no design: sem aviso', () => {
    expect(ecsWithoutNat(doc([ecs, ec2, nat], [runsOn]))).toEqual([]);
  });
  it('ECS sem aresta runs-on: sem aviso', () => {
    expect(ecsWithoutNat(doc([ecs, ec2], []))).toEqual([]);
  });
  it('aresta de outro tipo não conta', () => {
    expect(ecsWithoutNat(doc([ecs, ec2], [edge('edg_1', 'blk_ecs', 'blk_ec2', 'data')]))).toEqual(
      [],
    );
  });
  it('sem ECS: sem aviso', () => {
    expect(ecsWithoutNat(doc([ec2], []))).toEqual([]);
  });
  it('não altera o documento', () => {
    const d = doc([ecs, ec2], [runsOn]);
    const before = JSON.stringify(d);
    ecsWithoutNat(d);
    expect(JSON.stringify(d)).toBe(before);
  });
});
