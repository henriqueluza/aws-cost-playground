# Referências e direção: landing (#467)

Vale para #468 (cabeçalho, hero, CTA), #469 (seções e rodapé) e #470 (SEO). O [DESIGN.md](../../DESIGN.md) vence em qualquer conflito.

## Referências

Vistas em 07/12/2026, renderizadas a 1440px. Só o padrão; nenhum desenho, texto, cor ou imagem foi copiado.

| Referência                                                                             | Padrão                                                                                                                               | Aproveitar                                         | Não aproveitar                                                                                          |
| -------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| [Cloudcraft](https://www.cloudcraft.co) (concorrente em diagramas)                     | Headline de duas linhas à esquerda; o diagrama do produto sangra pela direita; cabeçalho com poucos links, "Log in" e um botão cheio | O desenho é o hero; uma ação primária no cabeçalho | Isometria e animação em laço; a nossa promessa é o preço no desenho, não o mapa da infra viva           |
| [Infracost](https://www.infracost.io) (concorrente em custo)                           | Headline à esquerda e, à direita, um painel com a estimativa mensal                                                                  | O número em dólar visível na primeira dobra        | Slogan de nicho, fundo em gradiente, barras cinzas de enchimento, faixa de logos de clientes            |
| [AWS Pricing Calculator](https://calculator.aws) (a alternativa que o usuário conhece) | Título longo, caixa "criar estimativa" e a opção de usar sem login em segundo plano                                                  | Dizer que funciona sem login                       | Aqui "sem conta" vai na frase de apoio, não escondido; nada do azul-marinho, laranja ou logotipo da AWS |
| [Excalidraw](https://plus.excalidraw.com) (ferramenta de canvas sem cadastro)          | Headline curta, CTA que abre a própria ferramenta e a tela real logo abaixo                                                          | CTA nomeado pelo que abre; produto real na dobra   | Confete decorativo, palavra destacada na headline, selo de estrelas                                     |
| [Zed, via Supahero](https://supahero.io/hero/zed)                                      | Frase de apoio que diz o que a coisa é; captura grande do produto                                                                    | Captura real, grande, sem ilustração               | Três colunas com ícone, aviso de novidade acima do título, texto de interface em mono                   |

O land-book.com barrou o navegador automatizado (verificação anti-robô); as referências vêm do Supahero e dos próprios sites.

## Direção

`design-taste-frontend`: direção **`one-motif`** (seed 1667259616), sorteada com `--sector dev-tool --tone technical --have product-ui --keep palette,type` entre `quiet-instrument`, `one-motif` e `type-only-statement`. Escolhida porque a marca já tem uma forma própria para repetir; as outras duas deixam o produto fora ou quase fora da primeira dobra.

**Ideia:** nesta página, a **cota** da prancha (a linha com um tique em cada ponta, da marca) é o único motivo: toda cota mede algo e leva um texto verdadeiro.

Onde a cota aparece: na marca; sob a captura do hero, com o aviso de estimativa; como as etapas de "como funciona"; e ampliada no rodapé (a marca construída grande, em SVG inline). Não vira divisória nem marcador decorativo.

**Do sorteio, ajustado ao DESIGN.md:**

- Cor: só tinta e neutros. O "palco colorido" do hero é a moldura `--ground` com a captura numa folha `--surface` (`--radius-sheet`). Cor de categoria só dentro da captura; os ícones oficiais, só na lista de serviços.
- Tipo: IBM Plex Sans; valores em IBM Plex Mono. Os títulos usam `--fs-read-title` (28px, 600), o teto do DESIGN.md, no lugar dos 52–104px do sorteio; o peso visual vem da captura. Corpo em `--fs-read`.
- Movimento: só CSS. A captura do hero entra uma vez, por opacidade e `transform`, em `--t-changed` (o "shutter" por `clip-path` do sorteio sai: o DESIGN.md só anima cor, opacidade e `transform`); hover e foco nos controles. Sem GSAP, Lenis ou entrada em scroll; `prefers-reduced-motion` mostra tudo parado.
- Imagem: capturas reais do `/playground` nos dois temas, servidas pelo próprio site, recortadas no carimbo e nos blocos vizinhos. Sem as fotos externas do sorteio (CSP) e sem o mínimo de quatro fotos.

**Composições trocadas** (o conteúdo não cabia): `how-it-works` → `stages-as-one-bar` (não há estados para um controle deslizante; as etapas não têm duração medida, então têm larguras iguais); `list` → `line-up-one-size` (20 serviços, não uma agenda); `about` → `side-facts-wide-paragraph` (não há retrato). O rodapé sorteado ficou.

## Estrutura e copy

### 1. Cabeçalho e hero (#468)

Marca + nome à esquerda; à direita, toggle de tema, "Entrar" e "Abrir o playground".

> # Cada bloco AWS com o custo estimado
>
> Monte a arquitetura num canvas e veja o custo mensal de cada bloco e de cada conexão cobrada, calculado de preços públicos da AWS. Sem conta.
>
> **[Abrir o playground]**

Há um só botão primário visível por vez: no hero o cheio é o dele, e o do cabeçalho é secundário. Cota sob a captura: "Estimativa on-demand, não é cotação oficial. A data dos preços está no carimbo."

Desktop: título e apoio à esquerda, captura sangrando à direita e embaixo. A 360px: título, apoio, botão e a captura recortada no carimbo, em tamanho real. O editor pede 1024px ou mais: em tela menor, a página não sugere uso no celular e diz junto do botão "A edição precisa de uma tela maior".

### 2. Como o número nasce (#469)

- Primeiro, abra o template de 20 blocos, já calculado.
- Depois, troque blocos, atributos e conexões; o preço recalcula na hora.
- Então descreva a carga em português. Precisa de conta e há limite diário: até 5 estimativas por pessoa, dentro de um total do serviço.
- Por fim, exporte o Terraform ou compare dois designs. Salvar na conta pede login.

### 3. Os 20 serviços cobertos (#469)

Tabela num só tamanho, agrupada pelas oito categorias do DESIGN.md, com o ícone oficial de cada serviço. Nota: "IAM, CloudFormation e ECS não têm custo próprio; no ECS, o custo é o do EC2."

### 4. O que a estimativa é, e o que não é (#469)

> É um valor mensal on-demand, separado em fixo e variável, calculado no seu navegador a partir de um catálogo com data, com free tier e mínimos de cobrança. Não é cotação nem fatura: não considera Savings Plans, instâncias reservadas, Spot ou descontos de contrato.

Fatos ao lado: regiões `us-east-1` ou `sa-east-1` (uma por design); valores em dólar; interface em português.

### 5. Rodapé (#469)

Marca ampliada; links "Abrir o playground", "Privacidade" e "Termos"; o aviso de não afiliação com o texto exato do DESIGN.md.

## O que não entra

Depoimentos, clientes, logos de empresas, números de uso, alegação de precisão (a meta de ±15% do PRD não é prova publicada), preço de exemplo escrito à mão na copy, rótulos acima de título, numeração de seção.

## 6. Imagem Open Graph (`web/public/og.png`, #470)

Galeria: [ogimage.gallery](https://ogimage.gallery) (a listagem só traz miniaturas, sem notas; padrão observado em Baseten, Liveblocks, Coder e v0: marca pequena + nome num canto e uma frase curta grande, legível em miniatura). Decisão, sem copiar layout de ninguém:

- 1200x630, uma frase só (a headline da landing, 84px) e a marca construída (SVG da `BrandMark`) com o nome, em tinta sobre a folha branca e a moldura `--ground` do DESIGN.md.
- A cota ("custo mensal", com a régua de cotagem) é o motivo único, como no hero. Sem ícone, logotipo ou cor da AWS: o aviso de não afiliação cobre peça com ícone da AWS, e esta não tem nenhum. Sem número, preço ou métrica.
- Texto mínimo de 22px: legível a 300px de largura. PNG (SVG não vale em cards), arquivo em `public/`, sem `data:`.
