import { readFileSync } from 'node:fs';
import { render } from '@testing-library/react';
import { ReactFlowProvider, type NodeProps } from '@xyflow/react';
import type { ComponentType } from 'react';
import { describe, expect, it } from 'vitest';
import { designDocumentSchema } from '../../../shared/lib/design';
import { adrExampleDesign } from '../../../test/designFixtures';
import { toCanvasNodes } from '../model/canvasModel';
import { BlockNode, ClientNode } from './BlockNode';
import { SERVICE_ICONS } from './serviceIcons/serviceIcons';

const doc = designDocumentSchema.parse(adrExampleDesign);
const [client, , s3] = toCanvasNodes(doc, {}, null, new Map());

function renderNode(Node: unknown, data: unknown) {
  const Component = Node as ComponentType<Partial<NodeProps>>;
  return render(
    <ReactFlowProvider>
      <Component data={data as NodeProps['data']} />
    </ReactFlowProvider>,
  ).container;
}

describe('BlockNode', () => {
  it('mostra o ícone oficial e a categoria do contrato', () => {
    const container = renderNode(BlockNode, s3?.data);
    expect(container.querySelector('img')?.getAttribute('src')).toBe(SERVICE_ICONS['aws.s3']);
    expect(container.querySelector('[data-category="storage"]')).not.toBeNull();
  });

  it('deixa a internet neutra, sem categoria nem ícone de serviço', () => {
    const container = renderNode(ClientNode, client?.data);
    expect(container.querySelector('[data-category]')).toBeNull();
    expect(container.querySelector('img')).toBeNull();
  });

  it.each(
    'compute storage database networking integration security management devtools'.split(' '),
  )('pinta o bloco de %s com o tint e o ink dela', (category) => {
    const css = readFileSync('src/features/editor/ui/CanvasPanel.module.css', 'utf8');
    expect(css).toContain(
      `.block[data-category='${category}'] {\n  background-color: var(--cat-${category}-tint);\n  border-color: var(--cat-${category}-ink);\n}`,
    );
  });
});
