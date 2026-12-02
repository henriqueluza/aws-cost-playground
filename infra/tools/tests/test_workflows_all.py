"""Regras da casa para TODO arquivo de .github/workflows, fixadas pela revisão da #73.

Os testes que já existiam cobrem os dois deploys, o `prices` e o passo de plano. Estes varrem a
pasta inteira: gatilho proibido, expressão dentro de `run:`, OIDC, environment e token de escrita
só onde já estão, e action fixada por SHA. As violações que a revisão achou ficam numa lista de
pendências (corrigir workflow não cabe na #73): pendência nova reprova, e pendência corrigida
também, até sair da lista. Os workflows são lidos como texto, sem PyYAML. Um arquivo em
`.github/workflows-pending/` (à espera do `git mv` do autor) vale no lugar do de mesmo nome.
"""

from __future__ import annotations

import fnmatch
import hashlib
import io
import re
import subprocess
import tarfile
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
WORKFLOWS = ROOT / ".github" / "workflows"
PENDING = ROOT / ".github" / "workflows-pending"
EXPECTED = {
    "deploy-production.yml",
    "deploy-staging.yml",
    "export-validate.yml",
    "pr-size.yml",
    "prices.yml",
    "review-pr.yml",
    "security.yml",
    "terraform.yml",
    "validate.yml",
}
OIDC = {"deploy-production.yml": 1, "deploy-staging.yml": 1, "prices.yml": 1, "terraform.yml": 1}
ENVIRONMENTS = {"deploy-production.yml": ["production"], "deploy-staging.yml": ["staging"]}
# Escrita no repositório, por arquivo. `contents: write` só no job que abre o PR de preços.
WRITE_SCOPES = {
    "prices.yml": ["contents", "pull-requests"],
    "review-pr.yml": ["pull-requests"],  # só o job publish, que não tem agente (#364)
    "terraform.yml": ["pull-requests"],
}
# Pendências conhecidas (docs/security/revisao.md, achado CI-2): zeradas pela #365. Ficam
# vazias; pendência nova reprova.
UNPINNED: dict[tuple[str, str], int] = {}
UNPINNED_CONTAINERS: set[tuple[str, str]] = set()
NO_TOP_PERMISSIONS: set[str] = set()
SHA = re.compile(r"@[0-9a-f]{40}$")
RUN = re.compile(r"^(\s*)(?:- )?run:\s*(.*)$")


def workflows() -> dict[str, str]:
    paths = {path.name: path for path in sorted(WORKFLOWS.glob("*.y*ml"))}
    paths |= {path.name: path for path in sorted(PENDING.glob("*.y*ml"))}
    return {name: path.read_text(encoding="utf-8") for name, path in paths.items()}


def runs_tests_for(path: str) -> bool:
    """Se um PR que toca `path` dispara o terraform.yml, que roda infra/tools/tests."""
    paths = workflows()["terraform.yml"].split("    paths:\n", 1)[1].split("\n\n", 1)[0]
    return any(fnmatch.fnmatchcase(path, pattern) for pattern in re.findall(r'(?m)^      - "([^"]+)"', paths))


def steps(raw: str) -> list[str]:
    """O texto de cada passo (`      - `) de todos os jobs."""
    return re.split(r"(?m)^      - |^  [\w-]+:\s*$", raw)[1:]


def code(raw: str) -> list[str]:
    """Linhas sem comentário de linha inteira e sem o comentário de fim de linha."""
    return [re.sub(r"\s+#\s.*$", "", ln) for ln in raw.splitlines() if not ln.lstrip().startswith("#")]


def run_blocks(raw: str) -> list[str]:
    """O texto de cada `run:`, de uma linha ou em bloco (`|`, `>`), pela indentação."""
    lines, blocks, index = raw.splitlines(), [], 0
    while index < len(lines):
        match = RUN.match(lines[index])
        index += 1
        if match is None:
            continue
        indent, rest = len(match.group(1)), match.group(2)
        if not rest.startswith(("|", ">")):
            blocks.append(rest)
            continue
        body = []
        while index < len(lines) and (not lines[index].strip() or len(lines[index]) - len(lines[index].lstrip()) > indent):
            body.append(lines[index])
            index += 1
        blocks.append("\n".join(body))
    return blocks


