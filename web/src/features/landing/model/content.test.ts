import { describe, expect, it } from 'vitest';
import contract from '../../../../../contracts/blocks.json';
import { BLOCK_CATEGORIES, BLOCK_TYPES } from '../../pricing';
import { SERVICE_GROUPS } from './content';

const services = SERVICE_GROUPS.flatMap((group) => group.services.map((s) => s.type));

describe('serviços cobertos da landing', () => {
  it('são os 20 tipos do contrato, cada um uma vez só', () => {
    expect([...services].sort()).toEqual([...BLOCK_TYPES].sort());
    expect(services).toHaveLength(20);
  });

  it('os grupos são as oito categorias do contrato, nenhuma vazia', () => {
    expect(SERVICE_GROUPS.map((group) => group.category)).toEqual([...BLOCK_CATEGORIES]);
    for (const group of SERVICE_GROUPS) expect(group.services.length).toBeGreaterThan(0);
  });

  it('a categoria de cada serviço é a de contracts/blocks.json', () => {
    for (const group of SERVICE_GROUPS) {
      for (const { type } of group.services) {
        expect(contract.blocks.find((b) => b.type === type)?.category, type).toBe(group.category);
      }
    }
  });
});
