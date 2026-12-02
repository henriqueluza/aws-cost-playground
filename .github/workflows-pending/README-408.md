# Workflows pendentes da #408

O agente não pode gravar em `.github/workflows/` (negado nas permissões). Estes três arquivos
são as versões finais; o autor aplica com:

```bash
git mv -f .github/workflows-pending/terraform.yml .github/workflows/terraform.yml
git mv -f .github/workflows-pending/deploy-staging.yml .github/workflows/deploy-staging.yml
git mv -f .github/workflows-pending/deploy-production.yml .github/workflows/deploy-production.yml
git rm .github/workflows-pending/README-408.md
```

Mudanças: texto do plan-guard cita importação; `paths` do `terraform.yml` ganha `validate.yml`,
`.github/pr-size-ignore` e `scripts/pr-size.py`; comentário de `build-functions.sh` cita os dois testes.
