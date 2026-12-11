# Cost Playground for AWS

**Monte a arquitetura num canvas com serviços reais da AWS e veja, na hora, quanto ela custa por mês.**

Editor visual de arquiteturas com estimativa de custo mensal calculada a partir de SKUs reais da AWS Price List API. Cada bloco e cada conexão mostram o próprio custo, separado em fixo e variável, incluindo os custos que ninguém lembra (saída para a internet, tráfego entre zonas, NAT Gateway, ingestão de logs). A carga pode ser descrita em linguagem natural; o preço é sempre determinístico.

![Editor com o template de 20 serviços e o painel de custo: US$ 131,28 por mês](docs/images/editor-custo.png)

> Projeto independente, sem afiliação com a Amazon Web Services. Os valores são estimativas on-demand, não cotação oficial. Versão atual: **v1.0** ([notas](docs/releases/v1.0.md)).

## Sumário

- [Objetivo](#objetivo)
- [Funcionalidades](#funcionalidades)
- [Tech stack](#tech-stack)
- [Arquitetura](#arquitetura)
- [Como rodar localmente](#como-rodar-localmente)
- [Testes e qualidade](#testes-e-qualidade)
- [Estrutura do repositório](#estrutura-do-repositório)
- [Processo de desenvolvimento](#processo-de-desenvolvimento)
- [Como contribuir](#como-contribuir)
- [Segurança](#segurança)
- [Custo de operação](#custo-de-operação)
- [Deploy](#deploy)
- [Documentação](#documentação)

## Objetivo

Dar a quem está começando um projeto na AWS **uma primeira estimativa de custo mensal antes de escrever código**. A AWS Pricing Calculator pede que se saiba de antemão cada serviço, SKU e volume; ferramentas de estudo de system design usam blocos genéricos ("banco", "cache") sem preço real. O Cost Playground fica no meio:

- **Blocos são serviços reais** com atributos de SKU (tipo de instância, classe de armazenamento, zona).
- **O preço vem da Price List API** da AWS, com free tier e mínimos de cobrança, e é calculado no navegador a cada mudança.
- **Custos invisíveis viram arestas**: egress, tráfego entre AZs, processamento do NAT e logs.
- **Fixo × variável** em todo total, para saber o que se paga parado e o que cresce com o uso.
- **Carga em linguagem natural**: uma LLM barata lê a descrição e o diagrama e devolve só números de uso; o preço continua determinístico.

Nasceu como projeto universitário para estudar AWS e system design, com escopo e qualidade de produto: cadastro, isolamento entre usuários, infraestrutura como código, revisão de segurança e custo de hospedagem perto de zero. Detalhes em [discovery](docs/discovery/aws-cost-playground.md) e [PRD](docs/product/aws-cost-playground/PRD.md).

## Funcionalidades

| | |
|---|---|
| ![Landing](docs/images/landing.png) | **Landing** — o que o produto faz, os 20 serviços cobertos por categoria e o que a estimativa é (e não é). Tudo funciona sem conta. |
| ![Inspetor de bloco](docs/images/editor-bloco.png) | **Editor e inspetor** — arraste da paleta, conecte, mova, desfaça. Cada bloco tem atributos de SKU fechados (aqui, RDS PostgreSQL `db.t3.micro`) e valores de uso com a origem marcada: padrão, estimado ou à mão. |
| ![Carga em linguagem natural](docs/images/editor-carga.png) | **Carga em linguagem natural** (logado) — descreva usuários, requisições e dados; "Re-estimar carga" preenche o uso de cada bloco e aresta. Valor à mão vence a LLM. Quota de 5 por dia por usuário. |
| ![Meus designs](docs/images/designs.png) | **Designs salvos** — salvar, abrir, renomear, duplicar e apagar (até 10 por conta), com aviso de conflito entre abas. |
| ![Comparação de dois designs](docs/images/comparar.png) | **Comparação** — dois designs lado a lado: total, fixo, variável e diferença por tipo de bloco. Aqui, o mesmo app clássico em sa-east-1 (A) e us-east-1 (B). |

Também: **20 serviços** (Route 53, CloudFront, WAF, ALB, EC2, ECS, Lambda, ElastiCache, RDS, DynamoDB, S3, SQS, Cognito, IAM, Secrets Manager, CloudWatch, CloudTrail, CodePipeline, CloudFormation, NAT Gateway) · **2 regiões** (us-east-1 e sa-east-1) · **export para Terraform** gerado no navegador · **baixar/abrir JSON** · **tema claro e escuro** · **exclusão de conta** · navegação por teclado no canvas e WCAG 2.2 AA fora dele.

## Tech stack

| Camada | Linguagem | Frameworks e bibliotecas |
|---|---|---|
| **Frontend** (`web/`) | TypeScript 6 | React 19, Vite 8, React Router 8, React Flow (`@xyflow/react` 12) para o canvas, Zustand 5 (estado do editor), TanStack Query 5 (dados do servidor), zod 4 (validação), CSS Modules, IBM Plex |
| **Motor de preço** (`web/src/features/pricing`) | TypeScript puro | Sem dependências de UI ou rede; decimal de ponto fixo próprio (`shared/lib/money.ts`) |
| **Backend** (`api/`) | Python 3.14 | FastAPI, Pydantic v2 + pydantic-settings, Mangum (ASGI → Lambda), boto3, SDK `anthropic` |
| **Dados** | — | Amazon DynamoDB (tabela única, on-demand); catálogo de preços em JSON estático (`web/public/prices/`); SSM Parameter Store para a chave da LLM |
| **Catálogo de preços** (`pricing/`) | Python 3.14 | boto3 (AWS Price List API `GetProducts`) |
| **IA** | — | Claude Haiku (`claude-haiku-5-5`) com saída em JSON Schema numérico, revalidada |
| **Infraestrutura** (`infra/`) | HCL | Terraform 1.16, provider AWS 6: S3, CloudFront, Route 53, ACM, Cognito, API Gateway HTTP API, Lambda (arm64), DynamoDB, SSM, CloudWatch, SNS, IAM (OIDC) |
| **Testes** | — | Vitest 5, Testing Library, axe-core, MSW, jsdom · pytest 9 + pytest-cov, moto · Playwright 1.65 (e2e) |
| **Qualidade** | — | ESLint 10 + eslint-plugin-boundaries, Prettier, `tsc` · ruff, mypy, import-linter · tflint, trivy · semgrep, gitleaks |
| **Ambiente** | — | Dev Container, Docker Compose, Makefile, npm, uv |
| **CI/CD** | — | GitHub Actions: validate, security, terraform (plan + plan-guard), pr-size, review-pr, export-validate, prices, deploy-staging, deploy-production |

Decisões e alternativas descartadas no [ADR-0001](docs/architecture/aws-cost-playground/ADR-0001-stack.md).

## Arquitetura

100% serverless, região us-east-2 (Ohio), nada em VPC. Os certificados do site e do login ficam em us-east-1, exigência do CloudFront e do Cognito ([ADR-0002](docs/architecture/aws-cost-playground/ADR-0002-regiao-us-east-2.md)). O preço é calculado no navegador; o backend só existe para o que exige identidade (designs, quota, conta) ou segredo (chave da LLM).

```mermaid
flowchart LR
    User(["Navegador<br/>SPA React"])
    subgraph AWS["AWS · us-east-2"]
        R53["Route 53"] --> CF["CloudFront<br/>CSP · HSTS"]
        CF --> S3[("S3<br/>site + preços")]
        Cog["Cognito<br/>login gerenciado"]
        APIGW["API Gateway HTTP API<br/>authorizer JWT"]
        APIGW --> LApi["Lambda api<br/>designs · quota · conta"]
        APIGW --> LLlm["Lambda llm-proxy<br/>estimativa de carga"]
        LApi --> DDB[("DynamoDB<br/>tabela única")]
        LLlm --> DDB
        LLlm --> SSM["SSM<br/>chave da Anthropic"]
        CW["CloudWatch<br/>logs 7 d + alarmes"] --> SNS["SNS<br/>e-mail"]
    end
    Claude["Claude API<br/>Haiku"]
    PL["AWS Price List API"]
    User --> R53
    User -->|PKCE| Cog
    User -->|"JWT"| APIGW
    LLlm --> Claude
    PL -.->|"pricing/ · PR semanal"| S3
```

**Como funciona por dentro**

1. **Preço.** O `pricing/` consulta a Price List API e gera um JSON por região e serviço, versionado no repositório e servido pelo CloudFront. O navegador carrega o catálogo da região (validado com zod) e o motor, em TypeScript puro, multiplica uso × preço de cada SKU, aplica free tier e mínimos e soma os custos de aresta. Nenhuma rede envolvida no recálculo.
2. **Carga.** "Re-estimar carga" envia descrição + diagrama para a `llm-proxy`. Ela desconta as quotas (usuário e global) numa transação do DynamoDB, lê a chave no SSM e pede ao Claude Haiku um JSON só com números por id. A resposta é tratada como entrada hostil: revalidada contra o schema, as faixas plausíveis e os ids existentes, e nenhum texto livre chega à tela.
3. **Identidade.** O Cognito emite o JWT (PKCE, token de 15 min); o authorizer do API Gateway o valida e a API usa só o claim `sub`. Todas as chaves do DynamoDB começam por `USER#<sub>`, o que isola cada usuário.
4. **Dados.** Tabela única: metadados `DESIGN#<id>`, documento `DOC#<id>`, quota `QUOTA#<dia>` por usuário e `GLOBAL`, marcador `ACCOUNT#DELETED`. Modelo completo no [ADR-0001](docs/architecture/aws-cost-playground/ADR-0001-stack.md#modelo-de-dados).

**Camadas do código.** O `web/` segue Clean Architecture por funcionalidade (`ui → hooks → application → model`), com o motor de preço proibido de importar React, React Flow ou `fetch`. A `api/` e o `pricing/` são `simple` (`router → service → repository`). As regras são verificadas no CI. Veja o [diagrama de camadas](docs/architecture/aws-cost-playground/diagrama-de-camadas.md) e as [máquinas de estado](docs/architecture/aws-cost-playground/maquinas-de-estado.md).

## Como rodar localmente

Nenhum caminho precisa de conta AWS, credencial ou chave da Anthropic: em desenvolvimento, login e API são simulados.

### Opção 1 — só Docker

```bash
docker compose up            # http://localhost:5173
WEB_PORT=5199 docker compose up   # se a porta 5173 estiver ocupada
```

### Opção 2 — Dev Container

Abra a pasta no VS Code → **Reopen in Container**. O contêiner traz Node 26, Python 3.14 e uv 0.13.8 e roda `make setup` sozinho. Depois: `make dev`.

### Opção 3 — ferramentas no host

Pré-requisitos: Node 26 (`web/.nvmrc`), Python 3.14 e [uv](https://docs.astral.sh/uv/) 0.13.8, `make`.

```bash
make setup     # npm ci + uv sync --locked
make dev       # site em http://localhost:5173 (login e API simulados)
```

Com a API de verdade rodando local (FastAPI + DynamoDB em memória do `moto`):

```bash
make dev-api          # terminal 1 → http://localhost:8000
make dev-local-api    # terminal 2 → site usando a API local
```

`make help` lista todos os atalhos. Roteiro de demonstração passo a passo e problemas comuns no [guia de reprodução](docs/processo/guia-de-reproducao.md).

## Testes e qualidade

```bash
make check    # tudo abaixo de web/, api/ e pricing/
make e2e      # Playwright contra o build de produção
```

| Pasta | Comandos | Resultado na v1.0 |
|---|---|---|
| `web/` | `prettier --check` · `eslint` · `tsc --noEmit` · `vitest --run` · `vite build` | > 1.200 testes |
| `api/` | `ruff format --check` · `ruff check` · `mypy` · `lint-imports` · `pytest --cov` | 613 testes, 99% de cobertura |
| `pricing/` | idem | 778 testes, 99% de cobertura |
| `web/e2e/` | `playwright test` | 11 cenários (anônimo, conta, cadastro, export, CSP, landing…) |
| `infra/` | `terraform fmt -check` · `tflint` · `trivy config` | no CI |

Os 3 [cenários de referência](docs/scenarios.md) (API serverless, app clássico, pipeline de filas) são testes do motor e do export (`terraform validate`).

## Estrutura do repositório

```
.
├── web/          SPA React + TypeScript (features/<nome>/{ui,hooks,application,model})
├── api/          FastAPI em Lambda (app/) + servidor local de desenvolvimento (dev/)
├── pricing/      gerador do catálogo de preços (Price List API → web/public/prices/)
├── contracts/    blocks.json, edges.json, exemplos e cenários compartilhados por web/ e api/
├── infra/        Terraform: modules/, envs/{staging,production}, bootstrap/
├── scripts/      build das Lambdas, publicação, pr-size, revisão
├── docs/         produto, processo, arquitetura, segurança, runbooks, handoffs
├── .devcontainer/ compose.yaml  Makefile   ambiente reproduzível
└── .claude/      regras, skills e subagentes do time de agentes
```

## Processo de desenvolvimento

O projeto foi construído por um time de agentes de IA (Claude Code) com o autor como dono do produto e revisor final, em 18 dias e **230 PRs pequenos**:

1. **Discovery → ADR → PRD** com três gates de aprovação do autor.
2. **Hipóteses priorizadas** por ICE e **histórias de usuário** com critérios de aceite em Dado/Quando/Então.
3. **Uma Issue = uma branch = um PR** de propósito único, dentro do orçamento de tamanho (`size:xs` ≤ 50, `s` ≤ 150, `m` ≤ 400 linhas).
4. **Revisão automática em rodadas** em todo PR (código, segurança, QA e, conforme o diff, UI, SEO, compliance e DevOps).
5. **Definição de Pronto** verificada no template de PR e nos checks obrigatórios.
6. **Incrementos com decisão go/no-go** e **handoff** escrito ao fim de cada Issue.

| Documento | |
|---|---|
| [Visão do processo](docs/processo/README.md) | etapas, ciclo Issue → PR, papéis |
| [Hipóteses priorizadas](docs/processo/hipoteses-priorizadas.md) | ICE, validação e resultado |
| [Histórias de usuário](docs/processo/historias-de-usuario.md) | personas e critérios de aceite |
| [Definição de Pronto](docs/processo/definicao-de-pronto.md) | DoR e DoD |
| [Registro de incrementos](docs/processo/registro-de-incrementos-go-no-go.md) | I0–I7 e decisões go/no-go |
| [Retrospectiva](docs/processo/retrospectiva-e-licoes-aprendidas.md) | lições aprendidas e ações |

## Como contribuir

1. **Abra uma Issue** pelo template "Feature / Tarefa": um tipo (`feat`, `fix`, `refactor`, `test`, `chore`, `docs`), critérios de aceite verificáveis, dependências (`Depende de #N`) e o que fica fora.
2. **Crie a branch** `issue-<N>-<resumo>` a partir de `main`.
3. **Implemente seguindo as camadas** do [diagrama](docs/architecture/aws-cost-playground/diagrama-de-camadas.md) e o guia da stack em `.claude/skills/engineering-standards/`. Todo critério de aceite precisa de teste.
4. **Rode `make check`** (e `make e2e` se mexeu em fluxo de tela) e a varredura de segurança antes do PR.
5. **Abra o PR** pelo template, com `Closes #N`, a saída de `python3 scripts/pr-size.py` e as evidências. Commits em [Conventional Commits](https://www.conventionalcommits.org/pt-br/).
6. **Responda à revisão automática** item a item e peça nova rodada com a label `re-review`. O merge em `main` é sempre do autor.

Regras que valem sempre: nenhum segredo em código, log, teste ou commit; nenhum teste removido ou pulado para o CI passar; agentes nunca aplicam infra nem fazem deploy. A lista completa está na [Definição de Pronto](docs/processo/definicao-de-pronto.md) e em [`CLAUDE.md`](CLAUDE.md).

## Segurança

- **Identidade só pelo `sub` do JWT**, validado no API Gateway; isolamento por partição `USER#<sub>` com testes de acesso cruzado.
- **Toda entrada validada**: zod no `web/`, Pydantic na `api/`, teto de 1 MiB no corpo.
- **Saída da LLM é entrada hostil**: só números, ids e enums; nenhum texto livre exibido (prompt injection).
- **CSP estrita** e HSTS no CloudFront, verificadas em e2e; nenhum `data:` no bundle.
- **Segredos só no SSM**; CI autenticado por OIDC com papéis de menor privilégio; revisor de PR sem shell e sem token de escrita.
- **Falha fechada** para custo: LLM desligada por padrão, quotas transacionais, cadastro fechado até a abertura.
- **Duas rodadas de revisão de segurança** antes da produção (ameaças T1–T6): [docs/security/revisao.md](docs/security/revisao.md).

## Custo de operação

| Item | Valor |
|---|---|
| Hospedagem com 1 usuário | ~US$ 0,50/mês |
| Teto de hospedagem | US$ 20/mês, sem custo fixo além da zona do Route 53 |
| Uma estimativa de carga | ~US$ 0,0014 |
| Pior caso da LLM (quota global cheia, 30/dia) | ~US$ 3,30/mês |

Guardrails (Budgets, limites, concorrência) são configurados à mão pelo autor: [runbook](docs/runbooks/guardrails-de-custo.md).

## Deploy

O deploy na AWS **será feito** pelo autor quando a conta AWS for liberada (a conta nova está sob uma restrição de sandbox, com caso de suporte aberto). Tudo já está pronto no repositório: Terraform dos ambientes `staging` e `production`, pipeline que publica em staging a cada merge em `main` e produção só por disparo manual com o mesmo artefato. Passo a passo em [`docs/runbooks/setup-aws.md`](docs/runbooks/setup-aws.md) e rollback em [`docs/runbooks/rollback.md`](docs/runbooks/rollback.md).

## Documentação

Índice completo em [`docs/README.md`](docs/README.md): produto, processo, arquitetura (ADR, C4, camadas, estados, contratos), segurança, runbooks e handoffs. O kit de agentes que deu origem ao repositório está descrito em [`docs/kit-de-agentes.md`](docs/kit-de-agentes.md).

---

Cost Playground for AWS é um projeto independente: não é afiliado, patrocinado nem endossado pela Amazon Web Services. Amazon Web Services, AWS e os nomes e ícones dos serviços (AWS Architecture Icons) são marcas da Amazon.com, Inc. ou de suas afiliadas.
