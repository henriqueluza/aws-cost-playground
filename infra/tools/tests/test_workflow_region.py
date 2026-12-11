"""Região dos workflows com OIDC (ADR-0002, #530).

Deploy e plano assumem papéis em us-east-2, a região da hospedagem. O `prices.yml` fica em
us-east-1, o endpoint da Price List API. Os workflows são lidos como texto, sem PyYAML.
"""

import re
import unittest
from pathlib import Path

WORKFLOWS = Path(__file__).resolve().parents[3] / ".github" / "workflows"
AWS_REGION = re.compile(r"(?m)^\s*aws-region:\s*(?P<region>\S+)\s*$")
EXPECTED = {
    "deploy-staging.yml": ["us-east-2"],
    "deploy-production.yml": ["us-east-2"],
    "terraform.yml": ["us-east-2"],
    "prices.yml": ["us-east-1"],
}


class WorkflowRegionTest(unittest.TestCase):
    def test_cada_workflow_com_oidc_usa_a_regiao_do_adr(self) -> None:
        for name, expected in EXPECTED.items():
            with self.subTest(workflow=name):
                text = (WORKFLOWS / name).read_text(encoding="utf-8")
                found = [m["region"] for m in AWS_REGION.finditer(text)]
                self.assertEqual(found, expected)

    def test_nenhum_outro_workflow_escolhe_regiao(self) -> None:
        others = sorted(p.name for p in WORKFLOWS.glob("*.yml") if p.name not in EXPECTED)
        for name in others:
            with self.subTest(workflow=name):
                text = (WORKFLOWS / name).read_text(encoding="utf-8")
                self.assertIsNone(AWS_REGION.search(text))


if __name__ == "__main__":
    unittest.main()
