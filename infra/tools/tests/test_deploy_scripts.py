"""Testes dos scripts de publicação compartilhados por staging e produção (#321).

Os scripts rodam de verdade com bash, com `aws` e `terraform` falsos no PATH (gravam os
argumentos num log). Sem rede e sem credenciais. Também travam o que os workflows (os
pendentes em `.github/workflows-pending/321/` e, depois do `cp`, os vivos) têm de chamar.
"""

from __future__ import annotations

import json
import os
import shutil
import stat
import subprocess
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
SCRIPTS = ROOT / "scripts"
PENDING = ROOT / ".github" / "workflows-pending" / "321"
LIVE = ROOT / ".github" / "workflows"

FAKE_AWS = """#!/bin/sh
echo "$*" >> "$CALL_LOG"
case "$1 $2" in
  "s3api put-object") [ -n "${PUT_ERR-}" ] && { echo "$PUT_ERR" >&2; exit 1; }; exit 0 ;;
  "s3api head-object") echo "${STORED-}"; exit 0 ;;
  "lambda get-function-configuration") echo "${ACTUAL-}"; exit 0 ;;
  "cloudfront create-invalidation") echo INV1; exit 0 ;;
esac
exit 0
"""


def install(path: Path, body: str) -> None:
    path.write_text(body)
    path.chmod(path.stat().st_mode | stat.S_IXUSR)


class ScriptCase(unittest.TestCase):
    def setUp(self) -> None:
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.dir = Path(tmp.name)
        self.log = self.dir / "calls.log"
        self.log.write_text("")
        self.bindir = self.dir / "bin"
        self.bindir.mkdir()
        install(self.bindir / "aws", FAKE_AWS)
        self.out = self.dir / "output"
        self.out.write_text("")
        self.env = {
            "PATH": f"{self.bindir}{os.pathsep}{os.environ['PATH']}",
            "CALL_LOG": str(self.log),
            "GITHUB_OUTPUT": str(self.out),
            "RUNNER_TEMP": str(self.dir),
        }

    def run_script(self, name: str, *args: str, **env: str) -> subprocess.CompletedProcess[str]:
        return subprocess.run(
            ["bash", str(SCRIPTS / name), *args],
            env={**self.env, **env}, capture_output=True, text=True, timeout=30, check=False,
        )  # fmt: skip

    def calls(self) -> list[str]:
        return self.log.read_text().splitlines()


@unittest.skipUnless(shutil.which("openssl"), "openssl ausente")
class PublishPackageTest(ScriptCase):
    def setUp(self) -> None:
        super().setUp()
        self.zip = self.dir / "functions.zip"
        self.zip.write_bytes(b"conteudo")
        digest = subprocess.run(
            ["bash", "-c", f'openssl dgst -sha256 -binary "{self.zip}" | base64'],
            capture_output=True, text=True, check=True,
        )  # fmt: skip
        self.b64 = digest.stdout.strip()

    def test_writes_once_and_exports_key_and_hash(self) -> None:
        done = self.run_script("publish-package.sh", str(self.zip), "functions/abc.zip", "bkt")
        self.assertEqual(done.returncode, 0, done.stderr)
        self.assertIn("--if-none-match *", self.calls()[0])
        self.assertEqual(
            self.out.read_text().splitlines(),
            ["package_key=functions/abc.zip", f"code_sha256={self.b64}"],
        )

    def test_existing_object_with_same_checksum_is_accepted(self) -> None:
        done = self.run_script(
            "publish-package.sh", str(self.zip), "functions/abc.zip", "bkt",
            PUT_ERR="PreconditionFailed", STORED=self.b64,
        )  # fmt: skip
        self.assertEqual(done.returncode, 0, done.stderr)
        self.assertIn(f"code_sha256={self.b64}", self.out.read_text())

    def test_existing_object_with_other_checksum_fails_closed(self) -> None:
        done = self.run_script(
            "publish-package.sh", str(self.zip), "functions/abc.zip", "bkt",
            PUT_ERR="ConditionalRequestConflict", STORED="outro",
        )  # fmt: skip
        self.assertEqual(done.returncode, 1)
        self.assertIn("::error::", done.stderr)
        self.assertEqual(self.out.read_text(), "")

    def test_existing_object_without_checksum_fails_closed(self) -> None:
        for stored in ("", "None"):
            done = self.run_script(
                "publish-package.sh", str(self.zip), "k", "bkt", PUT_ERR="PreconditionFailed", STORED=stored
            )  # fmt: skip
            self.assertEqual(done.returncode, 1, stored)

    def test_other_put_error_fails(self) -> None:
        done = self.run_script("publish-package.sh", str(self.zip), "k", "bkt", PUT_ERR="AccessDenied")
        self.assertEqual(done.returncode, 1)
        self.assertEqual(self.out.read_text(), "")

    def test_usage_errors(self) -> None:
        self.assertEqual(self.run_script("publish-package.sh").returncode, 2)
        self.assertEqual(self.run_script("publish-package.sh", "nao-existe.zip", "k", "b").returncode, 2)


