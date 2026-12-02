"""Documento em item próprio (`SK = DOC#<ulid>`, Issue #411), contra o DynamoDB simulado (moto).

Listar e contar leem só os metadados; ler junta os dois itens; as escritas seguem a ordem do
ADR-0001 e cada falha entre as duas deixa um estado que a API sabe ler.
"""

import json
from typing import Any

import pytest
from fastapi import FastAPI

from app.designs import repository, service
from app.designs.errors import StoreUnavailable
from app.designs.schemas import MAX_DOC_BYTES
from app.logs import configure_logging
from tests.test_design_document import ADR, js_size
from tests.test_designs import USER_A, call, create, designs, seed, stored
from tests.test_designs_changes import edited_doc, operations
from tests.test_routes import doc_of_size


@pytest.fixture(autouse=True)
def _dynamo(table: Any) -> None:
    """Todo teste deste arquivo roda com a tabela simulada criada e vazia."""


def doc_item(table: Any, design_id: str) -> dict[str, Any] | None:
    key = {"PK": f"USER#{USER_A}", "SK": f"DOC#{design_id}"}
    item: dict[str, Any] | None = table.get_item(Key=key).get("Item")
    return item


def failing(*_: Any) -> bool:
    raise StoreUnavailable


def test_listar_e_contar_nao_leem_o_item_do_doc(
    app: FastAPI, table: Any, monkeypatch: pytest.MonkeyPatch
) -> None:
    for name in ("a", "b"):
        create(app, name, doc_of_size(MAX_DOC_BYTES))
    pages: list[dict[str, Any]] = []
    query = table.query

    def spy(**kwargs: Any) -> Any:
        pages.append(query(**kwargs))
        return pages[-1]

    monkeypatch.setattr(table, "query", spy)
    assert len(call(app, "GET", "/designs")[1]) == 2
    assert repository.count(USER_A) == 2
    assert [page["ScannedCount"] for page in pages] == [2, 2]  # os dois `DOC#` ficam de fora
    listed = [item for page in pages for item in page.get("Items", [])]  # COUNT não traz itens
    assert listed and all(item["SK"].startswith("DESIGN#") for item in listed)


def test_criar_grava_o_doc_antes_dos_metadados(app: FastAPI, table: Any) -> None:
    used = operations(table)
    design = create(app)
    # marcador de conta excluída (#412), conta, doc, metadados, reconta
    assert used == ["GetItem", "Query", "UpdateItem", "PutItem", "Query"]
    assert json.loads(doc_item(table, design["id"])["doc"]) == ADR  # type: ignore[index]


def test_ler_junta_os_dois_itens(app: FastAPI, table: Any) -> None:
    design = create(app)
    used = operations(table)
    assert call(app, "GET", f"/designs/{design['id']}") == (200, design)
    assert used == ["GetItem", "GetItem"]


def test_renomear_nao_regrava_o_doc(app: FastAPI, table: Any) -> None:
    design = create(app)
    before = doc_item(table, design["id"])
    used = operations(table)
    status, renamed = call(
        app, "PATCH", f"/designs/{design['id']}", {"expectedVersion": 1, "name": "n"}
    )
    assert (status, renamed["version"], renamed["doc"]) == (200, 2, ADR)
    # marcador (#412), escrita condicional, leitura do doc
    assert used == ["GetItem", "UpdateItem", "GetItem"]
    assert doc_item(table, design["id"]) == before


def test_atualizar_doc_grava_os_dois_itens_na_mesma_versao(app: FastAPI, table: Any) -> None:
    design = create(app)
    path = f"/designs/{design['id']}"
    call(app, "PATCH", path, {"expectedVersion": 1, "name": "n"})
    status, updated = call(app, "PATCH", path, {"expectedVersion": 2, "doc": edited_doc()})
    assert (status, updated["version"]) == (200, 3)
    (meta,) = designs(table)
    stored_doc = doc_item(table, design["id"])
    assert stored_doc is not None
    assert (meta["docVersion"], stored_doc["version"]) == (3, 3)
    assert json.loads(stored_doc["doc"]) == edited_doc()
    assert call(app, "GET", path) == (200, updated)


