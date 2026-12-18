# Workflows pendentes

`terraform.yml` (Issue #400) adiciona ao `paths` os caminhos do outro lado dos contratos
testados em `infra/tools/tests`. O agente não pode gravar em `.github/workflows/`; o autor move:

```bash
git mv .github/workflows-pending/terraform.yml .github/workflows/terraform.yml
git rm .github/workflows-pending/README.md
```
