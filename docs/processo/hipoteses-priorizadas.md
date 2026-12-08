# Hipóteses priorizadas

- **Status:** consolidado em 08/12/2026, a partir do [discovery](../discovery/aws-cost-playground.md) (05 e 09/11), do [PRD](../product/aws-cost-playground/PRD.md) (Gate 2, 18/11) e do que o desenvolvimento mostrou.
- **Uso:** cada hipótese diz o que acreditamos, como saberíamos que é verdade e em que incremento ela foi testada. A prioridade decidiu a ordem dos épicos e o que se protege primeiro se o prazo apertar (PRD, "Prazo e entrega").

## Como priorizamos

Nota **ICE** de 1 a 5 em cada eixo; prioridade = I × C × E (máximo 125).

- **Impacto (I):** quanto a hipótese, se falsa, derruba o produto.
- **Confiança (C):** quanto já sabíamos antes de construir (5 = quase certo).
- **Facilidade (E):** quão barato é testar (5 = um dia de trabalho, sem depender do autor).

Hipóteses de alto impacto e baixa confiança foram testadas primeiro, com o menor artefato possível (protótipo, teste automatizado ou medição), antes de investir no resto.

## Quadro

| # | Hipótese (acreditamos que…) | I | C | E | ICE | Como validar (saberemos que é verdade quando…) | Resultado |
|---|---|---|---|---|---|---|---|
| H1 | Quem começa um projeto na AWS quer **uma primeira estimativa de custo** antes de escrever código, e um canvas com serviços reais é mais rápido que a AWS Pricing Calculator | 5 | 3 | 4 | 60 | O template dos 20 blocos abre calculado, sem login, e o autor monta um cenário novo em menos de 10 minutos | **Validada** — template abre com total (US$ 131,28 no app clássico); cenários montados em minutos nas demonstrações |
| H2 | Dá para calcular no navegador, **de forma determinística**, um preço dentro de **±15%** da Pricing Calculator usando SKUs da Price List API | 5 | 2 | 3 | 30 | Os 3 cenários de referência (`api-serverless`, `app-classico`, `pipeline-de-filas`) ficam dentro de ±15% | **Parcial** — motor e cenários prontos e testados; a comparação final depende dos valores da Calculator (#76, tarefa do autor) |
| H3 | Os **custos invisíveis** (egress, tráfego entre AZs, NAT Gateway, ingestão de logs) são o que mais surpreende e precisam aparecer nas arestas | 4 | 4 | 3 | 48 | No template, as arestas e o bloco "Saída para a internet" respondem por parte relevante do total | **Validada** — a saída para a internet é o maior item do template (US$ 37,35 de US$ 131,28) |
| H4 | Uma **LLM barata** (Haiku) consegue transformar uma descrição de carga em números de uso plausíveis, desde que a saída seja só numérica e revalidada | 4 | 2 | 3 | 24 | A saída passa no JSON Schema e nas faixas plausíveis por campo; o override manual sempre vence | **Validada em teste** — contrato, revalidação e quotas cobertos por testes; a qualidade com chamadas reais fica para o staging |
| H5 | O produto roda com **custo de hospedagem perto de zero** (≤ US$ 20/mês, ~US$ 0,50 com um usuário) sendo 100% serverless | 5 | 4 | 4 | 80 | Estimativa da própria infra nos 3 cenários do ADR fica abaixo do teto e não há custo fixo além do Route 53 | **Validada no papel** — ADR-0001 "Custo de infra em três cenários"; pior caso da LLM US$ 3,30/mês |
| H6 | O modo **anônimo** (sem conta) é suficiente para a maior parte do uso; conta só para salvar, comparar salvos e usar a LLM | 3 | 4 | 5 | 60 | Editor, cálculo, export e comparação funcionam sem login | **Validada** — e2e `anonymous-flow` |
| H7 | **Export para Terraform** gerado no navegador, sem LLM, é útil como ponto de partida e passa em `terraform validate` | 3 | 3 | 3 | 27 | O Terraform dos 3 cenários passa em `terraform validate` no CI | **Validada** — workflow `export-validate` |
| H8 | **Comparar dois designs** com a mesma carga ajuda a decidir entre arquiteturas | 3 | 4 | 4 | 48 | A tela mostra total, fixo, variável e diferença por tipo de bloco | **Validada** — tela `/comparar` |
| H9 | Um time de **agentes com revisão automática** entrega o MVP completo (F1–F32) em ~3 semanas sem abrir mão de testes e segurança | 4 | 2 | 2 | 16 | 230 PRs pequenos revisados, CI verde e revisão de segurança antes da produção | **Validada** — ver [registro de incrementos](registro-de-incrementos-go-no-go.md) |
| H10 | Cadastro aberto não gera **abuso de custo** se houver quota por usuário e global | 4 | 3 | 3 | 36 | Quotas de 5/dia por usuário e 30/dia no total impedem passar do teto | **Validada em teste** — `TransactWriteItems` com as duas quotas; testes de concorrência |

## Ordem que saiu do quadro

1. **H5 e H1** (ICE 80 e 60): fundação serverless e editor com o template calculado. Sem elas não existe produto.
2. **H6, H3 e H8**: modo anônimo, arestas com custos invisíveis e comparação, todas baratas de validar.
3. **H10 e H2**: quotas e precisão do motor, com testes automatizados por cenário.
4. **H7 e H4**: export e LLM, com mais incerteza e protegidas por falha fechada (`LLM_ENABLED=false` por padrão).
5. **H9** foi testada continuamente pelo próprio processo.

## Hipóteses descartadas ou adiadas

- **Fórmulas de uso por serviço** (ex.: requisições → GB-s da Lambda): adiadas. O uso vem da LLM, do padrão ou do usuário (PRD, "Fora de escopo").
- **Export para CDK**: descartado no MVP; o critério de pronto só exige Terraform.
- **Mais regiões**: só us-east-1 e sa-east-1; o catálogo por região já permite crescer.

## Gatilho de revisão

As hipóteses de mercado (H1, H6) voltam à mesa quando houver **100 estimativas por mês feitas por não-autores** ou quando a **quota global for atingida em 5 dias do mesmo mês** (PRD, "Métricas de sucesso").
