/* Texto das páginas institucionais. Edite aqui e rode: node scripts/gerar-site.js
   Os dados (CNPJ, e-mail, prazos) vêm do site.config.json. */
module.exports = function (cfg) {
  const contato = [cfg.email && `E-mail: <a href="mailto:${cfg.email}">${cfg.email}</a>`, cfg.whatsapp && `WhatsApp: <a href="https://wa.me/${("55"+String(cfg.whatsapp).replace(/\D/g, "").replace(/^55(?=\d{10,11}$)/,""))}">${cfg.whatsapp}</a>`, `Chat: <a href="/atendimento">avalanchegaming.com.br/atendimento</a>`].filter(Boolean).join(" · ");
  const who = `${cfg.name}, CNPJ ${cfg.cnpj}`;
  return {
    "termos": {
      title: "Termos de uso | Avalanche Gaming", h1: "Termos de uso", sub: "Regras para usar o site e comprar na loja",
      description: "Termos de uso e condições de compra da Avalanche Gaming.",
      html: `
<p>Ao usar o site da ${who} (“Avalanche Gaming”, “nós”), você concorda com estes termos. Se não concordar, não use o site.</p>
<h2>1. Conta</h2>
<p>Para comprar é preciso criar uma conta com e-mail e senha. Você é responsável por manter a senha em segredo e pelas informações que cadastra, que devem ser verdadeiras. Menores de 18 anos devem ter autorização de um responsável.</p>
<h2>2. Produtos, preços e estoque</h2>
<p>Os preços são em reais (R$) e valem no momento do pedido. As unidades são limitadas: o pedido reserva o produto, e a reserva pode ser cancelada se o pagamento não for concluído em até 24 horas. Podemos corrigir erros de preço ou de descrição evidentes, avisando você antes de concluir o pedido.</p>
<h2>3. Pagamento</h2>
<p>O pagamento pode ser feito por <b>Pix</b>, direto para a conta da loja, ou por <b>cartão de crédito</b>, quando disponível, em página segura do Mercado Pago. No Pix, o pedido só é confirmado depois que conferirmos o recebimento; confira sempre o nome do recebedor no aplicativo do banco antes de pagar. No cartão, a confirmação é automática depois da aprovação. A loja não vê nem guarda os dados do seu cartão. Parcelamento e eventuais juros são informados na página de pagamento.</p>
<h2>4. Entrega</h2>
<p>Enviamos pelos Correios, com frete grátis para o Brasil. Os prazos estão na página <a href="/entrega">Entrega e prazos</a>.</p>
<h2>5. Troca, devolução e garantia</h2>
<p>Veja a <a href="/trocas">Política de trocas e devoluções</a>: direito de arrependimento de 7 dias e garantia de 90 dias contra defeitos de fabricação.</p>
<h2>6. Avaliações</h2>
<p>Apenas quem comprou pode avaliar um produto. Podemos remover avaliações ofensivas, com dados pessoais ou que não tenham relação com o produto.</p>
<h2>7. Propriedade intelectual</h2>
<p>As artes, nomes, logotipos e textos do site são da Avalanche Gaming. Não é permitido copiar ou usar sem autorização.</p>
<h2>8. Campeonato e promoções</h2>
<p>Campeonatos, sorteios e cupons seguem o regulamento divulgado em cada ação. Cupons são pessoais, não acumulam e podem ter prazo e limite de uso.</p>
<h2>9. Alterações</h2>
<p>Podemos atualizar estes termos. A versão em vigor é sempre a publicada nesta página.</p>
<h2>10. Contato</h2>
<p>${contato}</p>
<p class="upd">Última atualização: dezembro de 2026.</p>`
    },
    "privacidade": {
      title: "Política de privacidade | Avalanche Gaming", h1: "Política de privacidade", sub: "Como tratamos os seus dados (LGPD)",
      description: "Como a Avalanche Gaming coleta, usa e protege os seus dados pessoais, conforme a LGPD.",
      html: `
<p>A ${who} é a controladora dos dados tratados neste site, de acordo com a Lei Geral de Proteção de Dados (Lei 13.709/2018).</p>
<h2>Quais dados coletamos</h2>
<ul><li><b>Conta:</b> nome, e-mail e senha (guardada de forma criptografada, nunca em texto).</li>
<li><b>Pedido:</b> nome, telefone/WhatsApp e endereço de entrega.</li>
<li><b>Atendimento:</b> mensagens enviadas pelo chat.</li>
<li><b>Campeonato:</b> dados informados na inscrição.</li>
<li><b>Navegação:</b> dados técnicos básicos (como IP e navegador) e, se ativadas, ferramentas de estatística como Google Analytics e Pixel da Meta.</li></ul>
<h2>Para que usamos</h2>
<ul><li>Processar e entregar pedidos, confirmar pagamentos e informar o andamento por e-mail.</li>
<li>Dar suporte e cumprir obrigações legais e fiscais.</li>
<li>Enviar novidades e ofertas por e-mail, <b>somente se você aceitar</b> no cadastro. Todo e-mail tem link para cancelar.</li>
<li>Melhorar o site e medir a efetividade de anúncios.</li></ul>
<h2>Com quem compartilhamos</h2>
<p>Só com quem é necessário para operar a loja: Correios (entrega), serviços de hospedagem e banco de dados (Vercel e Upstash), envio de e-mails (Resend), processamento de pagamentos no cartão (Mercado Pago) e, quando ativas, ferramentas de estatística. Não vendemos seus dados.</p>
<h2>Por quanto tempo guardamos</h2>
<p>Pelo tempo necessário para a compra, o suporte e as obrigações legais. Você pode pedir a exclusão da conta.</p>
<h2>Seus direitos</h2>
<p>Você pode pedir acesso, correção, portabilidade, anonimização ou exclusão dos seus dados, e revogar o consentimento para e-mails de marketing a qualquer momento. Fale com a gente: ${contato}</p>
<h2 id="cookies">Cookies</h2>
<p><b>Essenciais:</b> usamos um cookie de sessão para manter você logado e o armazenamento local do navegador para o carrinho e para lembrar a sua escolha sobre cookies. Sem eles o site não funciona direito.</p>
<p><b>Estatística (só com a sua permissão):</b> se você clicar em "Aceitar" no aviso, usamos o Google Analytics, que grava cookies para medir quantas pessoas visitam o site e quais páginas acessam, sem identificar você pelo nome. Se escolher "Só essenciais", o Google Analytics não é carregado. Para mudar a escolha, apague os dados do site no navegador e o aviso volta a aparecer.</p>
<p>Você também pode bloquear cookies nas configurações do navegador.</p>
<p class="upd">Última atualização: dezembro de 2026.</p>`
    },
    "trocas": {
      title: "Trocas e devoluções | Avalanche Gaming", h1: "Trocas e devoluções", sub: "Arrependimento, defeitos e garantia",
      description: "Política de trocas, devoluções, direito de arrependimento (7 dias) e garantia de 90 dias da Avalanche Gaming.",
      html: `
<h2>Direito de arrependimento (7 dias)</h2>
<p>Como a compra é feita pela internet, você pode desistir em até <b>7 dias corridos após receber</b> o produto (art. 49 do Código de Defesa do Consumidor). O produto deve estar sem uso e na embalagem. Devolvemos o valor pago (por Pix ou no mesmo cartão), e o frete da devolução é por nossa conta.</p>
<h2>Produto com defeito (garantia de 90 dias)</h2>
<p>Se o mousepad chegar com defeito de fabricação ou apresentar problema em até 90 dias do recebimento, fale com a gente. Trocamos o produto ou devolvemos o valor, sem custo de envio para você.</p>
<h2>Como pedir</h2>
<ol><li>Chame o <a href="/atendimento">atendimento</a> informando o número do pedido.</li>
<li>Envie fotos do produto e da embalagem (no caso de defeito).</li>
<li>Passamos as instruções de envio e o prazo. O reembolso é feito pelo mesmo meio de pagamento (Pix ou estorno no cartão, que pode levar até duas faturas) em até 7 dias úteis após recebermos o produto.</li></ol>
<h2>O que não cobre</h2>
<p>Mau uso, cortes, manchas, desgaste normal e danos causados depois da entrega.</p>
<h2>Cor e impressão</h2>
<p>A cor pode variar levemente entre tela e impressão. Isso não é defeito.</p>
<p>${contato}</p>
<p class="upd">Última atualização: dezembro de 2026.</p>`
    },
    "entrega": {
      title: "Entrega e prazos | Avalanche Gaming", h1: "Entrega e prazos", sub: "Frete grátis pelos Correios para todo o Brasil",
      description: "Como funciona a entrega da Avalanche Gaming: frete grátis, prazos de postagem e entrega, rastreio.",
      html: `
<h2>Frete grátis</h2>
<p>Todos os pedidos têm frete grátis para o Brasil, enviados pelos Correios.</p>
<h2>Prazos</h2>
<ul><li><b>Postagem:</b> ${cfg.prazoPostagem}.</li>
<li><b>Entrega pelos Correios:</b> ${cfg.prazoEntrega}.</li></ul>
<p>Os prazos de entrega dependem dos Correios e podem variar em datas especiais ou por problemas na rota.</p>
<h2>Como acompanhar</h2>
<p>Quando o pedido for postado, o código de rastreio aparece na página do pedido em <a href="/conta">Minha conta</a> e chega por e-mail.</p>
<h2>Como é feito o mousepad</h2>
<p>Cada mousepad é produzido em pequenas quantidades, com a arte da coleção Avalanche impressa em tecido e acabamento com borda costurada. Por isso o estoque é limitado e pode esgotar. Use “Avise-me quando voltar” na página do produto para ser avisado.</p>
<h2>Endereço errado ou ausente</h2>
<p>Confira o endereço antes de pagar. Se errar, fale com a gente <b>antes do envio</b> pelo <a href="/atendimento">chat</a>. Se os Correios não conseguirem entregar, o produto volta para a loja e combinamos um novo envio.</p>
<p class="upd">Última atualização: dezembro de 2026.</p>`
    }
  };
};
