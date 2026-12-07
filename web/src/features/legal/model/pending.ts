import type { LegalDocument } from './document';

/** Documento mínimo, até o texto completo entrar (Issues #517 e #518). */
export const pendingDocument = (title: string): LegalDocument => ({
  title,
  effective: '2026-12-08', // apresentação do produto
  lead: 'O texto completo deste documento está sendo finalizado e será publicado nesta página.',
  sections: [],
});
