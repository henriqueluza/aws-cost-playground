/** Documento legal como dado: o texto mora no repositório e a UI o renderiza como texto, nunca como HTML. */

export type LegalBlock =
  | { kind: 'p'; text: string }
  | { kind: 'ul'; items: string[] }
  /** Lista de definições: um termo em destaque seguido da sua explicação. */
  | { kind: 'dl'; items: { term: string; text: string }[] };

export type LegalSection = {
  /** Âncora estável (`#id`); só minúsculas, números e hífen. */
  id: string;
  heading: string;
  blocks: LegalBlock[];
};

export type LegalDocument = {
  title: string;
  /** Início da vigência, em ISO (`AAAA-MM-DD`); a UI o mostra como `DD/MM/AAAA`. */
  effective: string;
  /** Parágrafo de apresentação sob o título. */
  lead: string;
  /** Vazio = sem índice nem seções (texto ainda em finalização). */
  sections: LegalSection[];
};
