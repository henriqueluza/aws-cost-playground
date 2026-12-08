# Registro de incrementos com decisão go/no-go

Cada incremento é um lote de PRs integrados em `main` num mesmo marco. Ao fim de cada um, o autor olhou o estado (CI, revisão, riscos do PRD, critérios de MVP) e decidiu **go** (seguir para o próximo) ou **no-go** (parar, corrigir ou replanejar). Datas pelo merge em `main` (UTC); números de PR e Issue apontam para o GitHub.

Resumo: **8 incrementos, 230 PRs integrados, 7 decisões go e 1 no-go** (produção, bloqueada por fator externo).

## Critérios usados em toda decisão

| Critério | Go quando… |
|---|---|
| CI | `validate`, `security` e `terraform` verdes em `main` |
| Revisão | Todos os PRs do lote com `review:approved`; nenhum `needs-human` de segurança aberto bloqueando o próximo passo |
| Escopo | O incremento entrega o que o marco do PRD pedia, ou o que faltou tem Issue e dono |
| Risco | Nenhum risco do PRD passou para "acontecendo" sem plano |
| Custo | Nenhuma decisão nova de custo sem aprovação do autor |

## Linha do tempo

```mermaid
timeline
    title Incrementos do Cost Playground for AWS
    20/11 : I0 Bootstrap : discovery, ADR, PRD, sistema visual
    23/11 : I1 Fundação : contratos, motor provisório, módulos de infra
    25/11 : I2 Base da API : FastAPI + Mangum, bootstrap, DNS, alarmes
    26/11 : I3 Funcionalidades : editor, 20 blocos, LLM, designs, export, comparação
    27/11 : I4 Endurecimento : quotas 5/30, trusts OIDC, revisor sem shell
    02/12 : I5 Revisão de segurança : CSP, conta excluída, staging pronto
    07/12 : I6 Marca e landing : ícones oficiais, tema, landing, textos legais
    08/12 : I7 v1.0 : README, processo, ambiente reproduzível
```

## Incrementos

### I0 · Bootstrap — 20/11/2026 · 4 PRs · **GO**