def values(lines: list[str], key: str) -> list[str]:
    found = (re.match(rf"\s*(?:- )?{key}:\s*(\S.*)$", ln) for ln in lines)
    return [m.group(1).strip() for m in found if m]


class EveryWorkflow(unittest.TestCase):
    def setUp(self) -> None:
        self.files = workflows()

    def test_a_lista_de_workflows_e_a_conhecida(self) -> None:
        self.assertEqual(set(self.files), EXPECTED, "workflow novo ou removido: revise as listas deste teste")

    def test_nenhum_gatilho_proibido(self) -> None:
        for name, raw in self.files.items():
            with self.subTest(workflow=name):
                self.assertIsNone(re.search(r"pull_request_target|workflow_run", "\n".join(code(raw))))

    def test_nenhuma_expressao_dentro_de_run(self) -> None:
        for name, raw in self.files.items():
            blocks = run_blocks(raw)
            for block in blocks:
                with self.subTest(workflow=name, run=block.strip()[:40]):
                    self.assertNotIn("${{", block)
        self.assertGreater(sum(len(run_blocks(raw)) for raw in self.files.values()), 40)

    def test_o_extrator_de_run_pega_bloco_e_linha_unica(self) -> None:
        sample = "    steps:\n      - run: echo ${{ a }}\n      - name: x\n        run: |\n          one\n\n          ${{ b }}\n        env:\n          X: ${{ ok }}\n"
        self.assertEqual([("${{" in b) for b in run_blocks(sample)], [True, True])
        self.assertNotIn("ok", "".join(run_blocks(sample)))

    def test_permissoes_declaradas_e_escrita_so_onde_ja_existe(self) -> None:
        for name, raw in self.files.items():
            with self.subTest(workflow=name):
                lines = code(raw)
                self.assertNotIn("write-all", "\n".join(lines))
                self.assertTrue(values(lines, "permissions") or any(ln.rstrip().endswith("permissions:") for ln in lines))
                top = any(ln.startswith("permissions:") for ln in lines)
                self.assertEqual(top, name not in NO_TOP_PERMISSIONS)
                writes = sorted(m.group(1) for ln in lines if (m := re.match(r"\s+([a-z-]+):\s*write\b", ln)) and m.group(1) != "id-token")
                self.assertEqual(writes, WRITE_SCOPES.get(name, []))

    def test_oidc_e_environment_so_nos_jobs_conhecidos(self) -> None:
        for name, raw in self.files.items():
            with self.subTest(workflow=name):
                lines = code(raw)
                self.assertEqual(sum(1 for ln in lines if re.match(r"\s+id-token:\s*write\b", ln)), OIDC.get(name, 0))
                self.assertEqual(values([ln for ln in lines if ln.startswith("    environment")], "environment"), ENVIRONMENTS.get(name, []))
                self.assertFalse([ln for ln in lines if re.match(r"\s+environment:\s*$", ln)], "environment em forma de mapa")

    def test_producao_so_por_disparo_manual(self) -> None:
        lines = code(self.files["deploy-production.yml"])
        start = lines.index("on:")
        end = next(i for i in range(start + 1, len(lines)) if lines[i] and not lines[i].startswith(" "))
        triggers = [ln.strip() for ln in lines[start + 1 : end] if re.match(r"  \S", ln)]
        self.assertEqual(triggers, ["workflow_dispatch:"])

    def test_actions_por_sha_fora_as_pendencias_conhecidas(self) -> None:
        unpinned: dict[tuple[str, str], int] = {}
        containers = set()
        for name, raw in self.files.items():
            lines = code(raw)
            for ref in values(lines, "uses"):
                if not SHA.search(ref):
                    unpinned[(name, ref)] = unpinned.get((name, ref), 0) + 1
            containers |= {(name, image) for image in values(lines, "container") + values(lines, "image") if "@sha256:" not in image}
        self.assertEqual(unpinned, UNPINNED)
        self.assertEqual(containers, UNPINNED_CONTAINERS)

    def test_semgrep_e_gitleaks_rodam_em_todo_pr_e_falham_fechado(self) -> None:
        raw = self.files["security.yml"]
        lines = code(raw)
        start = lines.index("on:")
        self.assertEqual(lines[start + 1], "  pull_request:", "sem filtro de caminho nem de branch")
        self.assertTrue(lines[start + 2].startswith("  push:"))
        semgrep, gitleaks = raw.split("\n  gitleaks:\n")
        self.assertRegex(semgrep, r"semgrep scan .*--severity ERROR --error\b")
        self.assertIn("fetch-depth: 0", gitleaks, "gitleaks precisa do histórico inteiro do PR")
        self.assertRegex(gitleaks, r"\./gitleaks detect --redact\b")
        self.assertNotIn("continue-on-error", raw)
        self.assertNotIn("|| true", raw)

    def test_toda_action_por_sha_traz_a_versao_no_comentario(self) -> None:
        for name, raw in self.files.items():
            for line in re.findall(r"(?m)^\s*(?:- )?uses:.*$", raw):
                with self.subTest(workflow=name, uses=line.strip()):
                    self.assertRegex(line, r"uses: \S+@[0-9a-f]{40} # v\d\S*$")

    def test_todo_checkout_sem_credencial_persistida(self) -> None:
        checkouts = 0
        for name, raw in self.files.items():
            for step in steps(raw):
                if "actions/checkout@" not in step:
                    continue
                checkouts += 1
                with self.subTest(workflow=name, step=step.strip()[:60]):
                    self.assertRegex(step, r"(?m)^\s+persist-credentials: false$")
        self.assertGreater(checkouts, 15)

    def test_o_extrator_de_passos_para_no_fim_do_job(self) -> None:
        sample = "jobs:\n  a:\n    steps:\n      - uses: x\n  b:\n    steps:\n      - uses: y\n        with:\n          z: 1\n"
        self.assertEqual([step.split()[1] for step in steps(sample) if step.startswith("uses")], ["x", "y"])
        self.assertNotIn("z: 1", steps(sample)[0])

    def test_semgrep_por_versao_e_digest(self) -> None:
        images = values(code(self.files["security.yml"]), "container")
        self.assertEqual(len(images), 1)
        self.assertRegex(images[0], r"^semgrep/semgrep:\d+\.\d+\.\d+@sha256:[0-9a-f]{64}$")

    def test_o_plano_em_pr_nao_roda_em_fork(self) -> None:
        plan = "\n".join(code(self.files["terraform.yml"]))
        self.assertIn("github.event.pull_request.head.repo.full_name == github.repository", plan)


