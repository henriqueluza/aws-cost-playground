"""Marcador de conta excluída (#412, opção b da #284): fecha a janela do access token.

O authorizer do API Gateway aceita o access token até ele expirar, mesmo depois de `DELETE /me`.
A exclusão grava `PK = USER#<sub>`, `SK = ACCOUNT#DELETED` com `ttl` antes de apagar a partição, e
as rotas de escrita (criar, atualizar e duplicar design, pedir estimativa) recusam o `sub` marcado
com 403 antes de gravar, consumir quota ou chamar a LLM (`ensure_active`). Custo: um `GetItem`
por escrita com corpo válido.

O `GetItem` leva projeção só de `SK`: é o que a política `Quota` do papel do `llm-proxy`
(`infra/modules/functions/iam.tf`) deixa passar. Falha da leitura recusa a escrita (503).
"""

import logging
from typing import Any

from botocore.exceptions import BotoCoreError, ClientError
from fastapi import HTTPException

from app.auth import SUB_PATTERN
from app.dynamo import get_table

MARKER_SK = "ACCOUNT#DELETED"
MARKER_TTL_SECONDS = 25 * 60 * 60
"""Acima da validade máxima que o Cognito permite para o access token (1 dia), não só dos 15 min
configurados hoje em `infra/modules/auth`: aumentar a validade não reabre a janela."""
_logger = logging.getLogger("app.account")


class AccountDeleted(HTTPException):
    """403 com detalhe fixo: o token é válido, mas a conta foi excluída."""

    def __init__(self) -> None:
        super().__init__(403, "Account deleted")


class MarkerUnavailable(HTTPException):
    """503 sem detalhe: sem saber se a conta foi excluída, a escrita não é autorizada."""

    def __init__(self) -> None:
        super().__init__(503)


def marker_key(sub: str) -> dict[str, str]:
    # O `sub` vira chave de partição: o formato é conferido de novo, como nos repositórios.
    if not SUB_PATTERN.fullmatch(sub):
        raise ValueError("invalid user id")
    return {"PK": f"USER#{sub}", "SK": MARKER_SK}


def is_deleted(table: Any, sub: str) -> bool:
    """`True` se o marcador existe. Leitura consistente: a exclusão acabou de gravá-lo.

    Um marcador com `ttl` vencido que o DynamoDB ainda não removeu continua contando: o `sub`
    de um usuário excluído não volta a existir no Cognito.
    """
    response = table.get_item(Key=marker_key(sub), ConsistentRead=True, ProjectionExpression="SK")
    return isinstance(response, dict) and "Item" in response


def ensure_active(user_id: str) -> None:
    """Recusa a escrita de conta excluída: 403. Leitura com falha, 503 (falha fechada).

    Chame na primeira linha do handler: o corpo já foi validado (422 não custa leitura) e nada
    foi gravado, consumido nem enviado à LLM.
    """
    try:
        deleted = is_deleted(get_table(), user_id)
    except (BotoCoreError, ClientError) as exc:
        code = exc.response.get("Error", {}).get("Code") if isinstance(exc, ClientError) else None
        error_type = code if isinstance(code, str) else type(exc).__name__
        _logger.error("deleted account check failed", extra={"error_type": error_type[:64]})
        raise MarkerUnavailable from None
    if deleted:
        # Sem `sub`, como o evento da exclusão: o `request_id` localiza a requisição.
        _logger.warning("write refused for deleted account")
        raise AccountDeleted
