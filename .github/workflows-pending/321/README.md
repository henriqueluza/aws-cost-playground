# Workflows da #321 (pendentes)

O ambiente do agente nega a edição de `.github/workflows/`. Os dois arquivos aqui são os
workflows completos, já chamando os scripts de `scripts/`. Para ativar, na raiz do repositório:

```bash
cp .github/workflows-pending/321/deploy-staging.yml .github/workflows/deploy-staging.yml
cp .github/workflows-pending/321/deploy-production.yml .github/workflows/deploy-production.yml
git rm -r .github/workflows-pending/321
```

Mudanças em relação aos vivos: só o corpo `run:` dos passos `package`, `terraform`, `functions`,
`site`, `config`, `invalidate` (os dois) e `smoke` (staging, que passa a usar
`scripts/smoke-test.sh` e a conferir também `/prices/manifest.json`). Ids, ordem, gatilhos,
permissões e `env` não mudam. Os testes passam antes e depois do `cp`.
