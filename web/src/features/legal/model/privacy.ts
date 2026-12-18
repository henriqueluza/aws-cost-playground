import type { LegalDocument } from './document';

/**
 * Texto final (Issue #517), com a IA ligada na #553. Cada afirmação foi conferida no código; a lista
 * está em `docs/handoff/517.md` e `docs/handoff/553.md`.
 */
export const privacyPolicy: LegalDocument = {
  title: 'Política de privacidade',
  effective: '2026-12-18',
  lead: 'Quais dados o Cost Playground for AWS trata, para quê, onde ficam, por quanto tempo e como você pode apagá-los.',
  sections: [
    {
      id: 'controlador',
      heading: 'Quem é o responsável',
      blocks: [
        {
          kind: 'p',
          text: 'O controlador dos dados é Henrique Luza dos Santos. Contato para qualquer assunto de privacidade: henriqueluza@gmail.com.',
        },
        {
          kind: 'p',
          text: 'Não há encarregado (DPO) indicado: o controlador é agente de tratamento de pequeno porte (Resolução CD/ANPD nº 2/2022), e o canal do encarregado é o e-mail acima.',
        },
        {
          kind: 'p',
          text: 'O Cost Playground for AWS é um serviço independente e não é afiliado à Amazon Web Services.',
        },
      ],
    },
    {
      id: 'dados',
      heading: 'Quais dados tratamos',
      blocks: [
        {
          kind: 'p',
          text: 'O único dado pessoal que o serviço pede é o seu e-mail. Sem login, nada do que você monta sai do seu navegador.',
        },
        {
          kind: 'dl',
          items: [
            {
              term: 'E-mail e senha',
              text: 'Guardados pelo Amazon Cognito, que faz o cadastro, a verificação do e-mail, o login e a recuperação de senha. O e-mail é o seu identificador de acesso. A aplicação não guarda a sua senha.',
            },
            {
              term: 'Designs salvos',
              text: 'Os desenhos que você salva estando logado: blocos, conexões, região, descrição de carga e valores de uso. Ficam ligados ao identificador interno da sua conta (o sub), e cada pessoa acessa só os seus.',
            },
            {
              term: 'Descrição de carga',
              text: 'O texto em que você descreve o uso esperado. Ele é salvo junto com o design. Não inclua dado pessoal ou sensível neste campo. Quando você pede a estimativa automática, este texto vai para a Anthropic, como explica a seção sobre compartilhamento.',
            },
            {
              term: 'Contadores de uso',
              text: 'Quantas estimativas automáticas foram pedidas no dia, para aplicar o limite diário. Ficam ligados ao identificador interno da conta e só existem quando você pede a estimativa automática.',
            },
            {
              term: 'Registros técnicos',
              text: 'Registros de funcionamento e de erro da API e um registro de acesso por requisição. Eles trazem a rota, o status e o tempo de resposta, e o identificador interno da conta (o sub), mas não o e-mail, a senha, os cabeçalhos nem o conteúdo dos pedidos.',
            },
          ],
        },
      ],
    },
    {
      id: 'finalidades',
      heading: 'Para que usamos e em que base legal',
      blocks: [
        {
          kind: 'p',
          text: 'Cada uso se apoia numa base legal da Lei Geral de Proteção de Dados (Lei 13.709/2018, art. 7º).',
        },
        {
          kind: 'ul',
          items: [
            'Criar e manter a sua conta, e salvar e abrir os seus designs: execução do contrato de uso do serviço (art. 7º, V).',
            'Gerar a estimativa automática de uso quando você a pede: execução do contrato de uso do serviço (art. 7º, V).',
            'Aplicar o limite diário de estimativas e manter registros técnicos: legítimo interesse em manter o serviço seguro e em evitar abuso e custo descontrolado (art. 7º, IX), com o mínimo de dados.',
          ],
        },
        {
          kind: 'p',
          text: 'Não usamos os dados para publicidade, perfilamento nem venda.',
        },
      ],
    },
    {
      id: 'terceiros',
      heading: 'Com quem os dados são compartilhados',
      blocks: [
        {
          kind: 'p',
          text: 'Usamos dois operadores, que tratam os dados só para prestar o serviço:',
        },
        {
          kind: 'dl',
          items: [
            {
              term: 'Amazon Web Services (AWS)',
              text: 'Hospeda o site e a API e guarda os dados: Amazon Cognito (e-mail e senha), DynamoDB (designs e contadores), CloudFront e S3 (o site), Lambda e API Gateway (a API) e CloudWatch (registros técnicos). O CloudFront não grava log de acesso.',
            },
            {
              term: 'Anthropic (Claude API)',
              text: 'Gera a estimativa automática de uso, só quando você a pede. Recebe a descrição de carga, os tipos de bloco com as opções escolhidas e as conexões do diagrama. O serviço não envia o seu e-mail nem o identificador da sua conta; por isso, não escreva dado pessoal na descrição de carga. Pela política da Anthropic, os dados enviados pela API não são usados para treinar modelos por padrão.',
            },
          ],
        },
        {
          kind: 'p',
          text: 'Não vendemos nem cedemos os seus dados a mais ninguém.',
        },
      ],
    },
    {
      id: 'transferencia',
      heading: 'Onde os dados ficam e transferência internacional',
      blocks: [
        {
          kind: 'p',
          text: 'A infraestrutura fica na região us-east-2 da AWS (Ohio, Estados Unidos), fora do Brasil. Por isso há transferência internacional de dados, feita para prestar o serviço que você usa (LGPD, art. 33). A estimativa automática é processada pela Anthropic, empresa dos Estados Unidos, com a mesma finalidade.',
        },
      ],
    },
    {
      id: 'cookies',
      heading: 'Cookies e armazenamento no navegador',
      blocks: [
        {
          kind: 'p',
          text: 'Não usamos cookies de marketing, de análise de uso (analytics) nem de rastreamento de terceiros, e por isso não há banner de consentimento. As fontes do site são servidas por nós, sem pedir arquivos a terceiros.',
        },
        {
          kind: 'ul',
          items: [
            'Armazenamento local do navegador: guarda só a sua escolha de tema (claro ou escuro).',
            'Armazenamento da aba: guarda, só na aba aberta, o rascunho do design antes de você sair para o login e a tentativa de login em andamento. Some quando a aba fecha.',
            'Sessão: depois do login, a sessão fica só na memória da página. Ela não vai para o armazenamento do navegador nem para cookie do nosso site, e termina ao recarregar ou fechar a aba.',
          ],
        },
        {
          kind: 'p',
          text: 'O login é feito na página gerenciada do Amazon Cognito, em outro endereço, que pode usar cookies próprios, necessários para manter essa etapa.',
        },
      ],
    },
    {
      id: 'retencao',
      heading: 'Por quanto tempo guardamos',
      blocks: [
        {
          kind: 'ul',
          items: [
            'E-mail e senha: até você excluir a conta.',
            'Designs salvos: até você apagá-los ou excluir a conta.',
            'Contadores de uso: cerca de 35 dias, e depois são removidos automaticamente.',
            'Registros técnicos e de acesso: 7 dias.',
            'Marcador de conta excluída: ao excluir a conta, guardamos por cerca de 25 horas só o identificador interno dela, para que um acesso ainda em curso não recrie os dados.',
            'Cópias de segurança: em produção, o banco de dados mantém recuperação a um ponto no tempo, no período padrão de 35 dias. Um dado apagado pode persistir nessas cópias por até 35 dias.',
          ],
        },
      ],
    },
    {
      id: 'direitos',
      heading: 'Seus direitos e como exercê-los',
      blocks: [
        {
          kind: 'p',
          text: 'Pela LGPD (art. 18) você pode pedir confirmação de que tratamos seus dados, acesso, correção, anonimização, bloqueio ou eliminação do que for desnecessário, portabilidade, informação sobre com quem compartilhamos, e a revogação de consentimento quando ele for a base do tratamento. Você também pode se opor a tratamento feito com base no legítimo interesse (art. 18, § 2º).',
        },
        {
          kind: 'ul',
          items: [
            'Excluir a sua conta: use a opção Excluir conta na página Conta. Ela apaga os seus designs, os contadores e o seu usuário no Cognito.',
            'Levar os seus designs: cada design pode ser baixado como arquivo JSON.',
            'Qualquer outro pedido: escreva para henriqueluza@gmail.com. Respondemos em até 15 dias.',
          ],
        },
        {
          kind: 'p',
          text: 'Você também pode reclamar à Autoridade Nacional de Proteção de Dados (ANPD).',
        },
      ],
    },
    {
      id: 'seguranca',
      heading: 'Como protegemos os dados',
      blocks: [
        {
          kind: 'ul',
          items: [
            'A conexão com o site e com a API usa HTTPS.',
            'A API identifica você só pelo seu login, e cada pessoa acessa apenas os próprios designs.',
            'Os registros técnicos não levam e-mail, cabeçalhos nem o conteúdo dos pedidos.',
          ],
        },
      ],
    },
    {
      id: 'alteracoes',
      heading: 'Mudanças nesta política',
      blocks: [
        {
          kind: 'p',
          text: 'Se a política mudar, a nova versão aparece aqui com a data de vigência atualizada.',
        },
      ],
    },
  ],
};
