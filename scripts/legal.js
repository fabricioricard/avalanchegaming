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
<li><b>Atendimento:</b> mensagens enviadas pelo chat, que ficam guardadas para podermos responder e acompanhar o seu caso.</li>
<li><b>Campeonato:</b> dados informados na inscrição.</li>
<li><b>Navegação:</b> dados técnicos básicos (como navegador e endereço IP). O IP é usado por poucos minutos para limitar tentativas de login e de pedido, e não fica guardado no seu cadastro. Se você permitir, também usamos o Google Analytics (veja "Cookies").</li></ul>
<p>Não pedimos CPF, data de nascimento nem os dados do seu cartão: o cartão é digitado direto na página segura do Mercado Pago.</p>
<h2>Para que usamos</h2>
<ul><li>Processar e entregar pedidos, confirmar pagamentos e informar o andamento por e-mail.</li>
<li>Dar suporte e cumprir obrigações legais e fiscais.</li>
<li>Enviar novidades e ofertas por e-mail, <b>somente se você aceitar</b> no cadastro. Todo e-mail tem link para cancelar.</li>
<li>Melhorar o site, com estatísticas de uso (só se você permitir os cookies de estatística).</li></ul>
<h2>Com quem compartilhamos</h2>
<p>Só com quem é necessário para operar a loja: Correios (entrega), serviços de hospedagem e banco de dados (Vercel e Upstash), envio de e-mails (Resend), processamento de pagamentos no cartão (Mercado Pago) e, se você permitir, o Google Analytics. Não vendemos seus dados.</p>
<p><b>Transferência para fora do Brasil:</b> alguns desses serviços (como Vercel, Upstash, Resend e Google) mantêm servidores no exterior. Seus dados podem ser tratados fora do Brasil, apenas para operar a loja e com provedores que adotam medidas de segurança, conforme a LGPD.</p>
<h2>Por quanto tempo guardamos</h2>
<p>Os dados da conta ficam guardados enquanto a conta existir. Os dados do pedido são mantidos pelo tempo necessário para a entrega, a garantia e as obrigações legais e fiscais, em geral até <b>5 anos</b>. As mensagens do chat são guardadas pelo tempo necessário para o atendimento. Passado o prazo, os dados são apagados ou anonimizados.</p>
<h2>Segurança</h2>
<p>A conexão com o site é protegida (HTTPS), a senha é guardada de forma irreversível (hash) e o cartão nunca passa pelos nossos servidores. Se houver um incidente de segurança que possa trazer risco relevante aos seus dados, avisaremos você e a Autoridade Nacional de Proteção de Dados (ANPD), como a lei exige.</p>
<h2>Seus direitos</h2>
<p>Você pode pedir acesso, correção, portabilidade, anonimização ou exclusão dos seus dados, e revogar o consentimento para e-mails de marketing a qualquer momento.</p>
<ul><li><b>Excluir a conta:</b> entre em "Minha conta" e use o botão "Excluir minha conta". Apagamos o seu perfil, endereço, WhatsApp e cadastro de e-mails. Os pedidos já feitos ficam guardados <b>sem o seu nome e contato</b>, porque precisamos manter os registros de venda por obrigação legal. Se houver um pedido em andamento, a exclusão é liberada depois da entrega.</li>
<li><b>Outros pedidos</b> (acesso, correção, cópia dos dados ou exclusão de outros dados, como o campeonato): fale com a gente e respondemos em até 15 dias.</li></ul>
<p><b>Responsável pelos dados (encarregado):</b> Fabrício Ricard da Silva Leite. Contato: ${contato}</p>
<h2 id="cookies">Cookies</h2>
<p><b>Essenciais:</b> usamos um cookie de sessão para manter você logado e o armazenamento local do navegador para o carrinho e para lembrar a sua escolha sobre cookies. Sem eles o site não funciona direito.</p>
<p><b>Estatística (só com a sua permissão):</b> se você clicar em "Aceitar" no aviso, usamos o Google Analytics, que grava cookies para medir quantas pessoas visitam o site e quais páginas acessam, sem identificar você pelo nome. Se escolher "Só essenciais", o Google Analytics não é carregado. Para mudar a escolha, apague os dados do site no navegador e o aviso volta a aparecer.</p>
<p>Você também pode bloquear cookies nas configurações do navegador.</p>
<p class="upd">Última atualização: dezembro de 2026.</p>`
    },
    "quem-somos": {
      title: "Quem somos e contato | Avalanche Gaming", h1: "Quem somos", sub: "Quem está por trás da loja e como falar com a gente",
      description: "Avalanche Gaming: loja online de camisas e mousepads gamer com arte exclusiva. Dados da empresa, CNPJ e canais de contato.",
      html: `