- **Entregue:** discovery, ADR-0001, C4 de contexto, PRD aprovado no Gate 2 (#2); runbooks de guardrails de custo e rotação de segredos (#82); sistema visual e `DESIGN.md` (#83); esqueleto executável do frontend (#87).
- **Evidência:** CI do template verde; PRD com escopo fechado F1–F32 e marcos.
- **Riscos abertos:** tarefas do autor (domínio, conta AWS, créditos da Claude API) em Issues `needs-human` (#75, #77).
- **Decisão:** **GO** — escopo e arquitetura aprovados; Issues criadas e liberadas de uma vez.

### I1 · Fundação — 23/11/2026 · 20 PRs · **GO**

- **Entregue:** schema do documento do design e `effectiveUsage` (#106); dinheiro em decimal de ponto fixo (#116); catálogo de preços e manifest com zod (#137); interface do motor com implementação provisória (#141); tokens, tema e fontes (#110, #112, #119); componentes base com harness axe (#136, #140, #145, #147); módulos de DynamoDB, site, ACM, HTTP API e Cognito (#118, #127, #129, #135, #138); ambientes do Terraform e plan-guard (#91, #92); lint de arquitetura (#88).
- **Evidência:** lint de camadas ativo; testes de contrato; `terraform validate` dos módulos.
- **Decisão:** **GO** — os contratos estavam estáveis o bastante para as features rodarem em paralelo.

### I2 · Base da API e da conta AWS — 25/11/2026 · 6 PRs · **GO**

- **Entregue:** fundação da API em FastAPI + Mangum (#111); bootstrap com estado remoto, OIDC e papel `plan` (#128); registros alias de DNS (#143); portas da API com DTOs tipados (#153); SNS dos alarmes (#154); toast (#155).
- **Riscos:** conta AWS ainda não pronta (marco de 25/11 do PRD). Mitigação: tudo roda no CI e em desenvolvimento local.
- **Decisão:** **GO** — seguir com as funcionalidades; o deploy espera a conta.

### I3 · Funcionalidades do MVP — 26/11/2026 · 125 PRs · **GO com condições**

- **Entregue:** editor completo (store com ações puras, canvas, inspetor, desfazer/refazer, teclado, template, região, arquivo JSON); os 20 blocos com preço (níveis A, B e C) e custos de aresta; gerador do catálogo pela Price List API; API de designs, quota, exclusão de conta e estimativa por LLM; painel de carga; export Terraform com geradores por serviço e `terraform validate` dos 3 cenários (#359); comparação (#352, #362); conta, conflito de versão, e2e do fluxo logado (#380); workflow `deploy-production` e runbook de rollback (#336).
- **Evidência:** ~1.200 testes no `web/`, centenas na `api/` e no `pricing/`; e2e anônimo e logado verdes.
- **Condições do go:**
  1. Decisão do autor de **reduzir as quotas** da LLM de 20/300 para **5/30 por dia** (#384), para manter o pior caso em ~US$ 3,30/mês.
  2. Cadastro **fechado** no Cognito até depois da apresentação (#398).
  3. Fazer uma **revisão de segurança** completa antes de qualquer produção.
- **Decisão:** **GO** para endurecimento, com as três condições.

### I4 · Endurecimento — 27/11/2026 · 17 PRs · **GO**

- **Entregue:** trusts OIDC no formato real do `sub` (#388); build do pacote das Lambdas no `validate` (#391); plan-guard barra importação (#392); origem do login gerenciado conferida (#395); papel do `llm-proxy` limitado aos itens de quota (#397); revisor de PR sem shell, sem token de escrita e sem código do PR (#402); teto de `expectedVersion` (#404); diagrama vazio não gasta quota (#405); quotas 5/30 (#406); limite de 10 designs de até 100 KB (#407).
- **Decisão:** **GO** — condições 1 e 2 do I3 cumpridas.

### I5 · Revisão de segurança e prontidão para staging — 02/12/2026 · 21 PRs · **GO para staging, NO-GO para produção**

- **Entregue:** segunda rodada da [revisão de segurança](../security/revisao.md) (#375, delta); site sob a CSP de produção em e2e (#432); marcador de conta excluída nas rotas de escrita (#441); documento do design em item próprio no DynamoDB (#438); correções do export (DynamoDB, CloudFront com várias origens, #435, #444); trust do papel `prices` fixa o workflow (#430); avisos no editor e nos designs (#442, #445, #447).
- **Evidência:** revisão de segurança sem achado crítico ou alto em aberto; CI verde.
- **Por que no-go na produção:** a conta AWS nova ficou bloqueada por uma SCP de sandbox (Lambda, S3, DynamoDB) e o caso de suporte está aberto; o deploy de staging roda mas pula a aplicação sem o papel `apply` cadastrado. Também faltam os valores da AWS Pricing Calculator para fechar o ±15% (#76, #81).
- **Plano:** apresentar com o **plano de contingência do PRD** (o modo anônimo roda inteiro no navegador, editor, cálculo, export e comparação em desenvolvimento local) e publicar a produção quando a conta for liberada (#77, #80).
- **Decisão:** **GO** para seguir no produto; **NO-GO** para produção até a conta ser liberada.

### I6 · Marca, landing e textos legais — 07/12/2026 · 37 PRs · **GO**

- **Entregue:** decisão de marca com ícones oficiais da AWS e aviso de não afiliação (#471, #481); nome "Cost Playground for AWS" (#482); tema claro/escuro (#473); Popover e Menu acessíveis (#474, #491); paleta e nós coloridos por categoria (#483, #488, #492, #493); ajuda dos 20 serviços (#478, #497); landing com hero, serviços, como funciona e rodapé (#501–#505); SEO da landing (#507); login simulado e servidor local da API para desenvolvimento (#476, #477); rotas sob demanda (#496); textos finais de privacidade e termos (#519–#521); marca no login gerenciado (#490, #510).
- **Evidência:** e2e de landing responsiva, navbar, paleta e cadastro (#506); auditoria de SEO.
- **Decisão:** **GO** — produto pronto para a apresentação.

### I7 · Versão 1.0 — 08/12/2026 · **GO para a apresentação**

- **Entregue:** ambiente reproduzível (Dev Container, Docker Compose e Makefile, #526); README completo com capturas; documentação de processo (este registro, hipóteses, histórias, Definição de Pronto, máquinas de estado, diagrama de camadas, guia de reprodução, retrospectiva); notas da versão v1.0.
- **Evidência:** `make check` verde num contêiner limpo (web, 613 testes da API, 778 do pricing); guia de reprodução executado do zero.
- **Pendências conhecidas (não bloqueiam a apresentação):** produção (#80), guardrails de custo na conta (#78), valores da Calculator e teste de ±15% (#76, #81), decisões de segurança abertas (#277, #284, #369).
- **Decisão:** **GO** para a tag `v1.0` e a apresentação de 08/12/2026; produção continua **NO-GO** até a conta AWS ser liberada.

## Como registrar o próximo incremento

Copie o bloco abaixo, preencha e abra PR `docs(processo): incremento I<N>`:

```markdown
### I<N> · <nome> — <data> · <quantidade> PRs · **GO | NO-GO**

- **Entregue:** …
- **Evidência:** CI, testes, e2e, revisão
- **Riscos / pendências:** …
- **Decisão:** GO | NO-GO — motivo em uma frase
```