class VerifyFunctionsTest(ScriptCase):
    def test_matching_hash_passes_for_every_function(self) -> None:
        done = self.run_script("verify-functions.sh", "fn-a fn-b", "H", ACTUAL="H")
        self.assertEqual(done.returncode, 0, done.stderr)
        self.assertEqual(sum("function-updated-v2" in c for c in self.calls()), 2)

    def test_different_hash_fails_naming_the_function(self) -> None:
        done = self.run_script("verify-functions.sh", "fn-a", "H", ACTUAL="X")
        self.assertEqual(done.returncode, 1)
        self.assertIn("fn-a", done.stderr)

    def test_no_function_fails(self) -> None:
        self.assertEqual(self.run_script("verify-functions.sh", "", "H").returncode, 1)

    def test_usage(self) -> None:
        self.assertEqual(self.run_script("verify-functions.sh", "a").returncode, 2)


class PublishSiteTest(ScriptCase):
    def test_assets_first_then_the_rest_without_config_and_never_delete(self) -> None:
        site = self.dir / "site"
        (site / "assets").mkdir(parents=True)
        done = self.run_script("publish-site.sh", str(site), "bkt")
        self.assertEqual(done.returncode, 0, done.stderr)
        calls = self.calls()
        self.assertEqual(len(calls), 2)
        self.assertIn("/assets s3://bkt/assets --recursive", calls[0])
        self.assertIn("--exclude assets/* --exclude config.json", calls[1])
        self.assertFalse(any("--delete" in c for c in calls))

    def test_without_assets_dir_uploads_only_the_rest(self) -> None:
        site = self.dir / "site"
        site.mkdir()
        self.assertEqual(self.run_script("publish-site.sh", str(site), "bkt").returncode, 0)
        self.assertEqual(len(self.calls()), 1)

    def test_missing_site_is_usage_error(self) -> None:
        self.assertEqual(self.run_script("publish-site.sh", str(self.dir / "x"), "b").returncode, 2)


@unittest.skipUnless(shutil.which("jq"), "jq ausente")
class PublishConfigTest(ScriptCase):
    def outputs(self, **cfg: str) -> Path:
        site = {
            "apiBaseUrl": "https://api.example.invalid",
            "cognitoAuthority": "https://idp.example.invalid",
            "cognitoClientId": "abc",
            **cfg,
        }
        path = self.dir / "outputs.json"
        path.write_text(json.dumps({"site_config": {"value": site}}))
        return path

    def test_valid_config_is_written_and_uploaded_as_json(self) -> None:
        cfg = self.dir / "config.json"
        done = self.run_script("publish-config.sh", str(self.outputs()), str(cfg), "bkt")
        self.assertEqual(done.returncode, 0, done.stderr)
        self.assertIn("abc", cfg.read_text())
        self.assertIn("s3://bkt/config.json --content-type application/json", self.calls()[0])

    def test_invalid_config_fails_before_any_upload(self) -> None:
        for bad in ({"apiBaseUrl": "http://x"}, {"cognitoAuthority": "x"}, {"cognitoClientId": ""}):
            with self.subTest(bad=bad):
                cfg = self.dir / "config.json"
                done = self.run_script("publish-config.sh", str(self.outputs(**bad)), str(cfg), "bkt")
                self.assertEqual(done.returncode, 1)
                self.assertIn("::error::site_config inválido", done.stderr)
                self.assertEqual(self.calls(), [])
                self.assertFalse(cfg.exists())


class InvalidateTest(ScriptCase):
    def test_single_wildcard_path_then_waits_for_it(self) -> None:
        done = self.run_script("invalidate-cloudfront.sh", "DIST")
        self.assertEqual(done.returncode, 0, done.stderr)
        calls = self.calls()
        self.assertIn("--distribution-id DIST --paths /*", calls[0])
        self.assertEqual(calls[0].count("--paths"), 1)
        self.assertIn("invalidation-completed --distribution-id DIST --id INV1", calls[1])

    def test_usage(self) -> None:
        self.assertEqual(self.run_script("invalidate-cloudfront.sh").returncode, 2)


