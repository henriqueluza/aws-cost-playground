# Referências: barra superior do playground (#453)

Galeria: navbar.gallery, vista em 07/12/2026 pelo WebFetch. A galeria só expõe nome, URL e tipo (Dropdown, Mega Menu) de cada barra: o padrão estrutural de cada uma não veio no texto e **não foi inventado**. Referência parcial; a decisão se apoia no `DESIGN.md` e em `ux-laws`.

| Referência | Padrão observável | Para nós |
|---|---|---|
| [Browserbase](https://www.browserbase.com/) (Dropdown) | Menu de uma barra agrupa itens por assunto, cada item com ícone e uma linha | Adotado o agrupamento num menu; sem ícones nem descrição: o Arquivo tem 3 itens de ação |
| [Heron AI](http://heronaiapp.com/) (Dropdown) | Navegação em dropdown | Mesmo padrão: o que é raro vai para o menu |
| [Velt](https://velt.dev/) (Mega Menu) | Mega menu de marketing | Não se aplica: barra de ferramenta, três itens, nada de painel largo |

**Decisão:** marca à esquerda, grupo do design a seguir, ações secundárias num menu "Arquivo", um primário ("Salvar") na ponta direita; grupos por espaço, sem divisórias.

## Conta (#454)

Mesma limitação da galeria (só nome, URL e tipo; a home é o que o `curl` alcança, as fichas das barras não): nada estrutural foi inventado. Padrão adotado por Jakob e pelo que a galeria mostra em barras de produto: a conta é o último item antes do controle de tema, um gatilho com o nome da pessoa que abre um menu curto (Conta, Sair). Sem avatar e sem ícone: o e-mail é o identificador.
