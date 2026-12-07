# Export para Terraform

O export transforma o design num arquivo Terraform (HCL). Este documento descreve o construtor de HCL e os nomes de recurso (Issue #64) e fixa as regras que os geradores de bloco (#65, #66 e #67) seguem.

- **Origem:** [ADR-0001](ADR-0001-stack.md) e o PRD (F27). Formato do design em [design-document.md](design-document.md); contrato dos blocos em [block-contract.md](block-contract.md).
- **Onde mora:** `web/src/features/export/model/hcl.ts` (construtor e `renderHcl`) e `model/names.ts` (nomes). Se este texto e o código divergirem, vale o código.

## O que é e o que não é

- É um export gerado no navegador, sem LLM e sem rede, a partir do design já validado.
- É um ponto de partida, sem garantia. O arquivo precisa de revisão antes de aplicar em qualquer conta.
- Preço e `Decimal` não fazem parte do export: o arquivo descreve recursos, não custo.
- A saída é uma lista `{ path, content }`. O `path` vem de uma lista fixa; hoje só `main.tf`, como pede a #64. Nenhum caminho sai de dado do usuário.
- Baixar os arquivos é outra camada (#268); o export só devolve texto.

## Modelo de ameaça

O export é geração de código a partir de dado do usuário: rótulo do bloco, atributos e uso. A ameaça central é injeção em HCL, por exemplo um rótulo que fecha o literal, abre um recurso novo ou escreve uma interpolação (`${...}`).

Regra: **nenhum texto chega a um `.tf` fora do construtor `hcl`.** Os geradores montam nós e nunca concatenam texto.

## O construtor

Cada função devolve um nó; `renderHcl(nodes)` produz o arquivo (determinístico, `\n` no fim, no formato do `terraform fmt`).

| Função                       | Aceita                                                       | Recusa com `HclError`                                                                       |
| ---------------------------- | ------------------------------------------------------------ | ------------------------------------------------------------------------------------------- |
| `hcl.string(texto)`          | Qualquer texto; sai como literal escapado                    | Nada                                                                                        |
| `hcl.number(n)`              | Número finito                                                | `NaN`, infinito e módulo de 1e15 ou mais com fração                                         |
| `hcl.bool(b)`                | Booleano                                                     | Nada                                                                                        |
| `hcl.list(valores)`          | Lista de valores, numa linha                                 | O que os itens recusarem                                                                    |
| `hcl.map(objeto)`            | Objeto `{ "chave" = valor }`; chave sempre entre aspas       | O que os valores recusarem                                                                  |
| `hcl.ref(...partes)`         | Primeira parte e demais partes de texto são identificadores; parte numérica é índice; `hcl.countIndex` vira `[count.index]` (a instância da vez num recurso com `count`) | Identificador fora de `[A-Za-z_][A-Za-z0-9_]{0,63}`; índice que não seja inteiro seguro não negativo; objeto que não seja `hcl.countIndex`; referência sem identificador inicial |
| `hcl.call(nome, args)`       | `nome` de uma lista fechada (`HCL_FUNCTIONS`, hoje `format` e `base64encode`); argumentos são valores do construtor | Função fora da lista (erro em `renderHcl`) e o que os argumentos recusarem |
| `hcl.attr(nome, valor)`      | `nome` identificador                                         | Nome fora do padrão de identificador                                                        |
| `hcl.block(tipo, rótulos, corpo)` | `tipo` e cada rótulo identificadores (rótulo sai entre aspas) | Tipo ou rótulo fora do padrão de identificador                                         |
| `hcl.comment(texto)`         | Qualquer texto                                               | Nada (o texto é neutralizado)                                                               |

Os erros são lançados em `renderHcl`, não na criação do nó.

## Escape e formatação

- **String (`quoteHclString`):** barra invertida e aspas recebem barra; `\n`, `\r` e `\t` viram as formas curtas; `${` vira `$${` e `%{` vira `%%{`. Caracteres de controle e de formato (categorias Unicode Cc, Cf, Zl e Zp, o que inclui marcadores bidi e largura zero) viram `\uNNNN` ou `\UNNNNNNNN`. Surrogate solto vira U+FFFD. O resto do Unicode sai como está (o arquivo é UTF-8).
- **Chave de mapa:** sempre literal entre aspas, com as mesmas regras da string.
- **Comentário:** sempre `#` de uma linha. Controle e formato viram espaço e o fim de comentário de bloco (`*/`) é quebrado, então o texto não escapa da linha.
- **Número:** sem notação exponencial. Inteiro seguro sai como está; fração sai com até 6 casas. Módulo a partir de 1e15 com fração é recusado.

## Nomes de recurso

`terraformName(texto, fallback)` e `uniqueNames(itens)` geram o rótulo do recurso a partir do rótulo do bloco.

- Só `[a-z0-9_]`, começando por letra: nome que começa por dígito ganha o prefixo `r_`.
- Acento é reduzido à letra base (NFKD); qualquer outra sequência vira um `_`.
- No máximo 48 caracteres, já com o sufixo de colisão. Só os primeiros 256 caracteres do texto são lidos.
- Fallback quando o texto não deixa letra nem dígito: o tipo do bloco sem `aws.`, depois `bloco`.
- Colisão resolvida por sufixo `_2`, `_3`... na ordem recebida. `buildExportModel` ordena os blocos por id, então o mesmo design dá sempre os mesmos nomes.

## Registro de geradores e `exportDesign`

Sobre o construtor (#267):

- **`BlockGenerator`** (`model/generator.ts`): função pura `(GeneratorInput) => GeneratorOutput`, um arquivo por tipo de bloco em `model/generators/`, registrada em `BLOCK_GENERATORS` (`Record<BlockType, BlockGenerator>`: o compilador recusa um bloco do PRD sem entrada).
  - Entrada: `block` (`id`, `type`, `name`, `label`, `attributes`, `usage`), `links` (arestas que tocam o bloco, na ordem do id da aresta: `kind`, `role` `source` ou `target`, e `peer`, que é `undefined` quando o outro lado é a internet), `designLinks` (as arestas de todos os blocos, por id do bloco, para o que é gerado uma vez por design enxergar quem fala com quem), `blocks` (todos os blocos conferidos, para o que é gerado uma vez por design, como rede e AZs) e `region`.
  - Saída: `nodes` (nós do construtor) e `exported`. `exported: false` põe o bloco na lista de não exportados do cabeçalho.
- **Gerador provisório** (`generators/provisional.ts`): devolve o comentário "Não suportado ainda" e `exported: false`. `PROVISIONAL_BLOCK_TYPES` lista os tipos que ainda estão nele; hoje nenhum: com a #67 todos os tipos têm gerador real e a lista de `registry.test.ts` ficou vazia.
- **`buildExportModel`** (`model/exportBlocks.ts`): lê o design pelo contrato dos blocos. Atributos: só as chaves do contrato, cada uma com uma das opções aceitas (ausente recebe o padrão); valor fora das opções recusa o bloco (`invalid-attribute`), tipo fora do contrato também (`unknown-type`). Uso: o efetivo (override vence), só com as chaves do contrato, limitado à faixa. Blocos ordenados por id; nomes por `uniqueNames`. Aresta para bloco recusado não vira ligação.
- **`exportDesign(input)`** (`application/exportDesign.ts`): valida o documento de novo (`designDocumentSchema`) e devolve `{ ok: true, files }` ou `{ ok: false, error }`. Os erros são dois: `invalid-design` (o documento não passa no schema) e `generation-failed` (um gerador devolveu um nó que o construtor recusa, ou lançou). A falha é fechada: nos dois casos não sai arquivo nenhum, nem parcial, e a mensagem da exceção não é repassada. Quem chama (o painel da #268) mostra um erro e não baixa nada. O `main.tf` traz, nesta ordem: o aviso fixo (ponto de partida sem garantia, custos são estimativa, sem credenciais), a contagem de blocos exportados com a lista dos não exportados e o motivo, o bloco `terraform` com as versões fixadas, a variável `aws_region`, o `provider "aws"` com `default_tags`, e uma seção por bloco aberta por um comentário com tipo, rótulo e nome de recurso.
- **Apoio comum** (`model/generators/`): `policyDocument.ts` tem `policyDocument`, `policyJson` e `denyInsecureTransport`, que escrevem a política de IAM como `data "aws_iam_policy_document"`, sem JSON à mão nem `jsonencode`. O principal aceita `Service` e `AWS`, e o identificador pode ser uma referência (por exemplo uma variável ou o `account_id` de um `data.aws_caller_identity`), não só texto. `privateBucket.ts` tem `privateBucket` (bucket privado com bloqueio de acesso público e SSE AES256, para logs e artefatos), `bucketRef` e `bucketObjects` (referência ao bucket e ARN dos objetos). `links.ts` tem `dataPeers`: os pares ligados por aresta de dados, sem repetição e na ordem das arestas. O apoio de teste destes geradores está em `test/generatorHarness.ts`, sobre o `generatorKit.ts`: leitura estrutural de blocos repetidos (declarações de política, origens) e a bateria dos dois cenários de referência.
- **Rótulo derivado:** recurso extra do mesmo tipo usa `<nome>__<sufixo>` (por exemplo `api__assume`, `api__package`, `worker__sqs_1`). `terraformName` nunca produz `__`, então o rótulo não colide com nome de bloco.

Nenhum bloco some: sem gerador real, de tipo desconhecido ou com atributo fora do contrato, ele aparece como comentário e na lista do cabeçalho.

## Rede compartilhada (#66)

`model/generators/network.ts` emite VPC, sub-redes, rotas e security groups uma vez por design.

- **Mecanismo:** cada gerador de bloco em VPC devolve `withNetwork(input, nodes)`. A rede entra só na saída do primeiro bloco, na ordem do id, cujo tipo está em `NETWORK_OWNERS` (hoje `aws.alb`, `aws.ec2`, `aws.elasticache`, `aws.nat-gateway` e `aws.rds`; `aws.cloudwatch` não usa a rede); os demais só a referenciam. Os nomes são fixos (`aws_vpc.main`, `aws_subnet.public_a`, `aws_security_group.app` etc.), então a referência não depende de quem emitiu. `NETWORK_OWNERS` cresce a cada gerador em VPC entregue.
- **Zonas:** o atributo `az` do bloco (EC2, RDS, ElastiCache); sem ele, `a`. O design usa as zonas dos blocos, completadas até duas (ALB e grupos de sub-redes do RDS e do ElastiCache exigem pelo menos duas). O nome da zona sai de `format("%s%s", var.aws_region, "a")`, via `hcl.call`.
- **CIDRs:** VPC `10.0.0.0/16`; sub-rede pública `10.0.<n>.0/24` e privada `10.0.<10+n>.0/24`, com `n` = 0, 1, 2 para as zonas a, b, c. Sub-redes não dão IP público no lançamento. Há uma tabela de rotas pública (rota `0.0.0.0/0` no internet gateway) e uma privada por zona, sem rota de saída: só o bloco de NAT Gateway emite a rota padrão (`0.0.0.0/0`) das tabelas privadas; sem ele, as sub-redes privadas não saem para a internet. O security group padrão da VPC fica sem regras.
- **Security groups:** um por papel (`alb`, `app`, `db`, `cache`), só para os papéis presentes no design. Regras são recursos `aws_vpc_security_group_{ingress,egress}_rule`, sempre TCP numa porta. Os pares `alb-app`, `app-db` e `app-cache` só abrem se houver aresta `data` entre blocos desses papéis. Só quando o design não tem nenhuma aresta `data` entre blocos com papel vale a cadeia inteira. Outro par nunca é aberto: uma aresta do ALB direto para o banco não cria regra. As descrições de grupo e de regra são só ASCII, porque a API do EC2 recusa acento.

| Regra | Origem ou destino | Porta |
| --- | --- | --- |
| Entrada no `alb` | `0.0.0.0/0` (as únicas de entrada abertas à internet) | 443 e 80 (a 80 só redireciona) |
| Saída do `alb` e entrada no `app` | um do outro | 80 |
| Saída do `app` | `0.0.0.0/0` | 443 |
| Entrada no `db` e saída do `app` | um do outro | 5432 (postgres) ou 3306 (mysql), conforme os motores do design |
| Entrada no `cache` e saída do `app` | um do outro | 6379 (redis) ou 11211 (memcached), conforme os motores do design |

## Blocos em VPC

Todos, menos o CloudWatch, usam `withNetwork`. Os que rodam carga ficam em sub-rede privada e usam o security group do seu papel (`app`, `db`, `cache`); ALB e NAT Gateway ficam nas sub-redes públicas.

- **EC2** (`ec2.ts`): `aws_instance` com `count` = `instanceCount`, sem IP público e sem par de chaves (sem SSH aberto), IMDSv2 obrigatório e volume raiz gp3 criptografado. A AMI (Amazon Linux 2023) vem de um `data "aws_ami"`, emitido uma vez por arquitetura (`t4g.*` usa arm64; o resto, x86_64).
  - **Hospedando um cluster ECS:** com uma aresta `runs-on` vinda de um bloco ECS, o bloco não gera `aws_instance`. Gera um `aws_launch_template` e um `aws_autoscaling_group` de tamanho fixo (`min_size = max_size = desired_capacity = instanceCount`), na mesma sub-rede privada, com o security group `app`, IMDSv2 e volume gp3 criptografado. A imagem é `data.aws_ami.ecs_<arquitetura>` (Amazon Linux 2023 com o agente do ECS) e o `user_data` grava `ECS_CLUSTER` e usa o perfil de instância emitido pelo bloco ECS. Sem aresta `runs-on`, nada muda (o `app-classico` continua com `aws_instance`).
- **RDS** (`rds.ts`): `aws_db_subnet_group` e `aws_db_instance`, sem acesso público, `storage_encrypted`, `deletion_protection`, snapshot final, backup de 7 dias e gp3 com o tamanho do design. Instância única usa a zona do bloco; com Multi-AZ, `availability_zone` não é escrito (o RDS escolhe).
  - **Senha:** `manage_master_user_password = true`, usuário mestre `dbadmin`. O RDS gera a senha e a guarda no Secrets Manager; o arquivo não tem senha nem variável de senha. Esse segredo custa cerca de US$ 0,40 por mês na conta de quem aplica e o painel de custo do produto não o mostra; um comentário no arquivo avisa.
- **ElastiCache** (`elasticache.ts`): `aws_elasticache_subnet_group` mais o recurso do motor, com o grupo de sub-redes privadas do design.
  - **Redis:** `aws_elasticache_replication_group`, com criptografia em repouso e em trânsito, sem token de autenticação (seria segredo no arquivo; o acesso é limitado pelo security group `cache`). Até 6 nós: `num_cache_clusters`, um nó por zona a partir da zona do bloco, e failover automático com 2 nós ou mais. Acima de 6: modo cluster (`num_node_groups`, versão 7.1 e o grupo de parâmetros `default.redis7.cluster.on`), um nó por shard e sem réplica, com comentário pedindo conferência.
  - **Memcached:** `aws_elasticache_cluster`, só com criptografia em trânsito (o motor não tem a em repouso; o arquivo diz isso). Mais de 1 nó usa `az_mode = "cross-az"`. Acima de 40 nós, um comentário avisa do limite da AWS; o bloco não é recusado.
- **ALB** (`alb.ts`): `aws_lb` público nas sub-redes públicas (`drop_invalid_header_fields`, sem logs de acesso, que exigiriam um bucket que o design não tem), `aws_lb_target_group` na porta 80 e dois `aws_lb_listener`.
  - **Certificado:** o design não tem domínio, então o listener 443 usa `var.certificate_arn`, `variable` sem padrão, emitida uma vez por design (pelo primeiro ALB, na ordem do id). É a única variável além de `aws_region`; quem aplica informa o ARN de um certificado do ACM.
  - **Porta 80:** o listener só redireciona para a 443 (`HTTP_301`); nunca encaminha.
  - **Destinos:** cada bloco EC2 ligado ao ALB por aresta `data`, em qualquer sentido e uma vez cada, vira um `aws_lb_target_group_attachment` (`<nome>_<n>`) com o mesmo `count` da instância e `target_id = aws_instance.<nome>[count.index].id`. Um EC2 que hospeda cluster ECS entra por `aws_autoscaling_attachment` no grupo, em vez de `aws_lb_target_group_attachment`.
- **NAT Gateway** (`nat-gateway.ts`): `aws_eip` (`domain = "vpc"`) e `aws_nat_gateway` por bloco, numa sub-rede pública. Os blocos se repartem pelas zonas do design na ordem do id: o de posição `j` fica na sub-rede pública da zona `j` e recebe um `aws_route` (`<nome>_<zona>`) com a rota padrão das tabelas privadas das zonas `i` com `i mod n = j`, sendo `n` o número de NAT Gateways. Com mais blocos que zonas, o que sobra não recebe rota e um comentário no arquivo diz isso. Cobra por hora e por dado processado, mesmo sem tráfego.
- **CloudWatch** (`cloudwatch.ts`): só um `aws_cloudwatch_log_group` (`/aws-cost-playground/<nome>`) com retenção de 30 dias, fora da VPC. Nenhum alarme é gerado: o contrato traz quantidades de métricas e de alarmes, sem dizer o que medir. Sem chave KMS própria, que teria custo fixo. As arestas `logs` de entrada viram um comentário com as origens.
- **Identificadores na AWS:** `ordinalId(input, prefixo)` devolve o prefixo fixo mais a posição do bloco entre os do mesmo tipo, na ordem do id (`db-1`, `cache-2`). Não saem do rótulo, porque o limite de 40 caracteres do ElastiCache cortaria o sufixo que torna o nome único. O snapshot final do RDS é `<id>-final`. Acrescentar ou tirar um bloco do mesmo tipo muda o número dos seguintes: quem já aplicou um export deve ler o plano antes de aplicar um export novo.
- **Versão do motor:** não é fixada; vale o padrão da AWS na hora de aplicar.

## Blocos de nível B e C (#67)

Os nove blocos estão entregues, em três PRs (#346, #339 e #340).

- **Secrets Manager** (`secrets-manager.ts`): um `aws_secretsmanager_secret` com `count` igual ao uso `secrets` do bloco e nome `aws-cost-playground/cofre-<n>/<índice>` (`ordinalId` mais `count.index`). O segredo nasce vazio: não há `aws_secretsmanager_secret_version` nem variável com valor, e quem aplica grava o valor depois, fora do arquivo e do estado. Janela de recuperação de 30 dias e chave gerenciada do serviço (chave KMS própria teria custo fixo). Não gera política: nenhum papel recebe leitura; os pares ligados por aresta de dados aparecem só como comentário. O nome é fixo por ordinal: dois exports aplicados na mesma conta e região colidem, e aplicar de novo logo depois de destruir falha durante a janela de recuperação. Sem `prevent_destroy`: o arquivo é ponto de partida e quem aplica decide.
- **IAM** (`iam.ts`): um `aws_iam_role` sem permissões anexadas. O contrato do bloco não tem atributo, uso nem aresta de dados, então não há o que derivar e nenhuma ação é inventada; não há curinga. A política de confiança sai dos blocos de computação do design, nesta ordem: EC2 (`ec2.amazonaws.com`), ECS (`ecs-tasks.amazonaws.com`) e Lambda (`lambda.amazonaws.com`). Sem nenhum deles, quem assume o papel é o principal de `var.<nome>__trusted_arn`, variável sem padrão: a conta inteira nunca é o principal.
- **CloudFormation** (`cloudformation.ts`): só comentário, nenhum recurso. O Terraform exportado já é a infraestrutura como código do design; uma stack descreveria tudo duas vezes. Conta como exportado (`exported: true`): não gerar recurso é o comportamento pedido, não falta de gerador.
- **Route 53** (`route53.ts`): uma `aws_route53_zone` cujo domínio vem de `var.<nome>__domain`, `variable` sem padrão (o design não tem domínio e nenhum é inventado). Uma zona por bloco, mesmo que `hostedZones` peça mais; um comentário diz que as outras não são geradas. O registro alias A (`<nome>__alb`) sai só para o primeiro ALB ligado por aresta de dados, porque um nome aponta para um destino; os demais ficam num comentário. O registro dos servidores de nomes no domínio fica para quem aplica. O painel de custo estima as `hostedZones` do design; o arquivo cria uma zona só, então o custo real da zona nunca passa do estimado.
- **WAF** (`waf.ts`): uma `aws_wafv2_web_acl` regional, com ação padrão permitir e até três grupos gerenciados da AWS (reputação de IP, entradas ruins conhecidas e conjunto comum), nessa ordem, em modo de bloqueio (`override_action { none {} }`; um comentário diz como trocar por contagem). O número de grupos é no máximo o de `rules` do design, para o custo real não passar do estimado. Cada ALB ligado por aresta de dados recebe uma `aws_wafv2_web_acl_association`; como um ALB aceita uma só web ACL, ele fica com o primeiro bloco de WAF, na ordem do id, que se liga a ele, e um comentário avisa quando algum ALB ligado ficou com outra. Uma web ACL por bloco. O CloudFront não é associado: exigiria escopo CLOUDFRONT em us-east-1, e um comentário diz isso. Sem logging.
- **Cognito** (`cognito.ts`): um `aws_cognito_user_pool` com login por e-mail, `user_pool_tier` vindo do atributo `tier`, senha de no mínimo 12 caracteres com as quatro classes, senha temporária válida por 7 dias, MFA opcional por aplicativo, recuperação por e-mail verificado e `deletion_protection` ativa. A proteção contra ameaças (`advanced_security_mode = "ENFORCED"`) só sai no nível Plus. O `aws_cognito_user_pool_client` não tem segredo, aceita só SRP e refresh token, e liga `prevent_user_existence_errors` e a revogação de token. O cadastro é aberto, o e-mail sai pelo envio padrão do Cognito (com limite diário) e não há SMS, que teria custo à parte.
- **CloudTrail** (`cloudtrail.ts`): uma `aws_cloudtrail` multirregião com validação dos arquivos de log, gravando num bucket próprio feito por `privateBucket` (`bucket_prefix`, bloqueio de acesso público e SSE AES256). A política do bucket, escrita por `policyDocument`, libera `s3:GetBucketAcl` e `s3:PutObject` só a `cloudtrail.amazonaws.com`, com condição `aws:SourceArn` igual ao ARN desta trilha, e nega acesso sem TLS. O único curinga é o nome do objeto, dentro de `AWSLogs/<conta>/`. Cada bloco leva seus `data.aws_caller_identity.<nome>` e `data.aws_partition.<nome>`, para não colidir com outros geradores. Uma trilha por bloco, só eventos de gerenciamento, sem envio ao CloudWatch Logs e sem regra de ciclo de vida; um aviso no arquivo diz que o armazenamento do bucket tem custo que o painel não mostra.

## Convenções para os geradores (#65, #66 e #67)

Regras normativas; o revisor recusa o que fugir delas.

1. O gerador só devolve nós do construtor. Texto do usuário entra apenas por `hcl.string` ou `hcl.comment`. `hcl.ref` nunca recebe texto do usuário, exceto `block.name`. Se faltar algo ao construtor (por exemplo chamada de função), a mudança é no construtor, com teste; nunca texto cru.
2. O recurso principal do bloco leva `block.name` como rótulo. As chaves de `hcl.map` são constantes do gerador: não monte o objeto com chave vinda do design (`__proto__` perde o valor e chave numérica muda de ordem).
3. Nenhum segredo no arquivo: nada de senha, chave ou token em literal nem em `default` de variável. Onde o recurso exige senha (RDS), use `manage_master_user_password = true` ou variável com `sensitive = true` e sem `default`. Segredo do Secrets Manager é criado sem valor.
4. Seguro por padrão:
   - nada de `0.0.0.0/0` em regra de entrada de banco, cache ou administração;
   - bucket privado, com bloqueio de acesso público e criptografia;
   - criptografia em repouso ligada;
   - HTTPS obrigatório;
   - banco sem acesso público;
   - IAM sem `*` em ação e recurso.
5. Versões fixadas iguais às de `infra/`: Terraform `~> 1.16.0` e provider AWS `~> 6.73`. A região vem da variável `aws_region`, com o padrão tirado do design, e o provider leva `default_tags`.
6. Saída determinística: nada de data, valor aleatório ou ordem de inserção de `Map` vinda do usuário.

## Blocos sem VPC: S3 e CloudFront (#65)

Geradores em `model/generators/s3.ts` e `cloudfront.ts`.

### S3

- **Recursos:** `aws_s3_bucket` (com `bucket_prefix` derivado do nome, até 36 caracteres; o provider completa com sufixo único), `aws_s3_bucket_public_access_block`, `aws_s3_bucket_ownership_controls`, `aws_s3_bucket_server_side_encryption_configuration`, `data "aws_iam_policy_document"` e `aws_s3_bucket_policy`. Com `storageClass = STANDARD_IA`, também `aws_s3_bucket_lifecycle_configuration` com transição para Standard-IA aos 30 dias.
- **Do design:** só o atributo `storageClass`. O uso mensal não vira recurso.
- **Padrões seguros:** os quatro bloqueios de acesso público ligados, ACLs desligadas (`BucketOwnerEnforced`), criptografia AES256 e política que nega `s3:*` no bucket e nos objetos quando a chamada não usa TLS.
- **Aresta `data` CloudFront → S3:** a política do bucket ganha uma declaração que libera `s3:GetObject` nos objetos só para `cloudfront.amazonaws.com`, condicionada a `AWS:SourceArn` igual ao ARN da distribuição. Uma declaração por distribuição ligada.
- **Sem aresta:** o bucket fica só com a negação sem TLS.

### CloudFront

- **Recursos:** `aws_cloudfront_distribution`, `data "aws_cloudfront_cache_policy"` (`Managed-CachingOptimized`) e, com bucket ligado, `aws_cloudfront_origin_access_control` (`s3`, `always`, `sigv4`).
- **Do design:** nada. O bloco não tem atributos.
- **Padrões seguros:** `redirect-to-https`, métodos `GET` e `HEAD`, certificado padrão do CloudFront, sem restrição geográfica.
- **Aresta `data` CloudFront → S3:** cada bucket ligado vira uma origem privada na distribuição, lida pelo Origin Access Control. O comportamento padrão aponta para a primeira origem e a distribuição ganha `default_root_object = "index.html"`. Cada origem seguinte ganha um `ordered_cache_behavior` com `path_pattern = "/<nome do bucket>/*"` (o nome de recurso do bucket, na ordem das arestas); o objeto precisa ter essa chave no bucket. O Origin Access Control se chama `<nome>-<hash>`, com hash FNV-1a de 8 hex dos ids e nomes dos blocos do design: estável, sem valor aleatório, e diferente entre designs, para dois exports na mesma conta não colidirem.
- **Sem aresta:** a origem é o domínio informado em `var.<nome>__origin_domain` (variável sem padrão), só HTTPS e TLS 1.2.

### Limites assumidos

- Versionamento não é ligado: o design não o descreve e ele muda o custo.
- Com o certificado padrão do CloudFront a AWS fixa o TLS mínimo do visitante. Exigir `TLSv1.2_2021` pede certificado próprio.
- Origem que não é S3 (Lambda, ALB) não é gerada.
- Uso mensal não vira recurso.

## Como conferir

- **Testes do vitest** (`hcl.test.ts`, `names.test.ts`): rodam no `npm test` e no CI. Incluem a bateria de cargas de injeção (`test/injectionPayloads.ts`) em valor, chave, comentário e nome.
- **Conferência local, opcional**, em `web/`:

  ```bash
  EXPORT_TERRAFORM_CHECK=1 npx vitest run src/features/export/test/terraform.local.test.ts
  ```

  Roda o formatador e a validação do Terraform num diretório temporário, com só `locals` e `output` (sem provider nem credencial), e compara o valor que o Terraform lê de volta com o original.
- **Com o provider da AWS, opcional:** `EXPORT_TERRAFORM_AWS=1` junto de `EXPORT_TERRAFORM_CHECK=1` também exporta os 3 cenários de `contracts/scenarios/`, um design só com os blocos sem VPC, o design `levelBcDesign` (em `test/`, não em `contracts/`: segredos, IAM, CloudFormation e Route 53) e dois cenários com cargas de injeção nos rótulos, e roda `fmt -check`, `init -backend=false` e `validate` em cada um. Baixa o provider; não precisa de credencial.

  ```bash
  EXPORT_TERRAFORM_CHECK=1 EXPORT_TERRAFORM_AWS=1 npx vitest run src/features/export/test/terraform.local.test.ts
  ```

- **No CI:** o job `export-validate` (`.github/workflows/export-validate.yml`, #68) roda o comando acima, com `EXPORT_TERRAFORM_AWS=1`, nos 3 cenários de `contracts/scenarios/`. Reprova se algum cenário não for exportado, não passar no `validate` ou se algum bloco virar só comentário ("Blocos exportados: N de N"). Para reproduzir localmente, use o mesmo comando. Se várias sessões compartilham o `plugin_cache_dir` do `~/.terraformrc`, o `init` pode falhar com checksum do pacote em cache ou o plugin não iniciar; defina um `TF_PLUGIN_CACHE_DIR` próprio.
- **Cenário novo:** um arquivo novo em `contracts/scenarios/` precisa entrar em `SCENARIOS` do teste, com a chave em camelCase do nome do arquivo. Sem isso, o job reprova.
- **Sem lock file:** o export não leva `.terraform.lock.hcl`, então o `init` resolve a versão mais nova do provider dentro de `~> 6.73`. Uma versão nova pode reprovar o job sem mudança no repositório. É sinal real: quem baixa o export veria o mesmo.

## Blocos sem VPC: Lambda, SQS e DynamoDB (#65)

Geradores em `model/generators/lambda.ts`, `sqs.ts` e `dynamodb.ts`.

### Lambda

- **Recursos:** `aws_lambda_function`, `aws_iam_role` (rótulo do papel de assunção em `<nome>__assume`), `aws_iam_role_policy`, `aws_cloudwatch_log_group`, a variável `<nome>__package` e um `aws_lambda_event_source_mapping` (`<nome>__sqs_N`) por fila que aponta para a função.
- **Do design:** `architecture`, `memoryMb` e o tempo limite: `timeout` = 3 × `avgDurationMs`, arredondado para cima em segundos, entre 3 s e 900 s.
- **Padrões seguros:** papel de menor privilégio (só `logs:CreateLogStream` e `logs:PutLogEvents` no grupo de logs, mais o que as arestas pedem), grupo de logs com retenção de 30 dias e nenhuma variável de ambiente.

### SQS

- **Recursos:** `aws_sqs_queue`, `data "aws_iam_policy_document"` e `aws_sqs_queue_policy`.
- **Do design:** `queueType`. Fila `fifo` leva `fifo_queue = true` e o nome termina em `.fifo`.
- **Padrões seguros:** `sqs_managed_sse_enabled = true` e política que nega `sqs:*` quando a chamada não usa TLS.
- **Visibilidade:** 6 × o tempo limite da função que consome a fila (a maior, se forem várias), com teto de 43.200 s. Sem função consumidora, o atributo não é escrito.

### DynamoDB

- **Recursos:** `aws_dynamodb_table`.
- **Do design:** `capacityMode`. `provisioned` vira `PROVISIONED` com `read_capacity` e `write_capacity` tirados de `provisionedReadUnits` e `provisionedWriteUnits` do uso, com mínimo 1; o outro modo vira `PAY_PER_REQUEST`.
- **Padrões seguros:** recuperação pontual e `deletion_protection_enabled = true`. Sem bloco `server_side_encryption`: a tabela é criptografada em repouso pela chave própria da AWS (padrão do serviço, sem custo). `enabled = true` usaria a chave gerenciada do KMS, que cobra requisições que o painel de custo não mostra; um comentário no arquivo gerado registra isso.

### O que cada aresta cria

Só a aresta `data` dá permissão, nas ações abaixo e no ARN do par (no S3, sobre os objetos: `<arn>/*`). A tabela é o `GRANTS` de `lambda.ts`.

| Aresta                  | Cria                                                                                               |
| ----------------------- | -------------------------------------------------------------------------------------------------- |
| fila SQS → função       | `aws_lambda_event_source_mapping` e leitura da fila: `sqs:ReceiveMessage`, `sqs:DeleteMessage`, `sqs:GetQueueAttributes` |
| função → fila SQS       | `sqs:SendMessage`                                                                                  |
| função → tabela DynamoDB | `dynamodb:GetItem`, `Query`, `PutItem`, `UpdateItem` e `DeleteItem`                               |
| função → bucket S3      | `s3:GetObject` e `s3:PutObject` nos objetos                                                        |
| bucket S3 → função      | só `s3:GetObject` nos objetos                                                                      |
| aresta de logs, tabela → função | nada                                                                                       |

### Pontos de partida

- O código não existe no design: o pacote .zip vem de `var.<nome>__package`, sem valor padrão. Runtime `nodejs22.x` e handler `index.handler` são fixos e precisam de ajuste.
- O esquema de chaves da tabela é de exemplo: `pk` e `sk`, ambas string.
- Gatilho de bucket para função (notificação de evento do S3) não é gerado.
- **CodePipeline** (`codepipeline.ts`): um `aws_codepipeline` do `pipelineType` do design. A origem é `CodeStarSourceConnection` com `var.<nome>__connection_arn` e `var.<nome>__repository_id`, variáveis sem padrão, no ramo `main`. O segundo estágio é uma aprovação manual no lugar de build e deploy, que o design não descreve (o provider exige dois estágios). O bucket de artefatos sai de `privateBucket`, com política que nega acesso sem TLS. O papel confia em `codepipeline.amazonaws.com` e só pode usar a conexão, `s3:GetBucketVersioning` no bucket e `s3:GetObject`, `s3:GetObjectVersion` e `s3:PutObject` nos objetos dele: o único curinga é o nome do objeto. Um pipeline por bloco; um aviso no arquivo diz que o armazenamento do bucket tem custo que o painel não mostra.
- **ECS** (`ecs.ts`): um `aws_ecs_cluster` com Container Insights desligado. Para cada EC2 ligado por `runs-on`, um `aws_ecs_capacity_provider` (`<nome>__ec2_<n>`) sobre `aws_autoscaling_group.<ec2>`, com escalonamento gerenciado e proteção de término desligados, para o número de instâncias ser o do design e o do painel de custo; depois, o `aws_ecs_cluster_capacity_providers`. O papel e o perfil de instância `<nome>__host` confiam em `ec2.amazonaws.com` e levam só a política gerenciada `AmazonEC2ContainerServiceforEC2Role`. Um EC2 ligado a dois clusters fica com o primeiro na ordem das arestas; cluster sem aresta fica sem capacidade, com comentário. Tarefas e serviços não são gerados. O atributo `az` do ECS não é usado: a zona é a do EC2. Sem NAT Gateway no design, as instâncias não alcançam o serviço do ECS.
