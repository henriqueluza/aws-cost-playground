import type { BlockType } from '../../pricing';

/** Texto de ajuda de um serviço: só texto puro, fixo no código (nada vem da LLM nem da rede). */
export type ServiceInfo = {
  /** O que o serviço faz na AWS. */
  readonly what: string;
  /** Como usar no playground: o que configurar no bloco e a que conectar. */
  readonly howToUse: string;
};

/** Tamanho máximo de cada texto, em caracteres: cabe no painel de informação sem rolar. */
export const SERVICE_INFO_LIMITS = { what: 240, howToUse: 320 } as const;

/**
 * Ajuda em pt-BR de cada serviço. O contrato guarda só o nome em inglês; o texto de interface é
 * da UI. `howToUse` usa os nomes dos campos do inspetor e só cita conexões que
 * `contracts/edges.json` aceita (`serviceInfo.test.ts` confere). Nenhum texto fala de preço.
 */
export const SERVICE_INFO: Readonly<Record<BlockType, ServiceInfo>> = {
  'aws.lambda': {
    what: 'Executa código sem servidor para administrar: a função roda quando chega um evento ou uma requisição e escala sozinha.',
    howToUse:
      'Escolha a arquitetura e a memória e informe as requisições por mês e a duração média. Conecte a função aos serviços que ela usa, como DynamoDB, S3 ou SQS, e ao CloudWatch para os logs.',
  },
  'aws.ec2': {
    what: 'Servidor virtual na nuvem: o tipo de instância define o tamanho da máquina, e você liga quantas precisar.',
    howToUse:
      'Escolha o tipo de instância e, se quiser, a zona de disponibilidade. Informe o número de instâncias, as horas por mês e o volume raiz. Conecte ao ALB, a bancos como o RDS e à Internet quando a máquina responde direto aos usuários.',
  },
  'aws.ecs': {
    what: 'Orquestra contêineres: implanta, gerencia e escala aplicações em contêineres sobre a infraestrutura de um cluster.',
    howToUse:
      'O playground modela o ECS sobre EC2, com as instâncias em sub-rede privada. Escolha a zona de disponibilidade, se quiser, e conecte o cluster às instâncias EC2 que o executam: a conexão vira "Executa em". Inclua um NAT Gateway no design para elas alcançarem o serviço do ECS.',
  },
  'aws.s3': {
    what: 'Armazena arquivos como objetos em buckets, em qualquer volume. Serve para sites estáticos, backups, imagens e dados de aplicação.',
    howToUse:
      'Escolha a classe de armazenamento e informe o armazenamento, as requisições PUT por mês (gravações) e as requisições GET por mês (leituras). Conecte ao CloudFront para distribuir o conteúdo, ou a blocos como Lambda e EC2 que leem e gravam arquivos.',
  },
  'aws.dynamodb': {
    what: 'Banco de dados NoSQL de chave-valor e de documentos, gerenciado pela AWS e sem servidor para administrar, com resposta rápida em qualquer escala.',
    howToUse:
      'Escolha o modo de capacidade. Em sob demanda, informe as leituras por mês e as escritas por mês; em provisionada, a leitura provisionada e a escrita provisionada. Informe também o armazenamento. Conecte a tabela aos blocos que a acessam, como Lambda ou EC2.',
  },
  'aws.rds': {
    what: 'Banco de dados relacional gerenciado: a AWS cuida dos backups, das atualizações de software e da recuperação de falhas em mecanismos como PostgreSQL e MySQL.',
    howToUse:
      'Escolha o mecanismo, a classe da instância, a implantação em uma ou várias zonas e, se quiser, a zona de disponibilidade. Informe o armazenamento e o armazenamento de backup. Conecte o banco aos blocos que o consultam, como EC2 ou Lambda.',
  },
  'aws.elasticache': {
    what: 'Cache em memória gerenciado, com Redis ou Memcached. Guarda dados muito consultados para a aplicação responder mais rápido, sem repetir consultas demoradas ao banco de dados.',
    howToUse:
      'Escolha o mecanismo, o tipo de nó e, se quiser, a zona de disponibilidade. Informe o número de nós, contando as réplicas. Conecte o cache aos blocos que o usam, como EC2 ou Lambda.',
  },
  'aws.sqs': {
    what: 'Fila de mensagens gerenciada: um componente envia a mensagem, a fila a guarda e outro componente a processa depois. Serve para desacoplar as partes de um sistema.',
    howToUse:
      'Escolha o tipo de fila, padrão ou FIFO, e informe as requisições por mês. Conecte à fila quem envia as mensagens, como Lambda ou EC2, e conecte a fila a quem as consome.',
  },
  'aws.cloudfront': {
    what: 'Rede de distribuição de conteúdo (CDN): entrega o site ou a API a partir de pontos de presença próximos dos usuários, o que reduz a latência.',
    howToUse:
      'Informe as requisições por mês. Conecte o CloudFront à origem do conteúdo, como S3 ou ALB, e à Internet para representar a entrega aos usuários; o volume de dados por mês é informado na conexão.',
  },
  'aws.alb': {
    what: 'Balanceador de carga de aplicação: recebe requisições HTTP e HTTPS e as distribui entre vários destinos, como instâncias EC2 e contêineres.',
    howToUse:
      'Informe as novas conexões por segundo, as conexões ativas por minuto, os dados processados por mês e as avaliações de regra por segundo. Conecte o ALB aos destinos do tráfego, como EC2, e à Internet ou ao CloudFront, por onde os usuários chegam.',
  },
  'aws.nat-gateway': {
    what: 'Permite que recursos em sub-redes privadas iniciem conexões com a internet, sem que a internet consiga iniciar conexões com eles.',
    howToUse:
      'Informe os dados processados por mês. Conecte ao NAT Gateway os blocos que usam a saída por ele, como EC2 e ECS. No playground, um cluster ECS sobre EC2 precisa de um NAT Gateway no design.',
  },
  'aws.route53': {
    what: 'Serviço de DNS: traduz nomes de domínio, como exemplo.com, nos endereços dos recursos que atendem o site ou a API.',
    howToUse:
      'Informe as zonas hospedadas e as consultas por mês. Conecte o Route 53 ao ponto de entrada do sistema, como CloudFront ou ALB.',
  },
  'aws.waf': {
    what: 'Firewall de aplicação web: inspeciona as requisições HTTP e HTTPS e libera ou bloqueia cada uma conforme as regras que você define.',
    howToUse:
      'Informe o número de ACLs web, o total de regras e as requisições por mês que ele inspeciona. Conecte o WAF ao recurso que ele protege, como CloudFront ou ALB.',
  },
  'aws.cognito': {
    what: 'Cadastro e login de usuários para aplicações web e móveis, com diretório próprio de usuários e emissão de tokens de acesso.',
    howToUse:
      'Escolha o nível (Lite, Essentials ou Plus) e informe os usuários ativos por mês. Conecte o Cognito ao bloco que depende do login, como ALB ou Lambda.',
  },
  'aws.secrets-manager': {
    what: 'Cofre para credenciais de banco de dados, chaves de API e outros segredos: guarda os valores cifrados, controla quem pode ler cada um e permite trocá-los em intervalos programados.',
    howToUse:
      'Informe o número de segredos e as chamadas de API por mês. Conecte ao Secrets Manager os blocos que leem segredos, como Lambda ou EC2.',
  },
  'aws.iam': {
    what: 'Controla quem pode acessar o quê na conta da AWS, por meio de usuários, grupos, perfis e políticas de permissão.',
    howToUse:
      'Não há campos para preencher: o bloco registra no design que o sistema depende de permissões. A única conexão aceita é a de logs para o CloudWatch.',
  },
  'aws.cloudwatch': {
    what: 'Monitoramento da AWS: reúne métricas e logs dos recursos e dispara alarmes quando uma métrica passa do limite definido.',
    howToUse:
      'Informe os logs ingeridos por mês, os logs armazenados, as métricas personalizadas e os alarmes. Conecte ao CloudWatch os blocos que enviam logs, como Lambda ou EC2: a conexão vira "Logs" e o volume de dados por mês é informado nela.',
  },
  'aws.cloudtrail': {
    what: 'Registra como eventos as ações feitas na conta da AWS: quem fez, o que fez, em qual recurso e quando. Serve para auditoria e para analisar a atividade da conta.',
    howToUse:
      'Informe as trilhas, os eventos de gerenciamento por mês e os eventos de dados por mês. A única conexão aceita é a de logs para o CloudWatch, que representa o envio dos eventos para lá.',
  },
  'aws.cloudformation': {
    what: 'Infraestrutura como código: você descreve os recursos em um modelo e a AWS os cria, altera e remove juntos, como uma pilha.',
    howToUse:
      'Não há campos para preencher: o bloco registra no design que a infraestrutura é criada a partir de um modelo. A única conexão aceita é a de logs para o CloudWatch.',
  },
  'aws.codepipeline': {
    what: 'Automatiza a entrega de software: a cada mudança no código, executa as etapas que você definiu, como compilar, testar e implantar.',
    howToUse:
      'Escolha o tipo de pipeline. No V1, informe os pipelines ativos; no V2, os minutos de execução por mês. A única conexão aceita é a de logs para o CloudWatch.',
  },
};
