# Documentação

Índice de tudo o que está em `docs/`. Comece pelo [README da raiz](../README.md) para a visão geral.

## Produto

| Documento | Conteúdo |
|---|---|
| [Discovery](discovery/aws-cost-playground.md) | Objetivo, problema, usuários, restrições, critério de MVP pronto |
| [PRD](product/aws-cost-playground/PRD.md) | Métricas de sucesso, escopo F1–F32, épicos, prazo, riscos |
| [PRODUCT.md](../PRODUCT.md) | Posicionamento e voz do produto |
| [Cenários de referência](scenarios.md) | Os 3 cenários usados para calibrar o motor e o export |

## Processo

| Documento | Conteúdo |
|---|---|
| [Visão do processo](processo/README.md) | Etapas, ciclo Issue → PR, papéis e ferramentas |
| [Hipóteses priorizadas](processo/hipoteses-priorizadas.md) | Hipóteses com nota ICE, validação e resultado |
| [Histórias de usuário](processo/historias-de-usuario.md) | Personas e histórias com critérios de aceite |
| [Definição de Preparado e de Pronto](processo/definicao-de-pronto.md) | DoR e DoD do projeto |
| [Registro de incrementos (go/no-go)](processo/registro-de-incrementos-go-no-go.md) | Incrementos I0–I7 e decisões |
| [Guia de reprodução](processo/guia-de-reproducao.md) | Rodar e demonstrar do zero, com registro de execuções |
| [Retrospectiva e lições aprendidas](processo/retrospectiva-e-licoes-aprendidas.md) | Números, o que funcionou, lições e ações |
| [Handoffs](handoff/) | Um por Issue: estado, decisões, próximo passo |
| [Kit de agentes](kit-de-agentes.md) | Regras, skills, subagentes e workflows que vieram do template |

## Arquitetura

| Documento | Conteúdo |
|---|---|
| [ADR-0001 — Stack, arquitetura e hospedagem](architecture/aws-cost-playground/ADR-0001-stack.md) | Decisões, modelo de dados (DynamoDB), segurança, custo, alternativas |
| [C4 — contexto](architecture/aws-cost-playground/C4-context.md) | Sistema e vizinhos |
| [Diagrama de camadas](architecture/aws-cost-playground/diagrama-de-camadas.md) | Camadas de `web/`, `api/`, `pricing/`, `infra/` e regras de dependência |
| [Máquinas de estado](architecture/aws-cost-playground/maquinas-de-estado.md) | Salvamento, catálogo, estimativa, quota, design, sessão, Issue/PR |
| [Documento do design](architecture/aws-cost-playground/design-document.md) | Contrato do JSON do design |
| [Contrato de blocos e arestas](architecture/aws-cost-playground/block-contract.md) | `contracts/blocks.json` e `edges.json` |
| [Estimativa de custo](architecture/aws-cost-playground/cost-estimate.md) | Como o motor calcula |
| [Catálogo de preços](architecture/aws-cost-playground/price-catalog.md) | Formato e geração do catálogo |
| [Export Terraform](architecture/aws-cost-playground/terraform-export.md) | Como o export é gerado |
| [Infraestrutura](infra.md) | Visão da infra em Terraform |

## Segurança e operação

| Documento | Conteúdo |
|---|---|
| [Revisão de segurança](security/revisao.md) | Ameaças T1–T6, achados e testes, duas rodadas (antes/depois) |
| [Runbooks](runbooks/README.md) | Setup da AWS, guardrails de custo, rollback, rotação de segredos, alarmes, exclusão de conta |

## Design

| Documento | Conteúdo |
|---|---|
| [DESIGN.md](../DESIGN.md) | Sistema visual e tokens |
| [Referências](design/) | Landing, marca e navbar |

## Versões

| Documento | Conteúdo |
|---|---|
| [CHANGELOG](../CHANGELOG.md) | Histórico de versões |
| [Notas da v1.0](releases/v1.0.md) | O que a primeira versão entrega |