FAKE_TF = """#!/bin/sh
echo "$*" >> "$CALL_LOG"
case "$1" in
  show) echo '{}'; exit 0 ;;
  output) cat "$TF_OUTPUTS"; exit 0 ;;
esac
exit 0
"""


@unittest.skipUnless(shutil.which("jq"), "jq ausente")
class TerraformDeployTest(ScriptCase):
    """Roda o script com um `terraform` falso e um plan-guard controlado pelo teste."""

    def setUp(self) -> None:
        super().setUp()
        install(self.bindir / "terraform", FAKE_TF)
        outputs = self.dir / "tf-outputs.json"
        outputs.write_text(
            '{"site_bucket_name":{"value":"b"},"site_distribution_id":{"value":"d"},'
            '"site_url":{"value":"https://s"},"function_names":{"value":["f1","f2"]},'
            '"site_config":{"value":{"apiBaseUrl":"https://a"}}}'
        )
        self.env.update({"TF_OUTPUTS": str(outputs), "TF_STATE_BUCKET": "estado"})
        # Cópia do script numa árvore mínima, para controlar o plan_guard.py que ele acha.
        self.tree = self.dir / "tree"
        (self.tree / "scripts").mkdir(parents=True)
        (self.tree / "infra" / "tools").mkdir(parents=True)
        shutil.copy(SCRIPTS / "terraform-deploy.sh", self.tree / "scripts")

    def guard(self, code: int) -> None:
        (self.tree / "infra" / "tools" / "plan_guard.py").write_text(f"import sys\nsys.exit({code})\n")

    def run_tf(self) -> subprocess.CompletedProcess[str]:
        return subprocess.run(
            ["bash", str(self.tree / "scripts" / "terraform-deploy.sh"), "staging"],
            env=self.env, capture_output=True, text=True, timeout=30, check=False, cwd=self.dir,
        )  # fmt: skip

    def test_guard_ok_runs_the_saved_plan_and_exports_outputs(self) -> None:
        self.guard(0)
        done = self.run_tf()
        self.assertEqual(done.returncode, 0, done.stderr)
        calls = self.calls()
        self.assertIn("-backend-config=bucket=estado", calls[0])
        self.assertTrue(any(c.startswith("apply -input=false") and c.endswith("tfplan") for c in calls))
        out = self.out.read_text()
        for line in (
            "site_bucket=b", "distribution_id=d", "site_url=https://s",
            "api_base_url=https://a", "function_names=f1 f2",
        ):  # fmt: skip
            self.assertIn(line, out)
        self.assertFalse((self.dir / "plan.json").exists())

    def test_guard_rejection_stops_before_the_plan_is_applied(self) -> None:
        self.guard(3)
        done = self.run_tf()
        self.assertEqual(done.returncode, 1)
        self.assertIn("plan-guard reprovou o plano de staging (código 3)", done.stderr)
        self.assertFalse(any(c.startswith("apply") for c in self.calls()))
        self.assertFalse((self.dir / "plan.json").exists())
        self.assertEqual(self.out.read_text(), "")


class WorkflowsCallTheScriptsTest(unittest.TestCase):
    """Os workflows (pendentes ou já movidos) chamam os mesmos scripts; nada inline."""

    CALLS = [
        "publish-package.sh", "terraform-deploy.sh", "verify-functions.sh",
        "publish-site.sh", "publish-config.sh", "invalidate-cloudfront.sh", "smoke-test.sh",
    ]  # fmt: skip

    def targets(self) -> list[Path]:
        base = PENDING if PENDING.exists() else LIVE
        return [base / "deploy-staging.yml", base / "deploy-production.yml"]

    def test_both_workflows_call_every_script_and_keep_nothing_inline(self) -> None:
        for path in self.targets():
            text = path.read_text(encoding="utf-8")
            code = "\n".join(ln for ln in text.splitlines() if not ln.lstrip().startswith("#"))
            for call in self.CALLS:
                self.assertIn(f"scripts/{call}", code, f"{path.name} não chama {call}")
            for inline in ("aws s3api", "aws s3 cp", "aws cloudfront", "aws lambda", "terraform "):
                self.assertNotIn(inline, code, f"{path.name} ainda tem `{inline}` inline")

    def test_scripts_are_executable_and_strict(self) -> None:
        for call in WorkflowsCallTheScriptsTest.CALLS:
            script = SCRIPTS / call
            self.assertTrue(os.access(script, os.X_OK), script)
            self.assertIn("\nset -euo pipefail\n", script.read_text(encoding="utf-8"))


if __name__ == "__main__":
    unittest.main()
