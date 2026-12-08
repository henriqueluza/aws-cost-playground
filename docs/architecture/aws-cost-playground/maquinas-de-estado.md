# Máquinas de estado

Os estados que o produto realmente tem, tirados do código. Cada diagrama cita o arquivo onde o estado é definido; se o código mudar, este documento muda no mesmo PR.

O modelo de dados (itens do DynamoDB) está no [ADR-0001, "Modelo de dados"](ADR-0001-stack.md#modelo-de-dados) e o documento do design em [design-document.md](design-document.md).

## 1. Salvamento do design (editor)

Fonte: `web/src/features/designs/model/saveState.ts` (`SaveStatus`) e `application/saveDesign.ts`.

O estado é **derivado**: compara o documento atual com o último salvo, então nunca fica dessincronizado. A pílula ao lado do nome mostra o texto de cada estado.

```mermaid
stateDiagram-v2
    direction LR
    [*] --> unsaved: design novo ou arquivo aberto
    unsaved --> saving: Salvar (nome)
    saving --> saved: 201/200 (nova versão)
    saving --> unsaved: falha (nunca salvo)
    saving --> dirty: falha (já salvo antes)
    saving --> conflito: 409 version-conflict
    saved --> dirty: qualquer edição
    dirty --> saved: desfazer até igualar o salvo
    dirty --> saving: Salvar
    conflito --> saved: recarregar a versão do servidor
    conflito --> dirty: manter a edição local
    saved --> unsaved: Novo design
```

| Estado | Texto na tela | Regra |
|---|---|---|
| `unsaved` | Não salvo | Nenhum design do servidor vinculado |
| `dirty` | Alterações não salvas | Documento diferente do último salvo (igualdade profunda de JSON) |
| `saving` | Salvando… | Requisição em voo; tem prioridade sobre os outros |
| `saved` | Salvo | Documento igual ao salvo |
| conflito | aviso de conflito | O servidor tem versão mais nova (outra aba); nada é sobrescrito |

## 2. Catálogo de preços

Fonte: `web/src/features/pricing/hooks/usePriceCatalog.ts` (`PriceCatalogState`).

```mermaid
stateDiagram-v2
    direction LR
    [*] --> idle
    idle --> loading: região definida
    loading --> ready: manifest + JSON do serviço válidos (zod)
    loading --> error: rede, 404 ou schema inválido
    error --> loading: retry()
    ready --> loading: troca de região
    ready --> ready: mudança de bloco/atributo/uso (recalcula sem rede)
```

No estado `ready` o motor calcula tudo no navegador; cada bloco fica `priced` ou `unavailable` (`CostStatus`), e um bloco sem preço não derruba o total dos outros.

## 3. Estimativa de carga pela LLM

Fontes: `web/src/features/workload/application/runEstimate.ts` (`EstimateOutcome`), `model/estimateModel.ts` (`Freshness`) e `model/messages.ts` (`EstimateFailure`).

### 3.1 Uma execução de "Re-estimar carga"

```mermaid
stateDiagram-v2
    [*] --> pronto
    pronto --> enviando: clique (logado e com quota)
    enviando --> applied: resposta válida, aplicada ao documento de DEPOIS da chamada
    enviando --> failed: erro tratado
    enviando --> cancelled: a tela saiu antes da resposta
    applied --> pronto
    failed --> pronto
    cancelled --> [*]

    state failed {
        [*] --> tipo
        tipo: sign-in · quota-user · quota-global · unavailable · network · too-large · unusable
    }
```

- `applied`: só ids que ainda existem recebem valor; `overrides` (valores à mão) nunca mudam.
- `failed`: só o `kind` (e, no 429, escopo e `resetsAt`) sai do erro; nenhum texto do servidor ou da LLM é mostrado.
- `cancelled`: a resposta não toca mais a store.

### 3.2 Frescor da estimativa

```mermaid
stateDiagram-v2
    direction LR
    [*] --> never
    never --> fresh: estimativa aplicada
    fresh --> stale: diagrama mudou (impressão digital diferente)
    stale --> fresh: nova estimativa
    stale --> fresh: desfazer até a impressão digital igual
```

A impressão digital é do documento **enviado**: se o diagrama mudou durante a chamada, a estimativa já nasce `stale`.

## 4. Quota diária (servidor)

Fonte: `api/app/quotas/service.py`. Contadores por usuário (`QUOTA#<dia>` em `USER#<sub>`) e global (`GLOBAL`), descontados juntos numa `TransactWriteItems`.

```mermaid
stateDiagram-v2
    direction LR
    state "disponível" as disponivel
    state "esgotada (usuário)" as esgotada_usuario
    state "esgotada (global)" as esgotada_global
    [*] --> disponivel: novo dia UTC
    disponivel --> disponivel: estimativa (usuário < 5 e global < 30)
    disponivel --> esgotada_usuario: 5ª estimativa do usuário
    disponivel --> esgotada_global: 30ª estimativa do dia
    esgotada_usuario --> disponivel: meia-noite UTC
    esgotada_global --> disponivel: meia-noite UTC
```

- Esgotada, a API responde **429** com `scope` (`user` ou `global`) e `resetsAt` (próxima meia-noite UTC); a chamada à Claude API não acontece.
- Diagrama sem nada a estimar não gasta quota (#405).

## 5. Ciclo de vida de um design no servidor

Fontes: `api/app/designs/` e `api/app/account/`. Itens em `USER#<sub>`: metadados `DESIGN#<id>` e documento `DOC#<id>` (#411).

```mermaid
stateDiagram-v2
    state "conta excluída" as conta_excluida
    [*] --> v1: POST /designs (limite de 10 por usuário, doc ≤ 100 KB)
    v1 --> vN: PATCH com expectedVersion = versão atual
    vN --> vN: PATCH (versão + 1)
    vN --> vN: PATCH com versão antiga → 409, nada muda
    v1 --> apagado: DELETE
    vN --> apagado: DELETE
    vN --> duplicado: duplicar → novo design v1
    apagado --> [*]
    vN --> conta_excluida: DELETE /me
    conta_excluida --> [*]: designs, contadores e usuário do Cognito apagados
```

Depois de `DELETE /me`, o marcador `ACCOUNT#DELETED` faz as rotas de escrita recusarem um token que ainda esteja válido (#441).

## 6. Sessão do usuário (web)

Fontes: `web/src/features/auth/` (`authService.ts`, `model/session.ts`, `ui/RequireAuth.tsx`).

```mermaid
stateDiagram-v2
    direction LR
    state "anônimo" as anonimo
    [*] --> anonimo
    anonimo --> redirecionando: Entrar / Criar conta / rota protegida
    redirecionando --> callback: login gerenciado do Cognito (PKCE)
    callback --> autenticado: código trocado, tokens validados
    callback --> erro: state inválido, origem errada, rede
    erro --> anonimo: tentar de novo
    autenticado --> autenticado: refresh do access token (15 min)
    autenticado --> anonimo: Sair (revoga e limpa)
    autenticado --> anonimo: refresh falhou / sem refresh token
```

Em `npm run dev` o login é simulado (`devAuth.ts`) com o mesmo vaivém por `/auth/callback`, sem rede.

## 7. Issue e PR no processo de desenvolvimento

Fonte: labels do repositório e skills `implement-issue`, `review-pr`, `address-review`. Detalhes em [docs/processo](../../processo/README.md).

```mermaid
stateDiagram-v2
    state "em revisão" as em_revisao
    [*] --> rascunho: Issue criada
    rascunho --> needs_human: decisão do autor (custo, segredo, risco)
    rascunho --> blocked: Depende de #N aberto
    rascunho --> ready: autorizada pelo autor (labels)
    needs_human --> ready: autor decide
    blocked --> ready: dependências fechadas
    ready --> in_progress: dispatch (branch issue-N-*)
    in_progress --> em_revisao: PR aberto (review-pr)
    em_revisao --> changes_requested: bloqueante
    changes_requested --> em_revisao: address-review + re-review
    em_revisao --> approved: aprovado pela revisão
    approved --> merged: merge pelo autor / auto-merge
    merged --> [*]: Issue fechada → staging
```
