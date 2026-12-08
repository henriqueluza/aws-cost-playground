# Retrospectiva e lições aprendidas

- **Período:** 05/11/2026 (discovery) a 08/12/2026 (apresentação da v1.0).
- **Formato:** "o que funcionou / o que não funcionou / o que mudaríamos", seguido das lições e das ações. Números tirados do GitHub em 08/12/2026.

## Em números

| Indicador | Valor |
|---|---|
| Duração do desenvolvimento | 18 dias (20/11 a 08/12) |
| PRs integrados em `main` | 230 |
| Issues fechadas | 265 |
| Maior dia | 26/11, 125 PRs integrados |
| Tamanho típico de PR | `size:s` (≤ 150 linhas) |
| Testes | `web/` > 1.200, `api/` 613, `pricing/` 778, 11 e2e |
| Cobertura Python | 99% (`api/` e `pricing/`) |
| Revisões de segurança | 2 rodadas antes da produção, sem achado crítico/alto em aberto |
| Custo de hospedagem previsto | ~US$ 0,50/mês com um usuário; teto de US$ 20 |

## O que funcionou

- **Escopo fechado e escrito antes do código.** O PRD com F1–F32, a lista "fora de escopo" e a ordem de corte tiraram do caminho quase toda discussão de escopo durante o desenvolvimento.
- **Contratos primeiro.** `contracts/blocks.json`, `edges.json`, o schema do documento e o formato do catálogo saíram no incremento I1. Com eles, dezenas de agentes trabalharam em paralelo no I3 (125 PRs num dia) sem quebrar uns aos outros.
- **PRs pequenos e revisão automática obrigatória.** O orçamento `size:*` e a revisão em rodadas (`changes-requested` → `address-review` → `re-review`) mantiveram cada mudança legível e rastreável.
- **Motor de preço puro em TypeScript.** Sem React nem rede, ficou fácil de testar e os 3 cenários de referência viraram testes de unidade.
- **Segurança desde a fundação.** Identidade só pelo `sub` do JWT, saída da LLM só numérica e revalidada, CSP estrita, OIDC no CI, revisor sem shell nem token de escrita: as duas rodadas de revisão de segurança acharam pouco.
- **Falha fechada para custo.** `LLM_ENABLED=false` por padrão, quotas transacionais e cadastro fechado até a apresentação deixaram o pior caso em ~US$ 3,30/mês de LLM.
- **Modo de desenvolvimento autossuficiente.** Login e API simulados (e depois o servidor local com `moto`) garantiram o plano de contingência: dá para demonstrar tudo sem AWS.

## O que não funcionou

- **Caminho crítico fora do código.** A conta AWS nova caiu numa SCP de sandbox que bloqueia Lambda, S3 e DynamoDB. O staging "roda", mas pula a aplicação, e a produção não saiu no dia 05/12 como planejado.
- **Dependência de tarefas do autor.** Domínio, conta, créditos da Claude API e valores da Pricing Calculator ficaram em Issues `needs-human` que andaram mais devagar que o código; o teste de ±15% (#81) ficou bloqueado pelos valores de referência (#76).
- **Fila travada por labels.** Issues criadas por agentes não podem receber `agent:authorized`, e uma Issue fatiada só libera dependências quando a Issue (não o PR) fecha. Isso parou PRs aprovados até intervenção manual.
- **Checks lentos ou frágeis.** A instalação do Playwright passou do tempo do job em alguns dias; testes com relógio e timeout curto falharam sob carga (#424, #437) e precisaram de folga.
- **Falsos positivos de segurança antigos.** O gitleaks varre o intervalo da branch inteira; um falso positivo em commit intermediário obrigou a recriar branches.
- **Marca e landing no fim.** Identidade visual, ícones oficiais e landing ficaram para o I6 (07/12), o que concentrou 37 PRs na véspera.

## O que mudaríamos

1. **Abrir a conta AWS e o caso de suporte no dia 1**, antes do discovery terminar, e ter um plano B de conta (organização existente ou outra região de testes).
2. **Pedir os valores da Pricing Calculator junto com o PRD**, para o teste de precisão nascer pronto.
3. **Marca e landing no I1**, junto com o sistema visual, para não disputar a última semana com correções.
4. **Ambiente reproduzível desde o esqueleto**: o Dev Container e o compose só chegaram na v1.0.
5. **Orçamento de tempo dos checks**: medir e cachear o Playwright desde o começo.

## Lições aprendidas

| # | Lição | Evidência | Ação |
|---|---|---|---|
| L1 | Em projeto com agentes, o gargalo é **decisão humana e integração**, não escrita de código | 125 PRs num dia × produção parada pela conta AWS | Listar as tarefas do autor como caminho crítico desde o PRD |
| L2 | **Contrato versionado entre front e back** paga o próprio custo no primeiro dia de paralelismo | `contracts/` lido pelo `web/` e pela `api/`, com exemplos compartilhados (#420) | Manter contratos como primeira Issue de todo projeto |
| L3 | **Saída de LLM é entrada hostil** | Revalidação monta o resultado do zero; só números, ids e enums chegam à tela | Padrão da casa para toda integração com LLM |
| L4 | **Falha fechada** é mais barata que monitoramento | Flag desligada por padrão, quotas transacionais, cadastro fechado | Todo recurso que gera custo nasce desligado |
| L5 | **PR pequeno** facilita revisão por humano e por agente | 230 PRs, quase todos `xs`/`s` | Manter o limite e fatiar cedo |
| L6 | **Teste dependente de relógio ou de tempo** quebra sob carga do CI | #424, #437 | Injetar relógio e evitar timeout apertado |
| L7 | **Ambiente de desenvolvimento sem nuvem** é o plano de contingência | Demonstração inteira roda local | Exigir modo simulado no esqueleto |
| L8 | **Documentar processo durante, não no fim** | Handoffs por Issue salvaram o contexto; os documentos de processo só foram consolidados na v1.0 | Registrar go/no-go ao fim de cada incremento |

## Ações para a próxima versão

| Ação | Dono | Issue |
|---|---|---|
| Liberar a conta AWS e publicar a produção | Autor | #77, #80 |
| Configurar os guardrails de custo na conta | Autor | #78 |
| Valores da Pricing Calculator e teste de ±15% | Autor + agentes | #76, #81 |
| Decidir a janela do token após exclusão de conta | Autor | #284 |
| Decidir o custo de leitura da partição de designs | Autor | #277 |
| Exclusão de conta sem devolver a quota diária | Autor | #369 |
| Abrir o cadastro depois da apresentação | Autor | (nova) |
