"""Servidor local (`dev/server.py`): identidade fixa só no wrapper, CORS do Vite e as guardas.

O wrapper é exercitado por HTTP (`TestClient`), como o `uvicorn` o serve; o caminho da Lambda
(`invoke`, sem claims) continua respondendo 401 com o mesmo app.
"""

import ast
import os
import tomllib
from pathlib import Path
from typing import Any

import anthropic
import pytest
from fastapi import FastAPI
from starlette.testclient import TestClient
from starlette.types import ASGIApp

from app.estimates.claude_client import get_claude_client
from app.logs import RequestLogMiddleware
from dev import server
from tests.conftest import invoke, make_event
from tests.test_estimate_revalidation import BODY
from tests.test_routes import make_doc

API_ROOT = Path(__file__).resolve().parent.parent
LOCAL = "http://localhost:8000"
VITE = "http://localhost:5173"
FOREIGN = ["https://evil.example", "http://localhost:5173.evil.example", "https://localhost:5173"]
FOREIGN += ["http://127.0.0.1:5173", "http://localhost", "null"]
NEW = {"name": "Loja", "doc": make_doc()}
PREFLIGHT = {"Access-Control-Request-Method": "POST"}
PREFLIGHT |= {"Access-Control-Request-Headers": "authorization,content-type"}


def stored_partitions(table: Any) -> set[str]:
    return {item["PK"] for item in table.scan()["Items"]}


@pytest.fixture
def client(app: FastAPI, table: Any) -> TestClient:
    return TestClient(server.local_app(RequestLogMiddleware(app)), base_url=LOCAL)


def test_fluxo_local_criar_listar_abrir_e_apagar_com_o_sub_fixo(
    client: TestClient, table: Any
) -> None:
    created = client.post("/designs", json=NEW)
    assert created.status_code == 201
    design = created.json()
    assert stored_partitions(table) == {f"USER#{server.DEV_SUB}"}
    assert [d["id"] for d in client.get("/designs").json()] == [design["id"]]
    assert client.get(f"/designs/{design['id']}").json() == design
    assert client.delete(f"/designs/{design['id']}").status_code == 204
    assert client.get(f"/designs/{design['id']}").status_code == 404
    assert client.get("/designs").json() == []


def test_authorization_e_ignorado_e_nao_escolhe_o_usuario(client: TestClient, table: Any) -> None:
    forged = {"Authorization": "Bearer outro-usuario", "x-user-id": "outro-usuario"}
    assert client.post("/designs", json=NEW, headers=forged).status_code == 201
    assert stored_partitions(table) == {f"USER#{server.DEV_SUB}"}
    assert len(client.get("/designs").json()) == 1


def test_app_de_producao_continua_exigindo_o_claim_do_authorizer(
    app: FastAPI, client: TestClient
) -> None:
    assert client.get("/designs").status_code == 200  # o wrapper já foi montado sobre o app
    assert app.dependency_overrides == {}
    assert app.user_middleware == []
    for headers in ({}, {"authorization": "Bearer qualquer", "origin": VITE}):
        status, _, _ = invoke(app, make_event("/designs", headers=headers))
        assert status == 401


def test_cors_libera_so_o_vite_local(client: TestClient, table: Any) -> None:
    allowed = client.options("/designs", headers=PREFLIGHT | {"Origin": VITE})
    assert allowed.status_code == 200
    assert allowed.headers["access-control-allow-origin"] == VITE
    assert "access-control-allow-credentials" not in allowed.headers
    listed = client.get("/designs", headers={"Origin": VITE})
    assert listed.headers["access-control-allow-origin"] == VITE
    for origin in FOREIGN:
        preflight = client.options("/designs", headers=PREFLIGHT | {"Origin": origin})
        assert preflight.status_code == 400, origin
        simple = client.post("/designs", json=NEW, headers={"Origin": origin})
        assert simple.status_code == 403, origin
        for response in (preflight, simple):
            assert "access-control-allow-origin" not in response.headers, origin
    assert stored_partitions(table) == set()


def test_host_fora_do_localhost_e_recusado(app: FastAPI, table: Any) -> None:
    api = server.local_app(RequestLogMiddleware(app))
    assert TestClient(api, base_url="http://evil.example").get("/designs").status_code == 400
    assert TestClient(api, base_url="http://127.0.0.1:8000").get("/designs").status_code == 200


