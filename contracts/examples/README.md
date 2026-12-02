# Exemplos de contrato

`design/valid/` e `design/invalid/`: documentos crus do design (o JSON que o `designDocumentSchema` recebe).

- Um arquivo = um caso, em JSON compacto. Cada inválido parte de um documento válido mínimo e quebra uma regra só; o nome em kebab-case diz qual.
- Fonte da verdade: o schema zod em `web/src/shared/lib/design/designDocument.ts`.
- Lidos pelos dois lados, que precisam dar o mesmo veredito: `web/src/shared/lib/design/designExamples.test.ts` e `api/tests/test_design_document.py`.
- Limites grandes (101 blocos, 401 arestas, 2.001 caracteres, 100 KB) não têm arquivo: cada teste os gera.
- Casos de borda do parser também têm arquivo, porque é onde zod e Pydantic divergem por padrão: chave repetida (vale a última), `1.0` como inteiro, inteiro acima de 64 bits, `-0`, `1e400`, `"__proto__"`, texto em pontos de código. Divergência nova entre os lados vira exemplo aqui antes da correção.
- `NaN`, `Infinity` e substituto UTF-16 solto não têm arquivo: o primeiro par não é JSON e o último é a única divergência de veredito aceita (ver `api/README.md`).

## `blocks/` e `edges/`

`blocks/{valid,invalid}/` e `edges/{valid,invalid}/`: arquivos crus que `blocksFileSchema` e `edgesFileSchema` (zod, `web/src/features/pricing/model/blockContract.ts`) e `BlocksFile` e `EdgesFile` (Pydantic, `api/app/contracts.py`) recebem, um caso por arquivo.

- Cada arquivo quebra uma regra só. `blocks/` usa um arquivo só com o bloco `aws.lambda` (o leitor aceita de 0 a 20 blocos); `edges/` parte do `edges.json` real.
- `at-limits.json` (válido) está no teto de cada regra: 32 atributos, 32 chaves de uso, 32 pares, textos de 40 caracteres.
- Lidos por `web/src/features/pricing/model/contractExamples.test.ts` e `api/tests/test_contracts.py`, com o mesmo veredito por arquivo.
- Não viram arquivo: arquivo ausente ou cortado, e o teste que prova que `options: []` é recusada só pelo `min_length`.
