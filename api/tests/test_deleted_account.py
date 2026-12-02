"""Marcador de conta excluída nas rotas de escrita (#412): um teste por rota, contra o moto.

Com o marcador de `DELETE /me` gravado, o access token ainda válido não cria, atualiza nem duplica
design e não pede estimativa: 403, nada gravado, nenhuma quota consumida, nenhuma chamada à LLM.
"""

import json
from typing import Any

import pytest
from botocore.exceptions import ClientError, EndpointConnectionError
from fastapi import FastAPI

from app.account import marker
from app.account.marker import MARKER_SK, marker_key
from app.config import get_settings
from app.logs import configure_logging
from tests.conftest import invoke, make_event
from tests.test_design_document import ADR
from tests.test_designs import USER_A, USER_B, call, create
from tests.test_estimate_revalidation import BODY
from tests.test_estimates_route import SUB, Harness

DELETED = {
    "type": "about:blank",
    "title": "Forbidden",
    "status": 403,
    "detail": "Account deleted",
    "requestId": "req-test-1",
}
NAME = {"name": "copia"}


def mark(table: Any, sub: str = USER_A) -> None:
    table.put_item(Item=marker_key(sub) | {"ttl": 1})  # `ttl` vencido e ainda na tabela: conta


def partition(table: Any, sub: str = USER_A) -> list[dict[str, Any]]:
    items = table.scan()["Items"]  # só no teste: a API nunca usa Scan
    return sorted((i for i in items if i["PK"] == f"USER#{sub}"), key=lambda i: i["SK"])


def global_counters(table: Any) -> list[dict[str, Any]]:
    return [i for i in table.scan()["Items"] if i["PK"] == "GLOBAL"]


@pytest.fixture
def harness(app: FastAPI, table: Any, monkeypatch: pytest.MonkeyPatch) -> Harness:
    monkeypatch.setenv("LLM_ENABLED", "true")
    get_settings.cache_clear()
    return Harness(app, monkeypatch)


# --- uma rota por teste -----------------------------------------------------------------------


def test_criar_design_recusa_conta_excluida_sem_gravar(app: FastAPI, table: Any) -> None:
    mark(table)
    assert call(app, "POST", "/designs", {"name": "Loja", "doc": ADR}) == (403, DELETED)
    assert [i["SK"] for i in partition(table)] == [MARKER_SK]


def test_corpo_invalido_e_422_antes_do_marcador_e_sem_leitura(app: FastAPI, table: Any) -> None:
    mark(table)
    used: list[str] = []
    events = table.meta.client.meta.events
    events.register("before-call.dynamodb", lambda model, **_: used.append(model.name))
    assert call(app, "POST", "/designs", {"name": "", "doc": ADR})[0] == 422
    assert used == []


def test_atualizar_design_recusa_conta_excluida_sem_gravar(app: FastAPI, table: Any) -> None:
    design = create(app)
    mark(table)
    before = partition(table)
    patch = {"expectedVersion": 1, "name": "depois da exclusao"}
    assert call(app, "PATCH", f"/designs/{design['id']}", patch) == (403, DELETED)
    assert partition(table) == before


def test_duplicar_design_recusa_conta_excluida_sem_gravar(app: FastAPI, table: Any) -> None:
    design = create(app)
    mark(table)
    before = partition(table)
    assert call(app, "POST", f"/designs/{design['id']}/duplicate", NAME) == (403, DELETED)
    assert partition(table) == before


def test_estimativa_recusa_conta_excluida_sem_quota_e_sem_llm(harness: Harness, table: Any) -> None:
    mark(table, SUB)
    status, _, body = harness.post()
    assert (status, body) == (403, DELETED)
    assert harness.calls == []  # nem `prepare`, nem `consume`, nem `estimate`
    assert harness.paid_calls() == 0
    assert [i["SK"] for i in partition(table, SUB)] == [MARKER_SK]  # nenhum contador recriado
    assert global_counters(table) == []


# --- o que o marcador não muda ----------------------------------------------------------------


def test_marcador_de_um_usuario_nao_afeta_outro(app: FastAPI, table: Any) -> None:
    mark(table, USER_B)
    design = create(app)
    assert call(app, "POST", f"/designs/{design['id']}/duplicate", NAME)[0] == 201
    patch = {"expectedVersion": 1, "name": "outro"}
    assert call(app, "PATCH", f"/designs/{design['id']}", patch)[0] == 200


def test_leitura_e_apagar_continuam_e_o_marcador_nao_aparece(app: FastAPI, table: Any) -> None:
    design = create(app)
    mark(table)
    assert call(app, "GET", "/designs")[0] == 200
    assert call(app, "GET", f"/designs/{design['id']}")[0] == 200
    assert call(app, "DELETE", f"/designs/{design['id']}")[0] == 204
    assert call(app, "GET", "/designs") == (200, [])


# --- falha fechada e log ----------------------------------------------------------------------


class BrokenTable:
    def __init__(self, error: Exception) -> None:
        self.error = error

    def get_item(self, **_: Any) -> Any:
        raise self.error


@pytest.mark.parametrize(
    "error",
    [
        ClientError({"Error": {"Code": "AccessDeniedException", "Message": "arn:aws:x"}}, "Get"),
        EndpointConnectionError(endpoint_url="https://dynamodb.internal"),
    ],
    ids=["erro-da-aws", "erro-de-rede"],
)
def test_leitura_do_marcador_com_falha_recusa_a_escrita(
    app: FastAPI,
    table: Any,
    error: Exception,
    monkeypatch: pytest.MonkeyPatch,
    capsys: pytest.CaptureFixture[str],
) -> None:
    configure_logging("INFO")
    monkeypatch.setattr(marker, "get_table", lambda: BrokenTable(error))
    status, body = call(app, "POST", "/designs", {"name": "Loja", "doc": ADR})
    assert status == 503 and "detail" not in body
    assert partition(table) == []
    out = capsys.readouterr().out
    event = next(e for e in map(json.loads, out.splitlines()) if e["logger"] == "app.account")
    assert event["message"] == "deleted account check failed"
    assert event["error_type"] in ("AccessDeniedException", "EndpointConnectionError")
    assert not any(leak in out for leak in (USER_A, "arn:aws", "dynamodb.internal"))


def test_recusa_registra_evento_sem_sub(
    app: FastAPI, table: Any, capsys: pytest.CaptureFixture[str]
) -> None:
    configure_logging("INFO")
    mark(table)
    claims = {"sub": USER_A}
    headers = {"content-type": "application/json"}
    event = make_event(
        "/estimates", method="POST", claims=claims, headers=headers, body=json.dumps(BODY)
    )
    assert invoke(app, event)[0] == 403
    out = capsys.readouterr().out
    lines = [e for e in map(json.loads, out.splitlines()) if e["logger"] == "app.account"]
    assert [(e["level"], e["message"]) for e in lines] == [
        ("WARNING", "write refused for deleted account")
    ]
    assert USER_A not in out


@pytest.mark.parametrize("sub", ["", "a#b", "GLOBAL", "x" * 129])
def test_sub_fora_do_formato_nunca_vira_chave_do_marcador(sub: str) -> None:
    if sub == "GLOBAL":
        assert marker_key(sub)["PK"] == "USER#GLOBAL"  # sempre dentro de `USER#`
        return
    with pytest.raises(ValueError):
        marker_key(sub)