class GitleaksChecksum(unittest.TestCase):
    """#365: o binário do gitleaks só executa depois de `sha256sum -c`; o passo roda de verdade."""

    def setUp(self) -> None:
        raw = workflows()["security.yml"]
        self.job = raw.split("\n  gitleaks:\n", 1)[1]
        blocks = [block for block in run_blocks(self.job) if "gitleaks" in block]
        self.assertEqual(len(blocks), 1)
        self.block = blocks[0]
        found = re.search(r"(?m)^      GITLEAKS_SHA256: ([0-9a-f]{64})$", self.job)
        version = re.search(r'(?m)^      GITLEAKS_VERSION: "(\d+\.\d+\.\d+)"$', self.job)
        self.assertIsNotNone(found, "checksum de 64 hex no env do job")
        self.assertIsNotNone(version, "versão fixa no env do job")

    def test_ordem_baixa_confere_extrai_executa_sem_pipe(self) -> None:
        lines = [ln.strip() for ln in self.block.splitlines() if ln.strip()]
        order = [next(i for i, ln in enumerate(lines) if ln.startswith(cmd)) for cmd in ("curl ", "sha256sum -c", "tar ", "./gitleaks detect")]
        self.assertEqual(order, sorted(order))
        self.assertNotIn("|", self.block, "pipe esconde a falha do primeiro comando")
        self.assertIn("${GITLEAKS_SHA256}", self.block)

    def run_step(self, payload: bytes, expected_sha: str | None = None) -> tuple[int, bool]:
        """Executa o passo com um `curl` falso que entrega `payload`; devolve (saída, executou?)."""
        with tempfile.TemporaryDirectory() as tmp:
            work, fake_bin = Path(tmp) / "work", Path(tmp) / "bin"
            work.mkdir()
            fake_bin.mkdir()
            (Path(tmp) / "payload.tgz").write_bytes(payload)
            curl = fake_bin / "curl"
            curl.write_text(f'#!/bin/bash\nwhile [ "$1" != "-o" ]; do shift; done\ncp "{tmp}/payload.tgz" "$2"\n')
            curl.chmod(0o755)
            sha = expected_sha or hashlib.sha256(payload).hexdigest()
            env = {"PATH": f"{fake_bin}:/usr/bin:/bin:/sbin", "GITLEAKS_VERSION": "0.0.0", "GITLEAKS_SHA256": sha}
            result = subprocess.run(["bash", "-e", "-c", self.block], cwd=work, env=env, capture_output=True, timeout=30)
            return result.returncode, (work / "ran").exists()

    @staticmethod
    def fake_release() -> bytes:
        script = b"#!/bin/bash\ntouch ran\n"
        buffer = io.BytesIO()
        with tarfile.open(fileobj=buffer, mode="w:gz") as tar:
            info = tarfile.TarInfo("gitleaks")
            info.size, info.mode = len(script), 0o755
            tar.addfile(info, io.BytesIO(script))
        return buffer.getvalue()

    def test_checksum_certo_executa(self) -> None:
        self.assertEqual(self.run_step(self.fake_release()), (0, True))

    def test_checksum_errado_nao_extrai_nem_executa(self) -> None:
        code, ran = self.run_step(self.fake_release(), expected_sha="0" * 64)
        self.assertNotEqual(code, 0)
        self.assertFalse(ran)


