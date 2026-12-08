# Definição de Preparado e Definição de Pronto

Os dois acordos que valem para toda Issue e todo PR do projeto, de humanos e de agentes. A Definição de Pronto é verificada em três lugares: no checklist do [template de PR](../../.github/pull_request_template.md), nos checks obrigatórios do GitHub e na revisão automática (`review-pr`).

## Definição de Preparado (Definition of Ready)

Uma Issue só entra na fila (`status:ready`) quando:

1. **Tem um propósito único** e um tipo (`feat`, `fix`, `refactor`, `test`, `chore` ou `docs`), com título em Conventional Commits.
2. **Tem critérios de aceite verificáveis**, em lista de checagem, ligados a uma [história de usuário](historias-de-usuario.md) ou a uma funcionalidade do PRD (F1 a F32).
3. **Cabe no orçamento de tamanho**: `size:xs` (≤ 50 linhas), `size:s` (≤ 150) ou `size:m` (≤ 400). `size:l` não é implementável: vira várias Issues ligadas por `Depende de #N`.
4. **Declara dependências** no formato `Depende de #N`; o dispatch só começa quando todas estão fechadas.
5. **Tem área e executor** (`area:*`, `exec:orca` ou `exec:cloud`) e, se toca autenticação, dados pessoais, CI ou segredos, a label `security:sensitive`.
6. **Foi autorizada pelo autor** com `agent:authorized`. Agente nunca aplica essa label em Issue que ele mesmo criou.
7. **Não depende de decisão humana em aberto.** Se depender (custo, contrato pago, segredo, risco aceito), a Issue é `needs-human` e fica fora da fila.

## Definição de Pronto (Definition of Done)

Um incremento está **pronto** quando todos os itens abaixo são verdadeiros.

### Escopo

- [ ] Todos os critérios de aceite da Issue estão marcados e cada um tem **pelo menos um teste** que o comprova.
- [ ] O PR faz uma coisa só, dentro do orçamento da label `size:*` (medido por `scripts/pr-size.py`), sem mudanças de carona.
- [ ] O PR fecha a Issue (`Closes #N`) ou, se é uma fatia, aponta a Issue mãe (`Parte de #N`) e as continuações existem.

### Código e arquitetura

- [ ] Segue o nível de arquitetura do [ADR-0001](../architecture/aws-cost-playground/ADR-0001-stack.md): `clean` no `web/` (ui → hooks → application → model), `simple` na `api/` e no `pricing/`. Ver [diagrama de camadas](../architecture/aws-cost-playground/diagrama-de-camadas.md).
- [ ] O motor de preço (`web/src/features/pricing/{application,model}`) continua TypeScript puro: sem React, React Flow nem `fetch`.
- [ ] Pattern novo só com problema presente, citado no PR.
- [ ] Lint de arquitetura verde (eslint-plugin-boundaries no `web/`, import-linter na `api/` e no `pricing/`).

### Qualidade (checks obrigatórios)

- [ ] `web/`: `prettier --check`, `eslint`, `tsc --noEmit`, `vitest` e `vite build` verdes.
- [ ] `api/` e `pricing/`: `ruff format --check`, `ruff check`, `mypy`, `lint-imports` e `pytest --cov` verdes.
- [ ] `infra/`: `terraform fmt`, `tflint` e `trivy config` verdes; plano sem `delete`/`replace` (senão `needs-human`).
- [ ] E2E do Playwright verdes contra o build de produção quando o PR toca fluxo de tela.
- [ ] Nenhum teste removido, pulado (`skip`) ou enfraquecido para o CI passar.

### Segurança

- [ ] `~/.claude/scripts/security-scan.sh` (semgrep + gitleaks) limpo no último commit; no CI, workflow `security` verde.
- [ ] `static-analysis` e `insecure-defaults` rodados no diff, sem achado crítico ou alto em aberto.
- [ ] Entrada validada (zod no `web/`, Pydantic na `api/`); identidade só pelo `sub` do JWT; resposta da LLM revalidada e sem texto livre exibido.
- [ ] Nenhum segredo em código, log, teste ou commit.
- [ ] Issue `security:sensitive`: ameaças e mitigações descritas no PR.

### Interface (se o PR toca UI)

- [ ] Protocolo de design da casa (`.claude/rules/10-ui-design.md`) aplicado e registrado na seção Design do PR.
- [ ] Acessibilidade WCAG 2.2 AA fora do canvas (teste axe), navegação por teclado no canvas.
- [ ] Página pública: `seo-audit` e `site-compliance` aplicados.

### Revisão

- [ ] Revisão automática concluída com `review:approved` (code-reviewer, security-reviewer, qa-tester e, conforme o diff, ui-reviewer, seo-reviewer, compliance-reviewer, devops-reviewer).
- [ ] Rodadas de `changes-requested` respondidas item a item (`address-review`) com nova revisão (`re-review`).
- [ ] O autor do PR nunca aplica `review:approved` a si mesmo.

### Documentação e passagem de bastão

- [ ] Documentação atualizada no mesmo PR quando muda contrato, schema, comportamento, setup ou operação (README de pasta, ADR, runbook).
- [ ] `docs/handoff/<issue>.md` escrito: estado, decisões, próximo passo e testes pendentes.
- [ ] Execução não assistida: seção "Decisões tomadas sem humano" preenchida no PR.

### Integração

- [ ] Merge em `main` feito pelo autor (ou pelo auto-merge da Issue autorizada), nunca por agente.
- [ ] Depois do merge, o CI publica em **staging**; **produção** só por disparo manual do autor.

## Pronto para a versão (release)

Além do que vale para cada PR, uma versão só sai quando:

- [ ] Os critérios de MVP pronto do [discovery](../discovery/aws-cost-playground.md) estão atendidos ou com pendência explícita.
- [ ] A [revisão de segurança](../security/revisao.md) antes da produção não tem achado crítico ou alto em aberto.
- [ ] O [guia de reprodução](guia-de-reproducao.md) foi seguido do zero por alguém que não escreveu o código.
- [ ] As notas da versão estão em [`docs/releases/`](../releases/) e no `CHANGELOG.md`.
- [ ] O incremento tem decisão **go** registrada no [registro de incrementos](registro-de-incrementos-go-no-go.md).