<h2>A loja</h2>
<p>A <b>Avalanche Gaming</b> é uma marca de produtos gamer com arte exclusiva, feita para quem leva o jogo a sério. Nossa linha reúne camisas regata e mousepads, e vai crescer com novas coleções. A loja é 100% online: você escolhe aqui no site e recebe em casa, em qualquer lugar do Brasil, pelos Correios e com frete grátis.</p>
<h2>Dados da empresa</h2>
<ul><li>Nome fantasia: ${cfg.name}</li><li>CNPJ: ${cfg.cnpj}</li><li>Responsável: Fabrício Ricard da Silva Leite</li><li>Site: ${cfg.url.replace(/^https?:\/\//, "")}</li></ul>
<h2>Fale com a gente</h2>
<p>${contato}</p>
<p>Respondemos pelo chat, por e-mail e pelo WhatsApp. Para dúvidas sobre um pedido, informe o número dele.</p>
<h2>Como funciona a compra</h2>
<ul><li>Pagamento por <b>Pix</b> ou <b>cartão de crédito</b>. O cartão é processado pelo Mercado Pago: não guardamos os dados do seu cartão.</li>
<li>Frete grátis para todo o Brasil e código de rastreio para acompanhar o pedido na sua conta.</li>
<li>Garantia de 90 dias contra defeito de fabricação e 7 dias para desistir da compra.</li>
<li>Os produtos mostrados no site são os que vendemos, com preço e estoque atualizados na hora.</li></ul>
<h2>Nossas políticas</h2>
<p><a href="/entrega">Entrega e prazos</a> · <a href="/trocas">Trocas e devoluções</a> · <a href="/termos">Termos de uso</a> · <a href="/privacidade">Política de privacidade</a></p>
<p class="upd">Última atualização: dezembro de 2026.</p>`
    },
    "trocas": {
      title: "Trocas e devoluções | Avalanche Gaming", h1: "Trocas e devoluções", sub: "Arrependimento, troca de tamanho, defeitos e garantia",
      description: "Política de trocas, devoluções, troca de tamanho, direito de arrependimento (7 dias) e garantia de 90 dias da Avalanche Gaming.",
      html: `
<h2>Direito de arrependimento (7 dias)</h2>
<p>Como a compra é feita pela internet, você pode desistir em até <b>7 dias corridos após receber</b> o produto (art. 49 do Código de Defesa do Consumidor). O produto deve estar sem uso e na embalagem. Devolvemos o valor pago (por Pix ou no mesmo cartão), e o frete da devolução é por nossa conta.</p>
<h2 id="tamanho">Troca de tamanho (camisas)</h2>
<p>Se a camisa não serviu, você pode trocar de tamanho <b>uma vez por pedido</b>, em até <b>7 dias corridos após receber</b>. A peça deve estar sem uso, sem lavar e sem alterações, com a logo impressa na nuca intacta.</p>
<ul><li>O frete da devolução é por conta do cliente. O envio do novo tamanho é por nossa conta, sem custo.</li>
<li>A troca depende de estoque. Se o tamanho que você quer estiver esgotado, você escolhe outro tamanho ou desiste da compra e recebe o reembolso do valor pago.</li>
<li>Se preferir desistir da compra em vez de trocar, vale o direito de arrependimento acima, com o frete da devolução por nossa conta.</li>
<li>Em caso de defeito de fabricação, a troca é sempre por nossa conta (veja abaixo).</li></ul>
<p>Para pedir, chame o <a href="/atendimento">atendimento</a> com o número do pedido e o tamanho desejado. Consulte a tabela de medidas na página da camisa antes de escolher.</p>
<h2>Cancelamento antes do envio</h2>
<p>Se o pedido ainda não foi enviado, você pode cancelar pelo <a href="/atendimento">atendimento</a>, sem precisar devolver nada. Devolvemos o valor pago, pelo mesmo meio de pagamento. Pedidos que não forem pagos em até 24 horas são cancelados automaticamente, e nada é cobrado.</p>
<h2>Produto com defeito (garantia de 90 dias)</h2>
<p>Se o produto chegar com defeito de fabricação ou apresentar problema em até 90 dias do recebimento, fale com a gente. Trocamos o produto ou devolvemos o valor, sem custo de envio para você.</p>
<h2>Quanto devolvemos</h2>
<p>Devolvemos o <b>valor que você realmente pagou</b>, já com o desconto de cupom, se houver, e sem descontar nada pelo frete (que é grátis).</p>
<h2>Como pedir</h2>
<ol><li>Chame o <a href="/atendimento">atendimento</a> informando o número do pedido.</li>
<li>Envie fotos do produto e da embalagem (no caso de defeito).</li>
<li>Passamos as instruções de envio e o prazo. O reembolso é feito pelo mesmo meio de pagamento (Pix ou estorno no cartão) em até 7 dias úteis após recebermos o produto.</li></ol>
<p>Esse prazo de 7 dias úteis é o nosso. No cartão, depois que pedimos o estorno, o banco ou a operadora pode levar mais tempo para mostrar o valor, até duas faturas.</p>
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
<p>Cada produto é feito em pequenas quantidades, com a arte da coleção Avalanche. Por isso o estoque é limitado e pode esgotar. Use “Avise-me quando voltar” na página do produto para ser avisado.</p>
<h2>Endereço errado ou ausente</h2>
<p>Confira o endereço antes de pagar. Se errar, fale com a gente <b>antes do envio</b> pelo <a href="/atendimento">chat</a>. Se os Correios não conseguirem entregar, o produto volta para a loja e combinamos um novo envio.</p>
<p class="upd">Última atualização: dezembro de 2026.</p>`
    }
  };
};