def test_doc_que_nao_chegou_e_503_e_depois_do_prazo_vale_o_anterior(
    app: FastAPI, table: Any, monkeypatch: pytest.MonkeyPatch, capsys: pytest.CaptureFixture[str]
) -> None:
    """A segunda escrita do PATCH falha: os metadados já avançaram, o `doc` ficou no anterior."""
    configure_logging("INFO")
    design = create(app)
    path = f"/designs/{design['id']}"
    with monkeypatch.context() as patch:
        patch.setattr(repository, "put_doc", failing)
        assert call(app, "PATCH", path, {"expectedVersion": 1, "doc": edited_doc()})[0] == 503
    assert call(app, "GET", path)[0] == 503  # a escrita ainda pode estar a caminho
    assert call(app, "GET", "/designs")[1][0]["version"] == 2  # a lista segue legível

    monkeypatch.setattr(service, "PENDING_DOC_SECONDS", 0)
    status, settled = call(app, "GET", path)
    assert (status, settled["version"], settled["doc"]) == (200, 2, ADR)
    assert (settled["region"], settled["sizeBytes"]) == (design["region"], js_size(ADR))
    assert '"error_type": "StaleDoc"' in capsys.readouterr().out
    # O cliente salva de novo a partir do que leu, e os dois itens voltam a concordar.
    status, saved = call(app, "PATCH", path, {"expectedVersion": 2, "doc": edited_doc()})
    assert (status, saved["version"], doc_item(table, design["id"])["version"]) == (200, 3, 3)  # type: ignore[index]


def test_atualizacao_mais_antiga_nao_desfaz_o_doc_de_uma_mais_nova(app: FastAPI) -> None:
    design = create(app)
    newer = json.dumps(edited_doc())
    assert repository.put_doc(USER_A, design["id"], newer, 3)
    assert not repository.put_doc(USER_A, design["id"], json.dumps(ADR), 2)
    assert repository.get_doc(USER_A, design["id"]) == {"doc": newer, "version": 3}


def test_metadados_que_falham_na_criacao_nao_deixam_doc(
    app: FastAPI, table: Any, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr(repository, "put_new", failing)
    assert call(app, "POST", "/designs", {"name": "n", "doc": ADR})[0] == 503
    assert stored(table) == []


def test_id_de_design_antigo_nao_e_apagado_na_colisao(
    app: FastAPI, table: Any, monkeypatch: pytest.MonkeyPatch
) -> None:
    (legacy,) = seed(1)  # sem item `DOC#`: o `doc` da criação nova grava, os metadados não
    monkeypatch.setattr(service, "new_design_id", lambda: legacy)
    assert call(app, "POST", "/designs", {"name": "n", "doc": ADR})[0] == 500
    assert [item["name"] for item in designs(table)] == ["s"]  # e nenhum `DOC#` sobrou


def test_apagar_remove_os_metadados_e_depois_o_doc(app: FastAPI, table: Any) -> None:
    design = create(app)
    keys: list[str] = []
    table.meta.client.meta.events.register(
        "provide-client-params.dynamodb.DeleteItem",
        lambda params, **_: keys.append(params["Key"]["SK"]),
    )
    assert call(app, "DELETE", f"/designs/{design['id']}") == (204, None)
    assert keys == [f"DESIGN#{design['id']}", f"DOC#{design['id']}"]
    assert stored(table) == []


@pytest.mark.parametrize("doc_version", [None, 2], ids=["sem-doc", "doc-a-frente"])
def test_doc_ausente_ou_a_frente_dos_metadados_e_500(
    app: FastAPI, table: Any, doc_version: int | None
) -> None:
    design = create(app)
    key = {"PK": f"USER#{USER_A}", "SK": f"DOC#{design['id']}"}
    if doc_version is None:
        table.delete_item(Key=key)
    else:
        table.update_item(
            Key=key,
            UpdateExpression="SET version = :v",
            ExpressionAttributeValues={":v": doc_version},
        )
    assert call(app, "GET", f"/designs/{design['id']}")[0] == 500


def test_design_anterior_a_411_e_lido_e_migra_ao_salvar_o_doc(app: FastAPI, table: Any) -> None:
    (legacy,) = seed(1)
    path = f"/designs/{legacy}"
    used = operations(table)
    assert call(app, "GET", path)[0] == 200
    assert used == ["GetItem"]  # o `doc` está nos metadados
    assert call(app, "PATCH", path, {"expectedVersion": 1, "name": "n"})[1]["name"] == "n"
    status, updated = call(app, "PATCH", path, {"expectedVersion": 2, "doc": edited_doc()})
    assert (status, updated["doc"]) == (200, edited_doc())
    (meta,) = designs(table)
    assert ("doc" in meta, meta["docVersion"]) == (False, 3)
    assert call(app, "GET", path) == (200, updated)
