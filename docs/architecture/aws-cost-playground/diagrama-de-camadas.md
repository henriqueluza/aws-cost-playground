# Diagrama de camadas

Como o código está dividido em camadas e quem pode depender de quem. As regras não são só convenção: o CI falha se alguém quebrá-las (eslint-plugin-boundaries e `no-restricted-imports` no `web/`, import-linter na `api/` e no `pricing/`, e `web/src/architecture.test.ts`). Nível de arquitetura por pasta no [ADR-0001](ADR-0001-stack.md#nível-de-arquitetura).

## 1. Visão do sistema

```mermaid
flowchart TB
    subgraph Navegador["Navegador — SPA web/ (React + TypeScript)"]
        UI["ui/ · telas e componentes"]
        Engine["Motor de preço (TS puro)"]
    end

    subgraph Estatico["Conteúdo estático"]
        CF["CloudFront + S3<br/>site + web/public/prices/**"]
    end

    subgraph Backend["Backend serverless — api/ (Python + FastAPI)"]
        APIGW["API Gateway HTTP API<br/>authorizer JWT do Cognito"]
        Api["Lambda api<br/>designs · quota · conta"]
        Proxy["Lambda llm-proxy<br/>estimativa de carga"]
    end

    subgraph Dados["Dados e serviços"]
        DDB[("DynamoDB<br/>tabela única")]
        SSM["SSM Parameter Store<br/>chave da Anthropic"]
        Claude["Claude API<br/>(Haiku)"]
        Cognito["Cognito<br/>login gerenciado"]
    end

    subgraph Offline["Fora do caminho da requisição"]
        Pricing["pricing/ (Python)<br/>Price List API → JSON"]
        Infra["infra/ (Terraform)"]
    end

    UI --> Engine
    UI -->|"GET /, /prices"| CF
    UI -->|"HTTPS + JWT"| APIGW
    UI -->|"PKCE"| Cognito
    APIGW --> Api
    APIGW --> Proxy
    Api --> DDB
    Api --> Cognito
    Proxy --> DDB
    Proxy --> SSM
    Proxy --> Claude
    Pricing -->|"PR semanal"| CF
    Infra -.->|"provisiona"| Backend
    Infra -.-> Estatico
    Infra -.-> Dados
```

O preço é calculado **no navegador**: o catálogo é estático (gerado por `pricing/`) e o motor não chama a rede. O backend só existe para o que precisa de identidade (designs, quota, conta) ou de segredo (chave da LLM).

## 2. `web/` — nível `clean`

Cada funcionalidade em `src/features/<nome>/` tem as mesmas camadas. A dependência aponta sempre para dentro.

```mermaid
flowchart TB
    App["app/<br/>bootstrap, rotas, composição"]

    subgraph Feature["features/&lt;nome&gt;/"]
        direction TB
        UIf["ui/<br/>React, CSS Modules"]
        Hooks["hooks/<br/>React, Zustand, TanStack Query"]
        Appl["application/<br/>casos de uso + portas<br/>TS puro"]
        Model["model/<br/>regras e tipos<br/>TS puro"]
        Infraf["infrastructure/ · api/<br/>adaptadores (HTTP, Cognito, Web Crypto)"]
        Index["index.ts<br/>API pública da feature"]
    end

    subgraph Shared["shared/"]
        SUI["ui/ · componentes base"]
        SLib["lib/ · design (schema zod), api (portas), money, http"]
        SCfg["config/"]
    end

    App --> Index
    App --> Shared
    UIf --> Hooks
    UIf --> Appl
    UIf --> Model
    Hooks --> Appl
    Hooks --> Model
    Appl --> Model
    Infraf --> Appl
    Infraf --> Model
    Feature --> Shared
    Index -.->|"outra feature só entra por aqui"| UIf
```

| Regra | Onde é verificada |
|---|---|
| `application/` e `model/` não importam React, React DOM, Zustand, React Flow (`@xyflow/*`), TanStack Query nem fazem `fetch` | `eslint.config.js` (`no-restricted-imports`) e `architecture.test.ts` |
| Uma feature só importa outra pelo `index.ts` dela | eslint-plugin-boundaries |
| `shared/` não importa nenhuma feature | eslint-plugin-boundaries |
| `app/` é o único que compõe features entre si (ex.: a barra do editor com designs e auth) | `architecture.test.ts` ("o editor não importa as features designs nem auth") |
| O adaptador HTTP do catálogo (`pricing/api`) não é importado direto por outra feature | `architecture.test.ts` |

Funcionalidades: `editor`, `pricing` (motor e catálogo), `workload` (carga por LLM), `designs`, `compare`, `export` (Terraform), `auth`, `account`, `landing`, `legal`.

### O motor de preço

```mermaid
flowchart LR
    Doc["Documento do design<br/>(blocos, arestas, uso)"] --> Eff["effectiveUsage<br/>override > LLM > padrão"]
    Cat["Catálogo da região<br/>(JSON validado por zod)"] --> Price
    Eff --> Price["Funções de preço por bloco<br/>+ custos de aresta<br/>+ free tier e mínimos"]
    Price --> Res["Resultado<br/>total · fixo · variável<br/>por bloco · por aresta"]
```

Tudo em `features/pricing/{model,application}`: funções puras, decimal de ponto fixo (`shared/lib/money.ts`), testadas pelos 3 cenários de referência ([docs/scenarios.md](../../scenarios.md)).

## 3. `api/` — nível `simple`

```mermaid
flowchart TB
    Main["main.py<br/>create_app() + handler Mangum"]
    Routing["routing.py · auth.py<br/>ProtectedRoute: sub do JWT, teto de 1 MiB"]
    subgraph Pacote["designs/ · quotas/ · account/ · estimates/"]
        direction TB
        Router["router.py<br/>HTTP, Pydantic"]
        Service["service.py<br/>regras"]
        Repo["repository.py<br/>boto3 / DynamoDB"]
        Claude["estimates/claude_client.py<br/>SSM + SDK anthropic"]
        Pure["estimates/prompt.py · revalidation.py<br/>puros"]
    end
    Contracts["contracts.py · design_document.py<br/>contracts/*.json"]
    Errors["errors.py · logs.py · config.py"]

    Main --> Routing --> Router
    Router --> Service
    Service --> Repo
    Service --> Claude
    Service --> Pure
    Service --> Contracts
    Router --> Errors
```

| Regra | Onde é verificada |
|---|---|
| Routers não importam `boto3`, `botocore` nem `anthropic` | import-linter (`api/pyproject.toml`) |
| `app/` não importa `dev/` (servidor local), `uvicorn` nem `moto` | `tests/test_dev_server.py` |
| A identidade vem só de `scope["aws.event"]` (claims do authorizer) | `app/auth.py` + testes de acesso cruzado |

## 4. `pricing/` — nível `simple`

```mermaid
flowchart LR
    CLI["app/__main__.py"] --> Client["cliente GetProducts<br/>(Price List API)"]
    Client --> Parse["parse do PriceList<br/>por serviço"]
    Parse --> Out["web/public/prices/&lt;região&gt;/&lt;serviço&gt;.json<br/>+ manifest.json"]
```

Regra: o script não depende da stack da API (import-linter, "O script não depende da stack da API").

## 5. `infra/` — módulos Terraform

```mermaid
flowchart TB
    Envs["envs/staging · envs/production"] --> Site["site<br/>S3 + CloudFront + OAC"]
    Envs --> DNS["dns<br/>Route 53 + ACM"]
    Envs --> Auth["auth<br/>Cognito"]
    Envs --> HTTP["http-api<br/>API Gateway + authorizer"]
    Envs --> Fn["functions<br/>Lambdas api e llm-proxy"]
    Envs --> DB["database<br/>DynamoDB"]
    Envs --> Alarms["alarms<br/>CloudWatch + SNS"]
    Bootstrap["bootstrap<br/>estado, OIDC, papéis plan/apply/prices"] -.->|"aplicado à mão pelo autor"| Envs
```

Agentes nunca aplicam nem destroem infra; recursos com dado ou identidade têm `prevent_destroy`; plano com `delete`/`replace` é `needs-human`.
