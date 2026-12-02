"""`contracts/`: a API lê os mesmos arquivos do `web/`, sem segunda cópia das faixas de uso."""

import copy
import json
from collections.abc import Callable
from pathlib import Path
from typing import Any, get_args

import pytest
from pydantic import BaseModel, ValidationError

from app import contracts as module
from app.contracts import (
    PRD_BLOCK_LEVELS,
    BlocksFile,
    BlockType,
    Contracts,
    EdgesFile,
    get_contracts,
    load_contracts,
)

REPO = Path(__file__).resolve().parents[2] / "contracts"
RAW_BLOCKS = json.loads((REPO / "blocks.json").read_text())
RAW_EDGES = json.loads((REPO / "edges.json").read_text())
Json = dict[str, Any]
Mutation = Callable[[Json, Json], object]


def _lambda(blocks: Json) -> Json:
    return next(b for b in blocks["blocks"] if b["type"] == "aws.lambda")


def _usage(blocks: Json, key: str) -> Json:
    return next(u for u in _lambda(blocks)["usage"] if u["key"] == key)


def _duration(contracts: Contracts) -> Json:
    usage = contracts.blocks["aws.lambda"].usage
    return next(u.model_dump() for u in usage if u.key == "avgDurationMs")


def _write(directory: Path, mutate: Mutation) -> Path:
    blocks, edges = copy.deepcopy(RAW_BLOCKS), copy.deepcopy(RAW_EDGES)
    mutate(blocks, edges)
    directory.mkdir(exist_ok=True)
    (directory / "blocks.json").write_text(json.dumps(blocks))
    (directory / "edges.json").write_text(json.dumps(edges))
    return directory


def test_le_os_arquivos_reais_com_os_valores_do_json() -> None:
    contracts = load_contracts(REPO)
    assert len(contracts.blocks) == 20
    assert set(contracts.blocks) == set(PRD_BLOCK_LEVELS) == set(get_args(BlockType))
    assert set(contracts.edges) == {"data", "runs-on", "logs"}
    assert _duration(contracts) == _usage(RAW_BLOCKS, "avgDurationMs")
    memory = contracts.blocks["aws.lambda"].attributes[1]
    assert memory.key == "memoryMb"
    assert memory.model_dump() == _lambda(RAW_BLOCKS)["attributes"][1]
    read = {t: b.model_dump(by_alias=True, exclude_none=True) for t, b in contracts.blocks.items()}
    assert read == {b["type"]: b for b in RAW_BLOCKS["blocks"]}
    edges = {k: e.model_dump(by_alias=True) for k, e in contracts.edges.items()}
    assert edges == {e["kind"]: e for e in RAW_EDGES["kinds"]}


def test_sem_diretorio_usa_a_faixa_do_primeiro_candidato_com_arquivo(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    narrow = {"min": 5, "default": 6, "max": 7}
    changed = _write(tmp_path / "repo", lambda b, e: _usage(b, "avgDurationMs").update(narrow))
    monkeypatch.setattr(module, "_SEARCH_DIRS", (tmp_path / "task", changed))
    assert _duration(load_contracts()).items() >= narrow.items()


def _arch(blocks: Json) -> Json:
    return _lambda(blocks)["attributes"][0]


EXAMPLES = REPO / "examples"
MODELS: dict[str, type[BaseModel]] = {"blocks": BlocksFile, "edges": EdgesFile}
CASES = [
    (kind, verdict, path)
    for kind in MODELS
    for verdict in ("valid", "invalid")
    for path in sorted((EXAMPLES / kind / verdict).glob("*.json"))
]


@pytest.mark.parametrize(("kind", "verdict", "path"), CASES, ids=lambda c: getattr(c, "name", c))
def test_exemplos_compartilhados_com_o_web(kind: str, verdict: str, path: Path) -> None:
    """Mesmos arquivos do `web/` (`contractExamples.test.ts`): o veredito tem de ser igual."""
    if verdict == "valid":
        MODELS[kind].model_validate_json(path.read_bytes())
    else:
        with pytest.raises(ValidationError):
            MODELS[kind].model_validate_json(path.read_bytes())


def test_cada_diretorio_de_exemplos_tem_casos() -> None:
    found = {(kind, verdict) for kind, verdict, _ in CASES}
    assert found == {(k, v) for k in MODELS for v in ("valid", "invalid")}


def test_lista_de_opcoes_vazia_e_recusada_so_pela_regra_do_tamanho(tmp_path: Path) -> None:
    """Sem `default` e sem outra regra quebrada: o único erro é o `min_length` de `options`."""

    def empty(blocks: Json, edges: Json) -> None:
        _arch(blocks).pop("default")
        _arch(blocks).update(options=[])

    with pytest.raises(ValidationError) as caught:
        load_contracts(_write(tmp_path, empty))
    assert [(e["type"], e["loc"][-1]) for e in caught.value.errors()] == [("too_short", "options")]


def _cut(path: Path) -> None:
    path.write_text("{")


@pytest.mark.parametrize(
    ("name", "damage", "error"),
    [
        ("blocks.json", Path.unlink, RuntimeError),
        ("edges.json", Path.unlink, FileNotFoundError),
        ("blocks.json", _cut, ValidationError),
        ("edges.json", _cut, ValidationError),
    ],
    ids=["sem-blocks", "sem-edges", "blocks-cortado", "edges-cortado"],
)
def test_arquivo_ausente_ou_cortado_falha_fechado(
    tmp_path: Path, name: str, damage: Callable[[Path], object], error: type[Exception]
) -> None:
    damage(_write(tmp_path, lambda b, e: None) / name)
    with pytest.raises(error):
        load_contracts(tmp_path)


def test_get_contracts_le_uma_vez_e_reutiliza() -> None:
    get_contracts.cache_clear()
    first = get_contracts()
    assert get_contracts() is first
    assert get_contracts.cache_info().hits == 1
    assert first == load_contracts(REPO)
    get_contracts.cache_clear()
