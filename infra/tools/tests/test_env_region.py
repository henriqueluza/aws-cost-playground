"""Região dos ambientes (ADR-0002): provider, backend e `local.region` não podem divergir."""

import re
import unittest
from pathlib import Path

ENVS = Path(__file__).resolve().parents[2] / "envs"
REGION = "us-east-2"
PROVIDER = re.compile(r'provider\s+"aws"\s*\{(?P<body>.*?)\n\}', re.S)
LOCAL_REGION = re.compile(r'(?m)^\s*region\s*=\s*"(?P<region>[a-z]{2}-[a-z]+-\d)"\s*$')


class EnvRegionTest(unittest.TestCase):
    def test_provider_backend_e_local_na_regiao_do_adr(self) -> None:
        for env in ("staging", "production"):
            with self.subTest(env=env):
                root = ENVS / env
                provider = PROVIDER.search((root / "versions.tf").read_text(encoding="utf-8"))
                assert provider is not None
                self.assertRegex(provider["body"], r"(?m)^\s*region\s*=\s*local\.region\s*$")
                self.assertNotRegex(provider["body"], r'region\s*=\s*"')
                # `main.tf` tem um único `region = "<literal>"`: o de `locals`.
                main = [m["region"] for m in LOCAL_REGION.finditer((root / "main.tf").read_text(encoding="utf-8"))]
                self.assertEqual(main, [REGION])
                # O backend não aceita local: o literal repete a região e tem de ser o mesmo.
                backend = [m["region"] for m in LOCAL_REGION.finditer((root / "backend.tf").read_text(encoding="utf-8"))]
                self.assertEqual(backend, [REGION])


if __name__ == "__main__":
    unittest.main()
