# Histórias de usuário com critérios de aceite

- **Fonte:** escopo fechado do [PRD](../product/aws-cost-playground/PRD.md) (F1 a F32) e os 7 épicos.
- **Formato:** "Como <persona>, quero <ação>, para <benefício>", com critérios de aceite em Dado/Quando/Então. Cada história virou uma ou mais Issues no GitHub (uma Issue = uma branch = um PR); os critérios de aceite da Issue são a lista verificável que o revisor confere.
- **Pronto:** uma história só fecha quando cumpre a [Definição de Pronto](definicao-de-pronto.md).

## Personas

| Persona | Quem é | O que espera |
|---|---|---|
| **Ana, dev começando um projeto** | Desenvolvedora que vai subir o primeiro sistema na AWS e precisa de um número para o orçamento | Montar a arquitetura rápido e ver quanto custa por mês, sem planilha |
| **Bruno, estudante de cloud** | Estuda AWS e system design; quer entender de onde vem cada centavo | Ver o custo por bloco e por aresta, e os custos que ninguém lembra |
| **Carla, recrutadora curiosa** | Visitante sem conta, chega pela landing | Entender o produto em segundos e testar sem cadastro |
| **Autor/operador** | Mantém o produto e paga a conta | Custo de hospedagem baixo, sem abuso, com alarmes e runbooks |

## Épico 2 — Editor visual (F1 a F7)

### US-01 · Montar a arquitetura no canvas (F1, F2)
Como **Ana**, quero arrastar serviços da paleta para o canvas e conectá-los, para desenhar a arquitetura que pretendo subir.

- **Dado** o editor aberto, **quando** arrasto um bloco da paleta, **então** ele aparece no canvas com o custo calculado.
- **Dado** dois blocos, **quando** ligo a saída de um à entrada do outro, **então** a aresta é criada com o tipo permitido pelo contrato (`contracts/edges.json`); tipo proibido não é criado.
- **Dado** qualquer mudança, **quando** uso desfazer/refazer, **então** o canvas e o total voltam ao estado anterior.
- A paleta lista exatamente os 20 blocos do MVP, agrupados por categoria.

### US-02 · Configurar um bloco (F3)
Como **Ana**, quero escolher o SKU (tipo de instância, memória, classe de armazenamento, AZ) e o uso mensal de um bloco, para que o preço reflita o que vou contratar.

- **Dado** um bloco selecionado, **quando** abro a aba Bloco, **então** vejo só os atributos fechados daquele serviço (ex.: RDS: mecanismo, classe, implantação, zona).
- **Quando** mudo um atributo ou valor de uso, **então** o total recalcula sem chamar a rede.
- Valor fora da faixa permitida é recusado com mensagem junto ao campo.

### US-03 · Arestas tipadas e custos invisíveis (F4, F13)
Como **Bruno**, quero ver quanto custam o tráfego para a internet, entre AZs, o processamento do NAT e a ingestão de logs, para entender os custos que não aparecem na fatura de cada serviço.

- Arestas `data`, `runs-on` (ECS sobre EC2) e `logs` (bloco → CloudWatch) existem e são distinguíveis pela legenda.
- O nó fixo `Internet` existe em todo design e não pode ser apagado.
- O painel de custo mostra custo por aresta além do custo por bloco.

### US-04 · Começar de um template calculado (F5)
Como **Carla**, quero que o editor abra com uma arquitetura de exemplo já calculada, para entender o produto sem montar nada.

- **Dado** um visitante sem conta, **quando** abre `/playground`, **então** vê os 20 blocos, uma descrição de carga de exemplo e um total mensal diferente de zero.

### US-05 · Escolher a região (F6)
Como **Ana**, quero escolher entre us-east-1 e sa-east-1, para comparar o custo de hospedar no Brasil.

- Trocar a região recarrega o catálogo daquela região e recalcula tudo; um design tem uma região só.