class PlanGuardFromBase(unittest.TestCase):
    """#365 (CI-3): o plan-guard vem da base e quem comenta e rotula não tem OIDC nem código do PR."""

    def setUp(self) -> None:
        raw = workflows()["terraform.yml"]
        jobs = raw.split("\njobs:\n", 1)[1]
        self.assertEqual(re.findall(r"(?m)^  ([\w-]+):$", jobs), ["static", "plan", "guard"])
        self.plan = jobs.split("\n  plan:\n", 1)[1].split("\n  guard:\n", 1)[0]
        self.guard = jobs.split("\n  guard:\n", 1)[1]
        blocks = run_blocks(self.guard)
        self.assertEqual(len(blocks), 1)
        self.block = blocks[0]

    def test_qualquer_workflow_dispara_os_testes(self) -> None:
        for path in (".github/workflows/review-pr.yml", ".github/workflows/novo.yml", ".github/workflows-pending/x.yml", "infra/tools/plan_guard.py"):
            with self.subTest(path=path):
                self.assertTrue(runs_tests_for(path))
        self.assertFalse(runs_tests_for("web/src/main.tsx"))

    def test_plan_guard_roda_da_base_no_job_sem_escrita(self) -> None:
        base = next(step for step in steps(self.plan) if "path: base" in step)
        self.assertIn("ref: ${{ github.base_ref }}", base)
        self.assertIn("sparse-checkout: infra/tools", base)
        runs = "\n".join(run_blocks(self.plan))
        self.assertEqual(re.findall(r"\S*plan_guard\.py", runs), ['"$GITHUB_WORKSPACE/base/infra/tools/plan_guard.py'])
        self.assertNotRegex(self.plan, r"(?m)^\s+pull-requests:")
        self.assertNotIn("gh api", self.plan)
        self.assertNotIn("github.token", self.plan)

    def test_so_o_relatorio_sai_do_job_de_plano(self) -> None:
        upload = next(step for step in steps(self.plan) if "upload-artifact@" in step)
        self.assertIn("path: ${{ runner.temp }}/guard/", upload)
        self.assertNotIn("plan.json", upload)
        self.assertNotIn("tfplan", upload)

    def test_guard_sem_oidc_sem_checkout_e_so_escreve_no_pr(self) -> None:
        self.assertIn("    needs: plan\n", self.guard)
        self.assertNotIn("id-token", self.guard)
        self.assertNotIn("actions/checkout@", self.guard)
        self.assertNotIn("secrets.", self.guard)
        permissions = self.guard.split("    permissions:\n", 1)[1].split("    steps:\n", 1)[0]
        self.assertEqual(re.findall(r"(?m)^      ([a-z-]+):", permissions), ["pull-requests"])

    def run_guard(self, codes: dict[str, str], approved: bool = False) -> tuple[int, str]:
        """Executa o passo do guard com um `gh` falso; devolve (saída, chamadas ao gh)."""
        with tempfile.TemporaryDirectory() as tmp:
            work, fake_bin, log = Path(tmp) / "work", Path(tmp) / "bin", Path(tmp) / "gh.log"
            fake_bin.mkdir()
            for env, code in codes.items():
                folder = work / "plan-guard" / f"plan-guard-{env}"
                folder.mkdir(parents=True)
                (folder / "code").write_text(code + "\n")
                (folder / "report.txt").write_text("delete\taws_s3_bucket.site\tdelete\n")
            work.mkdir(exist_ok=True)
            gh = fake_bin / "gh"
            gh.write_text(f'#!/bin/bash\necho "$*" >> "{log}"\n')
            gh.chmod(0o755)
            env_vars = {
                "PATH": f"{fake_bin}:/usr/bin:/bin", "GH_TOKEN": "x", "REPO": "o/r", "PR": "7",
                "HEAD_SHA": "abc", "APPROVED": "true" if approved else "false",
            }  # fmt: skip
            result = subprocess.run(["bash", "-e", "-c", self.block], cwd=work, env=env_vars, capture_output=True, timeout=30)
            return result.returncode, log.read_text() if log.exists() else ""

    def test_planos_sem_destruicao_passam_sem_tocar_no_pr(self) -> None:
        self.assertEqual(self.run_guard({"staging": "0", "production": "0"}), (0, ""))

    def test_plano_destrutivo_comenta_rotula_e_reprova(self) -> None:
        code, calls = self.run_guard({"staging": "0", "production": "1"})
        self.assertEqual(code, 1)
        self.assertIn("repos/o/r/issues/7/labels -f labels[]=needs-human", calls)
        self.assertIn("plan-guard:production:abc", calls)
        self.assertNotIn("plan-guard:staging", calls)

    def test_label_do_autor_libera_mas_ainda_comenta(self) -> None:
        code, calls = self.run_guard({"staging": "1", "production": "1"}, approved=True)
        self.assertEqual(code, 0)
        self.assertEqual(calls.count("labels[]=needs-human"), 2)

    def test_relatorio_ausente_ou_invalido_falha_fechado(self) -> None:
        for codes in ({"staging": "0"}, {"staging": "0", "production": "2"}, {"staging": "", "production": "0"}):
            with self.subTest(codes=codes):
                self.assertEqual(self.run_guard(codes)[0], 1)


