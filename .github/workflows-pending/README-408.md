# Patch pendente da #408

O agente não pode gravar em `.github/workflows/` (negado nas permissões). O autor aplica:

```bash
git apply .github/workflows-pending/408.patch
git rm .github/workflows-pending/408.patch .github/workflows-pending/README-408.md
```

Mudanças: texto do plan-guard cita importação (terraform, deploy-staging, deploy-production);
`paths` do `terraform.yml` ganha `validate.yml`, `.github/pr-size-ignore` e `scripts/pr-size.py`;
comentário de `build-functions.sh` cita os dois testes de deploy.