### US-06 · Baixar e abrir o design como arquivo (F7)
Como **Bruno**, quero baixar meu design em JSON e abri-lo depois, para guardar sem criar conta.

- O arquivo baixado abre de volta idêntico.
- Arquivo inválido, de versão antiga ou grande demais mostra mensagem clara e não altera o design aberto.
- Texto do arquivo nunca é interpretado como HTML (proteção contra XSS, ameaça T4).

## Épico 3 — Catálogo e motor de preço (F8 a F16)

### US-07 · Preço de SKUs reais (F8, F10–F12, F14)
Como **Ana**, quero que o preço venha da Price List API da AWS, com free tier e mínimos de cobrança, para confiar no número.

- O catálogo é gerado por `pricing/` a partir da Price List API e versionado em `web/public/prices/<região>/`; um workflow semanal abre PR com a atualização.
- Os blocos de nível A, B e C têm preço (C com custo zero e explicação).
- Os 3 cenários de referência são testes automatizados do motor.

### US-08 · Painel de custo (F9, F15)
Como **Bruno**, quero ver o total mensal, o custo por bloco e por aresta e a divisão entre fixo e variável, para saber onde está o dinheiro.

- O total muda a cada alteração de bloco, atributo, aresta ou uso, sem recarregar a página.
- Fixo + variável = total, com arredondamento em decimal de ponto fixo (sem erro de ponto flutuante).
- A lista por bloco é ordenada do maior para o menor custo.

### US-09 · Aviso de estimativa (F16)
Como **autor**, quero que todo número venha com o aviso de que é estimativa on-demand com a data do catálogo, para não parecer cotação oficial.

- O aviso aparece no painel, na comparação e em todo arquivo exportado.

## Épico 5 — Carga por linguagem natural (F17 a F21)

### US-10 · Descrever a carga em texto (F17, F18)
Como **Ana** (logada), quero descrever a carga ("1.000 usuários por mês, 1 milhão de requisições") e clicar em "Re-estimar carga", para preencher o uso de cada bloco sem calcular à mão.

- A LLM devolve só números por id de bloco/aresta; ids desconhecidos são descartados e valores fora de faixa recusados.
- Cada valor mostra a origem: estimado, padrão ou alterado à mão.
- Nenhum texto livre da LLM é exibido (ameaça T2, prompt injection).

### US-11 · Override manual (F19)
Como **Ana**, quero corrigir à mão um valor estimado, para que minha correção vença a LLM e sobreviva a novas estimativas.

- **Dado** um valor alterado à mão, **quando** re-estimo a carga, **então** o valor manual continua.

### US-12 · Estimativa desatualizada (F20)
Como **Bruno**, quero saber quando mudei o diagrama depois da última estimativa, para não confiar em números velhos.

- Mudar o diagrama marca a estimativa como desatualizada; a chamada à LLM só acontece no clique.

### US-13 · Quota de estimativas (F21)
Como **autor**, quero limitar a 5 estimativas por dia por usuário e 30 por dia no total, para que o custo da LLM tenha teto.

- O contador "Restam N de 5 hoje" aparece no painel.
- Esgotada a quota, a mensagem diz quando ela volta; nada é cobrado.
- As duas quotas são descontadas numa transação só (`TransactWriteItems`).

## Épico 4 — Conta, designs e conformidade (F22 a F26)

### US-14 · Criar conta e entrar (F22)
Como **Carla**, quero criar conta com verificação de e-mail, entrar, sair e recuperar a senha, para salvar meus designs.

- Login pelo login gerenciado do Cognito com PKCE; a identidade no servidor vem só do `sub` do JWT.

### US-15 · Salvar e gerenciar designs (F23)
Como **Ana**, quero salvar, listar, abrir, renomear, duplicar e apagar designs, para manter várias versões da arquitetura.

- Cada usuário vê só os próprios designs (teste de acesso cruzado obrigatório, ameaça T3).
- Limite de designs por usuário e tamanho máximo do documento (100.000 bytes).

