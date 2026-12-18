import type { LegalDocument } from './document';

const CONTROLLER = 'Henrique Luza dos Santos';
const CONTACT = 'henriqueluza@gmail.com';

/**
 * Termos de uso (Issue #518). Cada afirmação confere com o código: limites em
 * `api/app/config.py`, `api/app/designs/service.py`, `api/app/design_document.py` e
 * `shared/lib/api/quotaLimits.ts`; cadastro fechado em `infra/envs/*` (`self_signup_enabled`).
 */
export const termsOfUse: LegalDocument = {
  title: 'Termos de uso',
  effective: '2026-12-18',
  lead: 'As regras para usar o Cost Playground for AWS, o que ele promete e o que não promete.',
  sections: [
    {
      id: 'servico',
      heading: 'O que é o serviço',
      blocks: [
        {
          kind: 'p',
          text: `O Cost Playground for AWS permite montar uma arquitetura na AWS num canvas, descrever a carga em linguagem natural e ver uma estimativa de custo mensal. O responsável pelo serviço é ${CONTROLLER} (${CONTACT}). Estes termos valem a partir de 18/12/2026. Ao usar o serviço, você concorda com eles.`,
        },
        {
          kind: 'p',
          text: 'O serviço é gratuito. Não há cobrança, plano pago nem reembolso a pedir.',
        },
      ],
    },
    {
      id: 'estimativa',
      heading: 'Os valores são estimativas',
      blocks: [
        {
          kind: 'p',
          text: 'Os valores mostrados são uma estimativa, não uma cotação oficial. Eles vêm de um catálogo de preços da AWS, com a data indicada na tela, e de números de uso que podem ser estimados por inteligência artificial, preenchidos por padrão ou alterados por você.',
        },
        {
          kind: 'ul',
          items: [
            'O cálculo considera preço sob demanda. Não inclui Savings Plans, instâncias reservadas, Spot nem descontos de contrato.',
            'O preço real depende do seu uso, da sua conta e da data. A fatura da AWS é a única fonte oficial de cobrança.',
            'Para uma cotação oficial, use a AWS Pricing Calculator.',
            'A estimativa não substitui o seu planejamento financeiro, e você decide por sua conta o que fazer com ela.',
          ],
        },
      ],
    },
    {
      id: 'afiliacao',
      heading: 'Sem relação com a AWS e a Anthropic',
      blocks: [
        {
          kind: 'p',
          text: 'O Cost Playground for AWS é um projeto independente: não é afiliado, patrocinado nem endossado pela Amazon Web Services nem pela Anthropic. Os nomes e as marcas das empresas e dos serviços pertencem aos seus titulares e são usados só para identificar o que é estimado.',
        },
      ],
    },
    {
      id: 'conta',
      heading: 'Conta',
      blocks: [
        {
          kind: 'p',
          text: 'Usar o editor, o cálculo e a comparação de designs não exige conta. Salvar designs exige entrar com uma conta, e pedir a estimativa de carga também exige. O cadastro está fechado: por ora as contas são criadas pelo responsável, e novos cadastros podem abrir mais tarde.',
        },
        {
          kind: 'p',
          text: 'Você é responsável por manter a sua senha em segredo e por tudo o que acontece na sua conta. Você pode excluir a conta a qualquer momento na página Conta. A exclusão apaga os seus designs salvos, o contador das suas estimativas e o seu login. As cópias de segurança do banco ainda podem guardar esses dados por cerca de 35 dias (veja a política de privacidade).',
        },
      ],
    },
    {
      id: 'descricao-de-carga',
      heading: 'Descrição de carga e inteligência artificial',
      blocks: [
        {
          kind: 'p',
          text: 'A estimativa de carga por inteligência artificial usa a Claude API, da Anthropic. Quando você a pede, a descrição de carga, os tipos de bloco com as opções escolhidas e as conexões do diagrama são enviados à Anthropic, como explica a política de privacidade. Não escreva dado pessoal ou sensível na descrição de carga. Sem pedir a estimativa, os números de uso vêm dos valores padrão ou do que você alterar à mão.',
        },
        {
          kind: 'p',
          text: 'A estimativa pode errar. Cada valor mostra a origem (estimado pela IA, padrão ou alterado à mão), e o que você alterar à mão prevalece sobre a IA. Revise os números antes de confiar neles.',
        },
      ],
    },
    {
      id: 'uso-aceitavel',
      heading: 'Uso aceitável e limites',
      blocks: [
        {
          kind: 'p',
          text: 'Use o serviço de boa-fé. Não tente burlar os limites, sobrecarregar a API, acessar designs de outras pessoas, nem enviar conteúdo ilegal ou que prejudique terceiros. Podemos limitar ou suspender contas que façam isso.',
        },
        {
          kind: 'ul',
          items: [
            'Estimativas de carga por IA: 5 por dia por conta e 30 por dia no total, somando todas as contas.',
            'Designs salvos: até 10 por conta.',
            'Cada design: até 100 blocos.',
            'Descrição de carga: até 2.000 caracteres.',
          ],
        },
        {
          kind: 'p',
          text: 'O dia das estimativas conta em UTC: o contador volta à meia-noite UTC (21h em Brasília). Quando o limite acaba, a tela informa e o diagrama não é alterado. Os limites podem mudar.',
        },
      ],
    },
    {
      id: 'seus-designs',
      heading: 'Seus designs',
      blocks: [
        {
          kind: 'p',
          text: 'Os designs são seus. Você nos autoriza apenas a guardá-los e a processá-los para prestar o serviço, como descrito na política de privacidade. Você é responsável por manter uma cópia: baixe o arquivo JSON dos designs importantes.',
        },
      ],
    },
    {
      id: 'terraform',
      heading: 'Código Terraform exportado',
      blocks: [
        {
          kind: 'p',
          text: 'O Terraform gerado é um ponto de partida. Leia e teste o código antes de aplicá-lo: você responde pelos recursos que criar na sua conta AWS e pelos custos deles.',
        },
      ],
    },
    {
      id: 'garantia',
      heading: 'Sem garantia e limite de responsabilidade',
      blocks: [
        {
          kind: 'p',
          text: 'O serviço é oferecido como está, sem garantia de disponibilidade, de ausência de erros nem de que as estimativas se confirmem. Podemos alterar, suspender ou encerrar o serviço.',
        },
        {
          kind: 'p',
          text: 'Na medida permitida pela lei, não respondemos por perdas ou custos decorrentes do uso das estimativas, do código exportado ou da indisponibilidade do serviço. Isso não afasta direitos que a lei garante e que não podem ser limitados.',
        },
      ],
    },
    {
      id: 'alteracoes',
      heading: 'Mudanças nestes termos',
      blocks: [
        {
          kind: 'p',
          text: 'Se os termos mudarem, a nova versão aparece aqui com a data de vigência atualizada. Continuar usando o serviço depois disso significa que você aceita a nova versão.',
        },
      ],
    },
    {
      id: 'lei-e-foro',
      heading: 'Lei aplicável, foro e contato',
      blocks: [
        {
          kind: 'p',
          text: 'Valem as leis do Brasil. Fica eleito o foro de Brasília, Distrito Federal, para resolver conflitos sobre estes termos. Se você usa o serviço como consumidor, o Código de Defesa do Consumidor garante que você também pode propor a ação no foro do seu próprio domicílio.',
        },
        {
          kind: 'p',
          text: `Dúvidas e pedidos: ${CONTACT}.`,
        },
      ],
    },
  ],
};
