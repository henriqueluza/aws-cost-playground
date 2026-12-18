"""Logos do login gerenciado do Cognito (#534): a API recusa SVG com atributos de acessibilidade.

No primeiro deploy, `CreateManagedLoginBranding` respondeu `element [svg#role|aria-label] is not
allowed` para os dois logos. O texto alternativo do logo é do próprio login gerenciado.
"""

import unittest
import xml.etree.ElementTree as ET
from pathlib import Path

ASSETS = Path(__file__).resolve().parents[2] / "modules" / "auth" / "assets"
LOGOS = ("logo-light.svg", "logo-dark.svg")


def forbidden_attributes(svg: str) -> list[str]:
    found = []
    for element in ET.fromstring(svg).iter():
        tag = element.tag.split("}")[-1]
        found += [f"{tag}#{name}" for name in element.attrib if name == "role" or name.startswith("aria-")]
    return found


class AuthLogosTest(unittest.TestCase):
    def test_logos_sem_role_nem_aria(self) -> None:
        for name in LOGOS:
            with self.subTest(logo=name):
                svg = (ASSETS / name).read_text(encoding="utf-8")
                self.assertEqual(forbidden_attributes(svg), [])

    def test_proporcao_aceita_pelo_cognito(self) -> None:
        # #538: "Assets of SubType LOGO must have a width:height ratio between 1:1 and 4:1".
        for name in LOGOS:
            with self.subTest(logo=name):
                root = ET.fromstring((ASSETS / name).read_text(encoding="utf-8"))
                width, height = float(root.attrib["width"]), float(root.attrib["height"])
                view_width, view_height = (float(v) for v in root.attrib["viewBox"].split()[2:])
                self.assertEqual(width / height, view_width / view_height, "width/height diferente do viewBox")
                self.assertTrue(1 <= width / height <= 4, f"proporção {width / height:.2f}:1 fora de 1:1 a 4:1")

    def test_detecta_o_atributo_que_o_cognito_recusou(self) -> None:
        svg = '<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="x"><path d="M0 0"/></svg>'
        self.assertEqual(forbidden_attributes(svg), ["svg#role", "svg#aria-label"])


if __name__ == "__main__":
    unittest.main()
