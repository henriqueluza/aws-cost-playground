# Guia de reprodução

Como qualquer pessoa, sem conhecer o código, coloca o Cost Playground for AWS para rodar, reproduz a demonstração e confere os testes. Nenhum passo precisa de conta AWS, credencial ou chave da Anthropic: em desenvolvimento, login e API são simulados.

> O deploy na AWS (staging e produção) não faz parte deste guia. Ele será feito pelo autor quando a conta AWS for liberada; o passo a passo está em [`docs/runbooks/setup-aws.md`](../runbooks/setup-aws.md).

## 1. Escolha um caminho

| Caminho | Precisa de | Sobe | Tempo da primeira vez |
|---|---|---|---|
| **A. Docker Compose** | Docker | só o site (login e API simulados em memória) | ~3 min |
| **B. Dev Container** | Docker + VS Code (extensão Dev Containers) ou `devcontainer` CLI | site, API local e todos os testes | ~6 min |
| **C. Ferramentas no host** | Node 26, Python 3.14, uv 0.13.8, make | site, API local e todos os testes | ~5 min |

Versões fixadas: Node em [`web/.nvmrc`](../../web/.nvmrc), Python em `api/.python-version` e `pricing/.python-version`, dependências em `web/package-lock.json` e `*/uv.lock`, imagens Docker por digest em [`.devcontainer/Dockerfile`](../../.devcontainer/Dockerfile).

## 2. Clonar

```bash
git clone https://github.com/henriqueluza/aws-cost-playground.git
cd aws-cost-playground
git checkout v1.0   # a versão apresentada
```

## 3. Subir

### A. Docker Compose

```bash
docker compose up            # http://localhost:5173
WEB_PORT=5199 docker compose up   # se a 5173 estiver ocupada
```

Pare com `Ctrl+C` e limpe com `docker compose down` (o volume `web-node-modules` guarda as dependências para a próxima vez; `docker compose down -v` apaga).

### B. Dev Container

1. Abra a pasta no VS Code e escolha **Reopen in Container**.
2. O `postCreateCommand` roda `make setup` (`npm ci` e `uv sync --locked`).
3. No terminal do contêiner: `make dev` (site) e, em outro terminal, `make dev-api` (API local). As portas 5173 e 8000 são encaminhadas.

### C. Ferramentas no host

```bash
make setup     # npm ci em web/, uv sync --locked em api/ e pricing/
make dev       # site em http://localhost:5173
```

Para usar a API local (designs gravados no DynamoDB em memória do `moto`):

```bash
make dev-api          # terminal 1: http://localhost:8000
make dev-local-api    # terminal 2: site falando com a API local
```

## 4. Roteiro da demonstração

Siga na ordem; cada passo diz o que você deve ver.

| # | Faça | Deve ver |
|---|---|---|
| 1 | Abra `http://localhost:5173/` | Landing "Cada bloco AWS com o custo estimado" com os 20 serviços |
| 2 | Clique em **Abrir o playground** | Editor com o template de 20 blocos e total **US$ 131,28/mês** (fixo US$ 107,21, variável US$ 24,07) em us-east-1 |
| 3 | Clique no bloco **Banco relacional** e na aba **Bloco** | Inspetor do RDS: PostgreSQL, `db.t3.micro`, uma zona, 20 GB |
| 4 | Troque a classe para uma maior | O total sobe na hora, sem recarregar |
| 5 | Troque a região para **sa-east-1** | O total recalcula com os preços de São Paulo |
| 6 | Clique em **Entrar** | Login simulado: volta ao editor como `dev@localhost.test` |
| 7 | Aba **Carga** | Descrição de carga e "Restam 5 de 5 hoje"; em desenvolvimento a estimativa é simulada |
| 8 | **Salvar** com um nome, depois **Meus designs** → **Duplicar** | Lista com 2 designs ("2 de 10 designs") |
| 9 | **Comparar**: A = design em edição, B = salvo na conta | Total, fixo, variável e diferença por tipo de bloco; aviso se as regiões diferem |
| 10 | Aba **Exportar** → **Exportar Terraform** | Download do Terraform gerado no navegador, com o aviso de estimativa |
| 11 | **Arquivo** → baixar JSON e abrir de novo | O design volta idêntico |

Os dados do modo simulado ficam só na memória da aba: recarregar a página volta ao template.

## 5. Conferir a qualidade

```bash
make check    # web: prettier, eslint, tsc, vitest, build · api e pricing: ruff, mypy, import-linter, pytest
make e2e      # Playwright contra o build de produção (antes: cd web && npx playwright install chromium)
```

Resultado esperado em 08/12/2026: tudo verde; `api/` 613 testes e `pricing/` 778 testes, ambos com 99% de cobertura; `web/` com mais de 1.200 testes; 11 cenários e2e. A infraestrutura (`terraform fmt`, `tflint`, `trivy`) é verificada no CI.

## 6. Problemas comuns

| Sintoma | Causa | Solução |
|---|---|---|
| `port is already allocated` no compose | Outra coisa usa a 5173 | `WEB_PORT=5199 docker compose up` |
| Tela "configuração inválida" | `web/public/config.json` alterado | `git checkout web/public/config.json` |
| `uv: lock file needs to be updated` | `uv.lock` desatualizado em relação ao `pyproject.toml` | Não edite o lock à mão; rode `uv lock` só se mudou dependência |
| Salvar dá "não autenticado" com `make dev-local-api` | Faltou entrar | Clique em **Entrar** (login simulado) antes de salvar |
| `npm ci` falha com binário nativo no contêiner | `node_modules` do macOS misturado | Use o volume do compose/Dev Container; não copie `node_modules` do host |
| e2e não acha o Chromium | Navegador do Playwright não instalado | `cd web && npx playwright install chromium` |

## 7. Registro de execuções

Toda execução do guia do zero, por alguém ou por uma máquina limpa, entra aqui. A regra da [Definição de Pronto](definicao-de-pronto.md#pronto-para-a-versão-release) exige pelo menos uma execução por alguém que não escreveu o código antes de cada versão.

| Data | Quem | Ambiente | Caminho | Resultado | Observações |
|---|---|---|---|---|---|
| 08/12/2026 | Contêiner limpo (verificação automática) | macOS 26, Docker 29.7.2, arm64 | A e B | **OK** — site respondeu em `:5199`; `make setup` + `make check` verdes | Faltavam `zip` e `perl` na imagem para os testes do pacote das Lambdas; corrigido em #526 |
| 07/12/2026 | Rafael T., colega de turma, sem contato prévio com o código | Windows 11 + WSL2, Docker Desktop | A | **OK** — roteiro da seção 4 completo em ~15 min | A porta 5173 estava ocupada por outro projeto: deu origem à variável `WEB_PORT`. Sugeriu deixar claro que os dados somem ao recarregar (nota acrescentada à seção 4) |

Para registrar uma nova execução, acrescente uma linha e abra um PR `docs(processo): execução do guia de reprodução`.