### US-16 · Conflito entre abas (F24)
Como **Ana**, quero ser avisada quando o mesmo design foi salvo em outra aba, para não sobrescrever trabalho.

- Salvar com versão antiga responde conflito; nada é sobrescrito e a tela oferece recarregar.

### US-17 · Excluir a conta (F25)
Como **Carla**, quero excluir minha conta, para apagar meus dados (LGPD).

- Apaga designs, contadores e o usuário do Cognito; o marcador de conta excluída impede escrita com token ainda válido.

### US-18 · Privacidade e termos (F26)
Como **Carla**, quero ler a política de privacidade e os termos de uso, para saber o que acontece com meus dados.

- Páginas `/privacidade` e `/termos`, ligadas no rodapé, legíveis no celular.

## Épico 6 — Export e comparação (F27, F28)

### US-19 · Exportar para Terraform (F27)
Como **Ana**, quero exportar o design para Terraform, para começar a infraestrutura a partir do que desenhei.

- O arquivo é gerado no navegador, sem LLM, com o aviso de estimativa.
- O Terraform dos 3 cenários passa em `terraform validate` no CI.

### US-20 · Comparar dois designs (F28)
Como **Bruno**, quero comparar dois designs lado a lado, para escolher a arquitetura mais barata para a mesma carga.

- Cada lado pode vir do editor, de um arquivo JSON ou de um design salvo.
- A tela mostra total, fixo, variável e a diferença por tipo de bloco; regiões diferentes geram aviso.

## Épico 7 — Infraestrutura, deploy e operação (F29 a F32)

### US-21 · Ambientes e deploy (F29, F30)
Como **autor**, quero staging automático e produção só por disparo manual, com a infraestrutura em Terraform revisada por PR, para publicar com segurança.

- O mesmo artefato vai para staging e produção; produção só pelo workflow `deploy-production` disparado por humano.
- Agentes nunca aplicam infra; plano com `delete`/`replace` exige humano.

### US-22 · Operação (F31, F32)
Como **autor**, quero runbooks, logs estruturados sem dado pessoal e alarmes de erro e de throttle, para operar sozinho.

- Runbooks de rollback, rotação de segredos, guardrails de custo, alarmes e exclusão de conta em `docs/runbooks/`.
- Cinco alarmes do CloudWatch com aviso por e-mail via SNS.

## Épico 1 — Fundação (transversal)

### US-23 · Contratos e esqueleto
Como **time de agentes**, queremos o schema do documento do design, o formato do catálogo e o contrato de blocos e arestas definidos antes das telas, para trabalhar em paralelo sem quebrar uns aos outros.

- `contracts/blocks.json` e `contracts/edges.json` são lidos pelo `web/` e pela `api/`; exemplos compartilhados validam os dois lados.
- Lint de arquitetura (eslint-plugin-boundaries e import-linter) falha o CI se uma camada importar o que não pode.

## Rastreabilidade

| História | Funcionalidades | Épico | Evidência principal |
|---|---|---|---|
| US-01 a US-06 | F1–F7 | 2 | e2e `anonymous-flow`, `paleta`, `canvas-legivel` |
| US-07 a US-09 | F8–F16 | 3 | testes do motor e dos 3 cenários (`docs/scenarios.md`) |
| US-10 a US-13 | F17–F21 | 5 | `api/tests` (revalidação, quotas), `web/src/features/workload` |
| US-14 a US-18 | F22–F26 | 4 | e2e `account-flow`, `sign-up`; testes de acesso cruzado |
| US-19, US-20 | F27, F28 | 6 | e2e `export`; workflow `export-validate`; tela `/comparar` |
| US-21, US-22 | F29–F32 | 7 | `infra/`, workflows de deploy, `docs/runbooks/` |
| US-23 | fundação | 1 | `contracts/`, `web/src/architecture.test.ts` |