class FunctionsPackageInPullRequests(unittest.TestCase):
    """#211: o zip das funções é montado em todo PR e os testes do deploy rodam quando ele muda."""

    def setUp(self) -> None:
        self.files = workflows()

    def test_validate_monta_o_zip_depois_da_api_e_falha_com_o_script(self) -> None:
        raw = self.files["validate.yml"]
        builds = [block for block in run_blocks(raw) if "build-functions.sh" in block]
        self.assertEqual(len(builds), 1)
        lines = [ln.strip() for ln in builds[0].splitlines() if ln.strip()]
        self.assertEqual(lines[0], 'scripts/build-functions.sh "$RUNNER_TEMP/functions.zip" > /dev/null')
        self.assertRegex(lines[1], r'^echo "functions\.zip: \$\(stat -c %s "\$RUNNER_TEMP/functions\.zip"\) bytes"$')
        self.assertEqual(len(lines), 2, "nada entre o script e a medida: o passo falha com o script")
        self.assertNotRegex(builds[0], r"\|\||set \+e|;\s*true")
        self.assertLess(raw.index("uv sync --locked"), raw.index("build-functions.sh"), "depois do passo da API (uv instalado)")
        self.assertLess(raw.index("astral-sh/setup-uv@"), raw.index("build-functions.sh"))

    def test_validate_nao_publica_o_zip_nem_pula_o_passo(self) -> None:
        raw = self.files["validate.yml"]
        step = raw.split("      - name: Funções", 1)[1].split("\n      - ", 1)[0]
        self.assertNotRegex(step, r"(?m)^\s+(if|continue-on-error|uses):")
        uploads = [block for block in raw.split("\n      - ") if "upload-artifact@" in block]
        self.assertEqual(len(uploads), 1)
        self.assertNotIn("functions", uploads[0])

    def test_mudanca_no_deploy_de_staging_ou_no_script_roda_os_testes_dele(self) -> None:
        terraform = self.files["terraform.yml"]
        self.assertTrue(runs_tests_for(".github/workflows/deploy-staging.yml"))
        self.assertTrue(runs_tests_for("scripts/build-functions.sh"))
        static = terraform.split("\n  static:\n", 1)[1].split("\n  plan:\n", 1)[0]
        self.assertIn("python3 -m unittest discover -s infra/tools/tests", static)


if __name__ == "__main__":
    unittest.main()
