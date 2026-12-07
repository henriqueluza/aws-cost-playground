"""Servidor local da API, só para desenvolvimento. Fica fora de `app/` e do zip da Lambda.

Uso, em `api/`: `uv run python -m dev.server` (sobe em http://localhost:8000).

- DynamoDB em memória (`moto`), sem Docker e sem credenciais: nenhuma chamada sai para a AWS.
- A identidade é um `sub` fixo, entregue onde o authorizer do API Gateway entrega os claims
  (`scope["aws.event"]`). `app/auth.py` não muda e o cabeçalho `Authorization` é ignorado.
- Escuta só em 127.0.0.1 e recusa subir dentro da Lambda. O app de produção não é alterado:
  as camadas daqui o embrulham por fora (nada de `dependency_overrides` nem `add_middleware`).
"""

import os
import re
from typing import Any

import boto3
import uvicorn
from moto import mock_aws
from starlette.datastructures import Headers
from starlette.middleware.cors import CORSMiddleware
from starlette.middleware.trustedhost import TrustedHostMiddleware
from starlette.responses import PlainTextResponse
from starlette.types import ASGIApp, Receive, Scope, Send

HOST = "127.0.0.1"
PORT = 8000
TABLE_NAME = "acp-local"
DEV_SUB = "local-dev-user"
LAMBDA_MARKERS = ("AWS_LAMBDA_FUNCTION_NAME", "AWS_EXECUTION_ENV", "LAMBDA_TASK_ROOT")
# Só o Vite local, em qualquer porta. `fullmatch`: `http://localhost:5173.evil.test` não passa.
VITE_ORIGIN = re.compile(r"http://localhost:\d{1,5}")


def refuse_lambda() -> None:
    """A identidade fixa nunca pode valer em produção: na Lambda, o módulo não sobe."""
    if any(os.environ.get(name) for name in LAMBDA_MARKERS):
        raise RuntimeError("dev.server is for local development only; refusing to run on Lambda")


def _dev_event() -> dict[str, Any]:
    claims = {"sub": DEV_SUB, "username": DEV_SUB}
    return {"requestContext": {"authorizer": {"jwt": {"claims": claims}}}}


class DevIdentity:
    """Entrega o `sub` fixo a toda requisição e recusa as de outra origem.

    A identidade local é ambiente (não depende de token), então uma página qualquer aberta no
    navegador poderia escrever aqui com uma requisição "simples", que não passa por preflight.
    Por isso `Origin` presente e fora do Vite local responde 403 antes de chegar à API.
    """

    def __init__(self, app: ASGIApp) -> None:
        self.app = app

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] == "http":
            origin = Headers(scope=scope).get("origin")
            if origin is not None and not VITE_ORIGIN.fullmatch(origin):
                await PlainTextResponse("Origin not allowed", 403)(scope, receive, send)
                return
            scope["aws.event"] = _dev_event()
        await self.app(scope, receive, send)


def local_app(api: ASGIApp) -> ASGIApp:
    """Embrulha a API: Host local (DNS rebinding), CORS do Vite e a identidade fixa."""
    refuse_lambda()
    cors = CORSMiddleware(
        DevIdentity(api),
        allow_origin_regex=VITE_ORIGIN.pattern,
        allow_methods=["GET", "POST", "PATCH", "DELETE"],
        allow_headers=["authorization", "content-type"],  # os mesmos do API Gateway
        max_age=600,
    )
    return TrustedHostMiddleware(cors, allowed_hosts=["localhost", HOST])


def create_table() -> None:
    """Tabela única com as chaves de `infra/modules/database`, no DynamoDB do `moto`."""
    boto3.client("dynamodb").create_table(
        TableName=TABLE_NAME,
        KeySchema=[
            {"AttributeName": "PK", "KeyType": "HASH"},
            {"AttributeName": "SK", "KeyType": "RANGE"},
        ],
        AttributeDefinitions=[
            {"AttributeName": "PK", "AttributeType": "S"},
            {"AttributeName": "SK", "AttributeType": "S"},
        ],
        BillingMode="PAY_PER_REQUEST",
    )


def isolate_from_aws_config() -> None:
    """Nada da AWS de quem desenvolve vale aqui: perfil, token, endpoint, região ou `~/.aws`."""
    for name in [name for name in os.environ if name.startswith("AWS_")]:
        del os.environ[name]
    ignored = {"AWS_CONFIG_FILE": os.devnull, "AWS_SHARED_CREDENTIALS_FILE": os.devnull}
    os.environ.update({"TABLE_NAME": TABLE_NAME, "AWS_DEFAULT_REGION": "us-east-1"} | ignored)


def main() -> None:
    refuse_lambda()  # antes de limpar o ambiente: os marcadores da Lambda são variáveis `AWS_*`
    isolate_from_aws_config()
    # O `mock_aws` põe credenciais falsas no ambiente e intercepta todo o boto3 enquanto o
    # processo vive: DynamoDB em memória e SSM vazio (sem chave, `POST /estimates` dá 503).
    with mock_aws():
        create_table()
        # Só aqui: `app.main` lê as variáveis de ambiente ao ser importado.
        from app.logs import RequestLogMiddleware
        from app.main import create_app

        api = local_app(RequestLogMiddleware(create_app()))
        uvicorn.run(api, host=HOST, port=PORT, access_log=False, lifespan="off")


if __name__ == "__main__":
    main()
