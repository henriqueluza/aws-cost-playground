# Processo de desenvolvimento

Como o Cost Playground for AWS foi construído: da ideia ao incremento integrado. O projeto foi desenvolvido por uma "software house" de agentes de IA (Claude Code) orientada e revisada pelo autor, com regras escritas em `CLAUDE.md`, `.claude/rules/` e nas skills de `.claude/skills/`.

## Documentos do processo

| Documento | Para quê |
|---|---|
| [Hipóteses priorizadas](hipoteses-priorizadas.md) | O que acreditávamos, como validar e em que ordem (ICE) |
| [Histórias de usuário](historias-de-usuario.md) | Personas e 23 histórias com critérios de aceite, ligadas a F1–F32 |
| [Definição de Preparado e de Pronto](definicao-de-pronto.md) | Quando uma Issue pode começar e quando um incremento está pronto |
| [Registro de incrementos (go/no-go)](registro-de-incrementos-go-no-go.md) | Os 8 incrementos, o que entrou e a decisão de cada um |
| [Guia de reprodução](guia-de-reproducao.md) | Rodar, demonstrar e testar do zero, com o registro de quem testou |
| [Retrospectiva e lições aprendidas](retrospectiva-e-licoes-aprendidas.md) | O que funcionou, o que não funcionou e as ações |

Entradas do processo: [discovery](../discovery/aws-cost-playground.md) → [ADR-0001](../architecture/aws-cost-playground/ADR-0001-stack.md) → [PRD](../product/aws-cost-playground/PRD.md).

## Etapas

```mermaid
flowchart LR
    D["Discovery<br/>9 perguntas"] --> G1{"Gate 1<br/>arquitetura"}
    G1 --> ADR["ADR-0001<br/>stack e nível"]
    ADR --> G2{"Gate 2<br/>escopo"}
    G2 --> PRD["PRD<br/>F1–F32, 7 épicos"]
    PRD --> Issues["Issues com<br/>critérios de aceite"]
    Issues --> G3{"Gate 3<br/>sprint-planning"}
    G3 --> Loop["Ciclo Issue → PR<br/>(abaixo)"]
    Loop --> Inc["Incremento<br/>go / no-go"]
    Inc --> Loop
    Inc --> Rel["Versão v1.0"]
```

## Ciclo de uma Issue

```mermaid
sequenceDiagram
    autonumber
    actor Autor
    participant Fila as Fila (labels)
    participant Agente as Agente implementador
    participant CI as GitHub Actions
    participant Rev as Revisão automática
    Autor->>Fila: agent:authorized + status:ready
    Fila->>Agente: dispatch (Depende de #N fechadas)
    Agente->>Agente: branch issue-N-*, engineering-standards, testes
    Agente->>Agente: qa-tester + security-scan + insecure-defaults
    Agente->>CI: PR pequeno (size:xs/s/m) com handoff
    CI->>CI: validate · security · terraform · pr-size · e2e
    CI->>Rev: review-pr (code, security, qa, ui, seo, compliance, devops)
    alt bloqueante
        Rev-->>Agente: changes-requested
        Agente->>Rev: address-review + re-review
    end
    Rev-->>Autor: review:approved
    Autor->>CI: merge em main (ou auto-merge)
    CI->>CI: deploy em staging
    Autor->>CI: deploy-production (disparo manual)
```

## Papéis

| Papel | Quem | Responsabilidade |
|---|---|---|
| Autor (dono do produto) | humano | Gates, decisões de custo e segurança, `agent:authorized`, merge, produção, tarefas na AWS |
| Agente implementador | Claude Code (`implement-issue`) | Uma Issue → uma branch → um PR, com testes e handoff |
| Revisores | subagentes (`review-pr`) | code-reviewer, security-reviewer, qa-tester e, conforme o diff, ui, seo, compliance e devops |
| Depuração | subagente `debugger` | Causa raiz antes de qualquer correção quando um check falha duas vezes |
| Documentação | subagente `docs-writer` | Docs no mesmo PR da mudança |

## Ferramentas e artefatos

- **GitHub Issues + labels** como quadro: `status:*`, `size:*`, `area:*`, `exec:*`, `needs-human`, `blocked`, `security:sensitive`.
- **Template de Issue** (`.github/ISSUE_TEMPLATE/feature.yml`) e **template de PR** (`.github/pull_request_template.md`) com a Definição de Pronto em checklist.
- **Handoffs** em [`docs/handoff/`](../handoff/): um por Issue, com estado, decisões, próximo passo e testes pendentes.
- **Workflows**: `validate`, `security` (semgrep + gitleaks), `terraform` (plan + plan-guard), `pr-size`, `review-pr`, `export-validate`, `prices` (catálogo semanal), `deploy-staging`, `deploy-production`.
