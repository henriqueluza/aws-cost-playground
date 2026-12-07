import { describe, expect, it } from 'vitest';
import { BLOCKS, EDGE_KIND_DEFINITIONS } from '../../pricing';
import { SERVICE_INFO } from '../model/serviceInfo';
import { attributeLabel, optionLabel, unitLabel, usageLabel } from './blockLabels';

describe('rótulos em pt-BR dos 20 blocos', () => {
  it('cobre os 20 blocos do contrato', () => {
    expect(BLOCKS).toHaveLength(20);
  });

  it.each(BLOCKS.map((b) => [b.type, b] as const))(
    '%s: rótulo para toda chave e opção',
    (_t, def) => {
      for (const attribute of def.attributes) {
        expect(attributeLabel(attribute.key), `atributo ${attribute.key}`).toBeTruthy();
        for (const option of attribute.options) {
          expect(optionLabel(attribute.key, option), `${attribute.key}=${option}`).toBeTruthy();
        }
      }
      for (const key of def.usage) {
        expect(usageLabel(key.key), `uso ${key.key}`).toBeTruthy();
        expect(unitLabel(key.unit), `unidade ${key.unit}`).toBeTruthy();
      }
    },
  );

  it('memória em MB com separador de milhar; chave desconhecida não tem rótulo', () => {
    expect(optionLabel('memoryMb', 10240)).toBe('10.240 MB');
    expect(optionLabel('engine', 'oracle')).toBeUndefined();
    expect(usageLabel('constructor')).toBeUndefined();
    expect(attributeLabel('toString')).toBeUndefined();
    expect(optionLabel('constructor', 'x')).toBeUndefined();
    expect(optionLabel('engine', 'constructor')).toBeUndefined();
  });
});

describe('textos de ajuda usam os rótulos do inspetor', () => {
  it.each(BLOCKS.map((b) => [b.type, b] as const))(
    '%s: `howToUse` cita todo atributo e campo de uso pelo rótulo',
    (type, def) => {
      const howToUse = SERVICE_INFO[type].howToUse.toLowerCase();
      const labels = [
        ...def.attributes.map((attribute) => attributeLabel(attribute.key)),
        ...def.usage.map((key) => usageLabel(key.key)),
      ];
      for (const label of labels) {
        expect(label).toBeTruthy();
        expect(howToUse).toContain(label?.toLowerCase() ?? '');
      }
    },
  );
});

describe('rótulos das chaves de uso das arestas', () => {
  it.each(EDGE_KIND_DEFINITIONS.map((e) => [e.kind, e] as const))('%s', (_kind, def) => {
    for (const key of def.usage) {
      expect(usageLabel(key.key), `uso ${key.key}`).toBeTruthy();
      expect(unitLabel(key.unit), `unidade ${key.unit}`).toBeTruthy();
    }
  });
});
