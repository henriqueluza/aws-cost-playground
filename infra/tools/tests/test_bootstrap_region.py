"""Região do bootstrap (ADR-0002): o provider e os ARNs regionais não podem divergir."""

import re
import unittest
from pathlib import Path

BOOTSTRAP = Path(__file__).resolve().parents[2] / "bootstrap"
PROVIDER = re.compile(r'provider\s+"aws"\s*\{(?P<body>.*?)\n\}', re.S)
LOCAL_REGION = re.compile(r'^\s*region\s*=\s*"(?P<region>[a-z]{2}-[a-z]+-\d)"\s*$', re.M)


class BootstrapRegionTest(unittest.TestCase):
    def test_provider_usa_a_regiao_dos_arns(self) -> None:
        # Os ARNs regionais saem de `local.region` (`boundary.tf`); o provider também, para que
        # trocar a região num lugar só não deixe recursos e permissões em regiões diferentes.
        match = PROVIDER.search((BOOTSTRAP / "versions.tf").read_text(encoding="utf-8"))
        assert match is not None
        self.assertRegex(match["body"], r"(?m)^\s*region\s*=\s*local\.region\s*$", "provider fora de local.region")
        self.assertNotRegex(match["body"], r'region\s*=\s*"', "provider com região literal")

    def test_regiao_do_adr_0002(self) -> None:
        boundary = (BOOTSTRAP / "boundary.tf").read_text(encoding="utf-8")
        self.assertEqual([m["region"] for m in LOCAL_REGION.finditer(boundary)], ["us-east-2"])
        # Certificados do CloudFront e do domínio do Cognito só existem em us-east-1.
        self.assertRegex(boundary, r'certificate_regions\s*=\s*\["us-east-1",\s*local\.region\]')


if __name__ == "__main__":
    unittest.main()
