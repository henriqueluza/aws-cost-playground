# Changelog

Formato baseado em [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/); versões seguem [SemVer](https://semver.org/lang/pt-BR/).

## [1.0] — 2026-12-08

Primeira versão completa. Notas detalhadas em [docs/releases/v1.0.md](docs/releases/v1.0.md).

### Adicionado

- Editor visual com os 20 serviços do MVP, arestas tipadas, template calculado, região, desfazer/refazer e arquivo JSON (F1–F7).
- Catálogo de preços da AWS Price List API e motor de preço determinístico no navegador, com custos de aresta, free tier e painel de custo (F8–F16).
- Estimativa de carga por linguagem natural com Claude Haiku, override manual, aviso de desatualização e quotas diárias (F17–F21).
- Conta com Cognito, designs salvos, conflito entre abas, exclusão de conta, privacidade e termos (F22–F26).
- Export para Terraform e comparação de designs (F27, F28).
- Infraestrutura Terraform, staging e produção, runbooks, logs estruturados e alarmes (F29–F32).
- Landing, marca, tema claro/escuro e ícones oficiais da AWS.
- Ambiente reproduzível (Dev Container, Docker Compose, Makefile).
- Documentação de processo: hipóteses, histórias, Definição de Pronto, registro de incrementos, guia de reprodução, retrospectiva, máquinas de estado e diagrama de camadas.

### Segurança

- Duas rodadas de revisão de segurança (ameaças T1–T6); CSP estrita; identidade só pelo `sub` do JWT; saída da LLM revalidada; segredos só no SSM; CI por OIDC.

[1.0]: https://github.com/henriqueluza/aws-cost-playground/releases/tag/v1.0
