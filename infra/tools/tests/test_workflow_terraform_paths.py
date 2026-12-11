"""O gatilho de terraform.yml cobre o outro lado dos contratos de infra/tools/tests (#400).

Lê o workflow como texto. Aceita o arquivo em `.github/workflows-pending/` enquanto o autor
não o move para `.github/workflows/`.
"""

from __future__ import annotations

import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
CANDIDATES = [
    ROOT / ".github" / "workflows-pending" / "terraform.yml",
    ROOT / ".github" / "workflows" / "terraform.yml",
]
WORKFLOW = next(p for p in CANDIDATES if p.exists()).read_text(encoding="utf-8")
PATHS = WORKFLOW.split("    paths:\n", 1)[1].split("\n\n", 1)[0]

# caminho do gatilho -> arquivo que o teste lê fora de infra/
CONTRACTS = {
    "api/app/quotas/**": "api/app/quotas/repository.py",
    "web/src/shared/config/**": "web/src/shared/config/runtimeConfig.ts",
    "web/src/app/router.tsx": "web/src/app/router.tsx",
    "api/.python-version": "api/.python-version",
    "scripts/build-functions.sh": "scripts/build-functions.sh",
}


class TerraformPathsTest(unittest.TestCase):
    def test_trigger_lists_the_other_side_of_each_contract(self) -> None:
        for pattern in CONTRACTS:
            self.assertIn(f'- "{pattern}"', PATHS)

    def test_contract_files_exist(self) -> None:
        for file in CONTRACTS.values():
            self.assertTrue((ROOT / file).exists(), file)

    def test_trigger_stays_pull_request_with_minimal_permissions(self) -> None:
        self.assertIn("  pull_request:\n", WORKFLOW)
        self.assertNotIn("pull_request_target", WORKFLOW.replace("`pull_request_target`", ""))
        self.assertIn("permissions:\n  contents: read\n", WORKFLOW)

    def test_the_infra_tests_run_in_the_static_job(self) -> None:
        self.assertIn("python3 -m unittest discover -s infra/tools/tests", WORKFLOW)


if __name__ == "__main__":
    unittest.main()
