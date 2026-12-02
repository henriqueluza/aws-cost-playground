"""Testes da #408: texto do plan-guard cita importação e `paths` do terraform.yml.

Leem `.github/workflows-pending/<nome>.yml` enquanto o autor não faz o `git mv`
(README em `.github/workflows-pending/`); depois, `.github/workflows/<nome>.yml`.
"""

from __future__ import annotations

import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]


def workflow(name: str) -> str:
    for base in ("workflows-pending", "workflows"):
        path = ROOT / ".github" / base / name
        if path.exists():
            return path.read_text(encoding="utf-8")
    raise FileNotFoundError(name)


class PlanGuardTextTest(unittest.TestCase):
    def test_terraform_comment_and_error_cite_import(self) -> None:
        text = workflow("terraform.yml")
        self.assertIn("apaga, substitui, esquece ou importa recursos", text)
        self.assertIn("com delete/replace/forget/import;", text)

    def test_deploys_cite_import(self) -> None:
        for name in ("deploy-staging.yml", "deploy-production.yml"):
            with self.subTest(name=name):
                self.assertIn("delete/replace/forget/import", workflow(name))
                self.assertNotIn("delete/replace/forget para", workflow(name))


class TerraformPathsTest(unittest.TestCase):
    def test_static_job_triggers_on_ci_test_inputs(self) -> None:
        head = workflow("terraform.yml").split("permissions:", 1)[0]
        for path in (
            ".github/workflows/validate.yml",
            ".github/pr-size-ignore",
            "scripts/pr-size.py",
            "scripts/build-functions.sh",
        ):
            with self.subTest(path=path):
                self.assertIn(f'- "{path}"', head)

    def test_build_functions_comment_cites_both_deploy_tests(self) -> None:
        head = workflow("terraform.yml").split("permissions:", 1)[0]
        self.assertIn("test_workflow_deploy_staging.py e test_workflow_deploy_production.py", head)


if __name__ == "__main__":
    unittest.main()
