# Runbook — exclusão de conta

Procedimentos para `DELETE /me` (Issue #55) e para o marcador de conta excluída (#412). Comportamento da rota: `api/README.md`, seção "Exclusão de conta".

O evento de exclusão do log da aplicação (`app.account`) não tem `sub`, `username`, e-mail nem hash: ele se localiza só pelo `request_id`. Os eventos de quota e de estimativa do `llm-proxy` levam o `sub` (ver "O que sobra", abaixo). `<função>` é o nome da função `api` (`terraform output function_names`).

## Conferir uma exclusão pelo `request_id`

O usuário informa o `requestId` do corpo da resposta (ou ele vem do log de acesso).

```bash
aws logs filter-log-events --log-group-name /aws/lambda/<função> \
  --filter-pattern '{ $.request_id = "<request_id>" }' \
  --query 'events[].message' --output text
```

- `account deleted` com `deleted_items`: dados e usuário foram apagados.
- `account deletion incomplete`: veja `stage` (`config`: `USER_POOL_ID` ausente na função; `marker`: falha ao gravar o marcador, nada foi apagado; `data`: falha no DynamoDB; `identity`: falha no Cognito) e `error_type` (código da AWS ou classe do erro).

## 503 repetido

1. Peça ao usuário para tentar de novo; a operação é idempotente e cada repetição continua de onde parou.
2. `stage = config`: confirme que a função `api` recebe `USER_POOL_ID` (`aws lambda get-function-configuration --function-name <função> --query 'Environment.Variables.USER_POOL_ID'`). Correção é por Terraform, feita pelo autor.
3. `stage = marker` ou `stage = data` com `ProvisionedThroughputExceededException`/`ThrottlingException`, ou `stage = identity` com `TooManyRequestsException`: limite temporário da AWS; aguarde e repita.
4. `AccessDeniedException`: o papel da `api` perdeu `dynamodb:PutItem`, `dynamodb:Query`, `dynamodb:BatchWriteItem` ou `cognito-idp:AdminDeleteUser`; revise o IAM em `infra/`.
5. Persistindo, escale ao autor. Não apague itens ou o usuário à mão sem registrar a decisão.

## Marcador de conta excluída

`DELETE /me` grava `PK = USER#<sub>`, `SK = ACCOUNT#DELETED` com `ttl` de 25 h antes de apagar a partição, e o mantém. Enquanto ele existe, `POST /designs`, `PATCH /designs/{id}`, `POST /designs/{id}/duplicate` e `POST /estimates` respondem 403 `Account deleted` para aquele `sub`, sem gravar, sem consumir quota e sem chamar a LLM. Leituras, `DELETE /designs/{id}` e `GET /quota` não leem o marcador.

Eventos de log (logger `app.account`, sem `sub`; localize pelo `request_id` no grupo da função que atendeu: `api` para designs, `llm-proxy` para `POST /estimates`):

- `write refused for deleted account` (WARNING): escrita recusada com 403. Esperado nos minutos seguintes a uma exclusão, enquanto o access token antigo vale (até 15 min).
- `deleted account check failed` (ERROR, com `error_type`): a leitura do marcador falhou e a escrita respondeu 503. Mesmo tratamento do item 3 de "503 repetido" para limite temporário; `AccessDeniedException` na função `api` é perda de `dynamodb:GetItem` em `USER#*`, e no `llm-proxy` é a política `Quota` deixando de permitir `GetItem` com projeção `SK` (revise `infra/modules/functions/iam.tf`).

Conferir se um `sub` tem marcador (o `sub` vem de quem pede, nunca do log da aplicação; `<tabela>` é o `TABLE_NAME` da função: `aws lambda get-function-configuration --function-name <função> --query 'Environment.Variables.TABLE_NAME'`):

```bash
aws dynamodb get-item --table-name <tabela> --consistent-read \
  --key '{"PK": {"S": "USER#<sub>"}, "SK": {"S": "ACCOUNT#DELETED"}}'
```

Item presente: a conta foi excluída e as escritas são recusadas; `ttl` é o epoch em que ele vence. Marcador vencido e ainda não removido pelo DynamoDB continua recusando. Não apague o marcador à mão: sem ele, um access token ainda válido volta a recriar itens da conta excluída.

## Restauração por PITR (procedimento manual)

Restaurar a tabela de produção por PITR traz de volta os itens de contas já excluídas. Os marcadores restaurados podem já estar com `ttl` vencido e ser removidos logo depois. Depois de qualquer restauração:

1. Não restaure por cima da tabela de produção: restaure para uma tabela nova e copie só os itens necessários. O log não identifica o usuário (de propósito), então não há como reexecutar automaticamente as exclusões feitas depois do ponto restaurado; copiar a tabela inteira traria de volta dados de contas excluídas. Como tratar esse caso é decisão pendente do autor.
2. Registre a restauração e as contas reprocessadas na Issue do incidente.

O PITR guarda dados por 35 dias (padrão do DynamoDB: `infra/modules/database` liga o PITR sem definir `recovery_period_in_days`); um dado apagado continua recuperável nesse prazo e some sozinho ao fim dele. A política de privacidade precisa citar esse período (marcador `[CONFERIR: PERÍODO DE RECUPERAÇÃO DO BANCO]`, PR #199, pendente do autor).

## O que sobra depois da exclusão

- O marcador `ACCOUNT#DELETED`, com o `sub` na chave, por 25 h mais o tempo que o DynamoDB leva para remover itens com `ttl` vencido.
- A quota global (`PK = GLOBAL`), que não é do usuário.
- Backups de PITR em produção, por 35 dias (seção acima).
- Logs por 7 dias (seção abaixo).
- O que já foi enviado à Anthropic nas estimativas.
- Raro: uma escrita que passou pela checagem do marcador antes de ele ser gravado e terminou depois da conferência final da exclusão (janela de milissegundos) fica na partição: contador de quota some pelo `ttl` de 35 dias; design não tem `ttl`. Não apague à mão sem registrar a decisão.

## Retenção de logs

Os logs da aplicação e o log de acesso do API Gateway têm retenção de 7 dias (padrão de `log_retention_days` em `infra/modules/functions` e `infra/modules/http-api`) O log da aplicação não tem e-mail. O evento da exclusão (`app.account`) não leva `sub`; os eventos de quota e de estimativa do `llm-proxy` (`app.quota`, `app.estimate`) levam o `sub`, pseudônimo, e ficam até a retenção vencer. O log de acesso do API Gateway (`infra/modules/http-api/stage.tf`) registra o `sub` de toda requisição autenticada, inclusive do `DELETE /me`: depois da exclusão, esse pseudônimo ainda aparece ali até a retenção vencer.
