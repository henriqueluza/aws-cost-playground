import type { DesignDocument } from '../../../shared/lib/design';

/**
 * Um cluster ECS em EC2 sem NAT Gateway: as instâncias ficam em sub-rede privada e não alcançam
 * o serviço do ECS (o `.tf` exportado só avisa em comentário). Função pura sobre o documento:
 * não muda o custo nem o design. Retorna os ids dos blocos ECS afetados, na ordem do documento.
 */
export function ecsWithoutNat(doc: Pick<DesignDocument, 'blocks' | 'edges'>): readonly string[] {
  if (doc.blocks.some((b) => b.type === 'aws.nat-gateway')) return [];
  const ecsIds = new Set(doc.blocks.filter((b) => b.type === 'aws.ecs').map((b) => b.id));
  const withHosts = new Set(doc.edges.filter((e) => e.kind === 'runs-on').map((e) => e.source));
  return doc.blocks.filter((b) => ecsIds.has(b.id) && withHosts.has(b.id)).map((b) => b.id);
}

export const ECS_WITHOUT_NAT_MESSAGE =
  'Sem NAT Gateway, as instâncias EC2 deste cluster não alcançam o serviço do ECS. Adicione um NAT Gateway ao design.';