@pytest.mark.parametrize("marker", server.LAMBDA_MARKERS)
def test_recusa_subir_no_ambiente_da_lambda(
    app: FastAPI, monkeypatch: pytest.MonkeyPatch, marker: str
) -> None:
    monkeypatch.setenv(marker, "acp-production-api")
    monkeypatch.setattr(server.uvicorn, "run", lambda *a, **k: pytest.fail("servidor subiu"))
    with pytest.raises(RuntimeError, match="local development only"):
        server.local_app(app)
    with pytest.raises(RuntimeError, match="local development only"):
        server.main()


def test_main_escuta_so_em_loopback_com_dynamo_em_memoria(monkeypatch: pytest.MonkeyPatch) -> None:
    leaked = {"AWS_ACCESS_KEY_ID": "credencial-do-desenvolvedor", "AWS_PROFILE": "producao"}
    leaked |= {"AWS_SESSION_TOKEN": "token", "AWS_ENDPOINT_URL": "http://localhost:4566"}
    # Cópia: `main()` limpa o ambiente AWS do processo, e o teste não pode vazar isso aos demais.
    monkeypatch.setattr(os, "environ", os.environ.copy() | leaked)
    seen: dict[str, Any] = {}

    def fake_run(api: ASGIApp, **options: Any) -> None:
        seen.update(options, key=os.environ["AWS_ACCESS_KEY_ID"])
        seen["inherited"] = sorted(set(os.environ) & (set(leaked) - {"AWS_ACCESS_KEY_ID"}))
        seen["files"] = {os.environ["AWS_CONFIG_FILE"], os.environ["AWS_SHARED_CREDENTIALS_FILE"]}
        local = TestClient(api, base_url=LOCAL)
        seen["created"] = local.post("/designs", json=NEW).status_code
        seen["listed"] = len(local.get("/designs").json())

    monkeypatch.setattr(server.uvicorn, "run", fake_run)
    server.main()
    assert (seen["host"], seen["port"]) == ("127.0.0.1", 8000)
    assert (seen["created"], seen["listed"]) == (201, 1)
    assert seen["key"] != "credencial-do-desenvolvedor"  # o moto põe credenciais falsas
    assert (seen["inherited"], seen["files"]) == ([], {os.devnull})


@pytest.mark.parametrize("enabled", [False, True])
def test_estimativa_local_responde_503_sem_chamar_a_llm(
    client: TestClient, monkeypatch: pytest.MonkeyPatch, enabled: bool
) -> None:
    if enabled:  # mesmo ligada e com o nome do parâmetro, o SSM local não tem chave
        monkeypatch.setenv("LLM_ENABLED", "true")
        monkeypatch.setenv("ANTHROPIC_API_KEY_PARAMETER", "/acp/local/anthropic-api-key")
    monkeypatch.setattr(anthropic, "Anthropic", lambda **_: pytest.fail("cliente da LLM criado"))
    get_claude_client.cache_clear()
    try:
        response = client.post("/estimates", json=BODY)
    finally:
        get_claude_client.cache_clear()
    assert response.status_code == 503
    assert response.headers["content-type"] == "application/problem+json"
    assert response.json()["detail"] == "Estimates are unavailable."


def test_app_nao_importa_o_servidor_local_nem_dependencia_de_desenvolvimento() -> None:
    for path in (API_ROOT / "app").rglob("*.py"):
        source = path.read_text(encoding="utf-8")
        assert server.DEV_SUB not in source, path
        for node in ast.walk(ast.parse(source)):
            names = [alias.name for alias in node.names] if isinstance(node, ast.Import) else []
            if isinstance(node, ast.ImportFrom):
                names = [node.module or ""]
            assert not {name.split(".")[0] for name in names} & {"dev", "uvicorn", "moto"}, path


def test_uvicorn_e_so_de_desenvolvimento_com_versao_fixada() -> None:
    project = tomllib.loads((API_ROOT / "pyproject.toml").read_text(encoding="utf-8"))
    assert "uvicorn==0.55.0" in project["dependency-groups"]["dev"]
    assert not [d for d in project["project"]["dependencies"] if d.startswith("uvicorn")]
    lock = tomllib.loads((API_ROOT / "uv.lock").read_text(encoding="utf-8"))
    packages = {package["name"]: package for package in lock["package"]}
    runtime: set[str] = set()
    pending = [dep["name"] for dep in packages["acp-api"]["dependencies"]]
    while pending:  # fecho das dependências de runtime: é o que `uv export --no-dev` empacota
        name = pending.pop()
        if name not in runtime:
            runtime.add(name)
            pending += [dep["name"] for dep in packages[name].get("dependencies", [])]
    assert "boto3" in runtime  # controle: o fecho enxerga as dependências de runtime
    assert not runtime & {"uvicorn", "moto"}
