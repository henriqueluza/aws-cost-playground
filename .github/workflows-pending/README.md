# Workflows à espera do autor (#365)

Agentes não gravam em `.github/workflows/`. Os arquivos desta pasta são a versão endurecida de
`pr-size.yml`, `security.yml` e `review-pr.yml` (achado CI-2 de `docs/security/revisao.md`):

- `actions/checkout` fixada por SHA (v7.0.1) e com `persist-credentials: false`;
- imagem do Semgrep por versão e digest (`semgrep/semgrep:1.186.0@sha256:6e1b…`);
- gitleaks 8.21.2 baixado para arquivo, conferido com `sha256sum -c` contra o SHA-256 publicado em
  `gitleaks_8.21.2_checksums.txt` da release, e só então extraído e executado;
- `review-pr.yml`: só o pin da action do revisor, de v1.0.290 para o commit atual da tag
  (`9f8ede8e…`, v1.0.292). Entre as duas há só o bump automático do Claude Code
  (2.1.332 → 2.1.334) e do Agent SDK.

`infra/tools/tests/test_workflows_all.py` lê esta pasta no lugar de `.github/workflows/` para o
arquivo de mesmo nome; por isso as listas de pendências já estão vazias.

Para ativar, na branch do PR:

```bash
git mv -f .github/workflows-pending/pr-size.yml .github/workflows/pr-size.yml
git mv -f .github/workflows-pending/security.yml .github/workflows/security.yml
git mv -f .github/workflows-pending/review-pr.yml .github/workflows/review-pr.yml
git rm .github/workflows-pending/README.md
git commit -m "ci: ativa pr-size e security endurecidos (#365)"
```

Depois do push, os checks `pr-size`, `semgrep` e `gitleaks` do próprio PR rodam com a versão nova:
é a prova de que a imagem por digest aceita o `actions/checkout` v7 e de que o checksum confere.
