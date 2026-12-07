---
version: 1
slug: "web-src-features-landing"
primary_target: "web/src/features/landing"
related_targets: []
---

# Surface brief: landing (web/src/features/landing)

- **Modo:** Persuade. Construção code-led; o comp é o produto real (capturas do `/playground`).
- **Público e tarefa:** quem começa um projeto na AWS e quer saber, em poucos segundos, o que é e se funciona sem conta. Tarefa principal: abrir o playground.
- **Ação mais frequente:** "Abrir o playground" (um primário por tela; o do cabeçalho é secundário).
- **Restrições:** CSP sem inline nem recurso externo; imagens servidas pelo site; nada de depoimento, cliente ou métrica inventados (PRODUCT.md); o `DESIGN.md` vence qualquer valor do sorteio.
- **Sistema visual:** `DESIGN.md` na raiz; referências e direção em `docs/design/references-landing.md` (#467).

## Direction contract

THESIS: a landing é a mesma prancha do editor, vista de fora: o produto real é o hero e a cota da marca mede a captura.

FORM: `one-motif` (seed 1667259616), com o motivo trocado do "círculo gigante" para a cota da prancha: linha com um tique em cada ponta, sempre medindo algo e com texto verdadeiro. A forma gigante e as fotos do sorteio saem: o DESIGN.md pede título de 28px e a CSP barra imagem externa.

FIRST VIEWPORT (1440 × 900): título e apoio à esquerda, captura do `/playground` sangrando à direita, a cota com o aviso de estimativa embaixo. A 360px: título, apoio, botão e a captura recortada no carimbo.
