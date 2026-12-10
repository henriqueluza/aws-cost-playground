# ADR-0002 — Hospedagem em us-east-2

- **Status:** aprovado pelo autor em 2026-12-10 (caminho B da conversa de deploy)
- **Data:** 2026-12-10
- **Substitui em parte:** [ADR-0001](ADR-0001-stack.md), seção "Hospedagem e ambientes" ("região us-east-1")

## Contexto

A conta AWS do projeto foi criada em 2026-12-07 pela nova experiência de cadastro da AWS. Contas desse tipo ficam numa organização gerenciada pela AWS e presas a uma única região, escolhida pelo país do endereço. A documentação da AWS diz que essa região não pode ser alterada ("You cannot modify your AWS Region", [Compare sign-up options](https://docs.aws.amazon.com/accounts/latest/reference/sign-up-for-aws.html)).

Conferido em 2026-12-10 com `aws iam simulate-principal-policy` e chamadas reais:

| Região | Lambda, DynamoDB, S3 (criar bucket), Cognito, API Gateway, SNS, SSM, alarmes do CloudWatch |
|---|---|
| us-east-1 | negados por uma SCP da organização da AWS |
| us-east-2 | permitidos |

IAM, CloudFront, ACM, Route 53, Budgets, CloudWatch Logs e a Price List API são permitidos em us-east-1.

O caminho alternativo era abrir outra conta pelo cadastro "avançado", sem a trava. O autor preferiu manter esta conta e os créditos dela.

## Decisão

- **A hospedagem fica em us-east-2 (Ohio):** buckets de estado e de artefatos, Lambda, DynamoDB, Cognito, API Gateway, SNS, alarmes e o parâmetro do SSM. O provider de todas as raízes (`infra/bootstrap` e `infra/envs/*`) passa a usar `us-east-2`. A mudança entra em três PRs: bootstrap (#528), ambientes e módulos (#529), deploy, runbooks e privacidade (#530). Nada é aplicado antes dos três estarem em `main`.
- **Os certificados do site e do login ficam em us-east-1.** O CloudFront e o domínio próprio do Cognito só aceitam certificado do ACM em us-east-1, e o ACM está liberado lá. O certificado da API fica em us-east-2, porque o domínio regional do API Gateway exige a mesma região da API.
- **O gerador de preços continua chamando a Price List API em us-east-1**, o único endpoint dela.
- **A região que o usuário escolhe para estimar custos não muda.** O produto continua estimando us-east-1 e sa-east-1; isso é dado do produto, não hospedagem.

## Consequências

- O bootstrap ainda não foi aplicado, então não há estado nem recurso para migrar.
- As permissões do ACM no bootstrap valem nas duas regiões (`local.certificate_regions`). Em relação ao ADR-0001, leitura e etiquetagem de certificados ganham us-east-1, sempre limitadas pela tag `environment`; o pedido de certificado já valia em `*`.
- Os workflows de deploy passarão a usar `aws-region: us-east-2` (#530), porque os scripts de deploy chamam Lambda e S3 pela região do ambiente.
- A política de privacidade passará a declarar a hospedagem em us-east-2 (Ohio, Estados Unidos) (#530). A transferência internacional de dados (LGPD, art. 33) continua a mesma.
- Os preços de Lambda, DynamoDB, API Gateway e S3 em us-east-2 são os mesmos de us-east-1, então o teto de US$ 20/mês não muda.
- A latência para o Brasil fica parecida: o site é servido pelo CloudFront, e só as chamadas à API vão até Ohio.
