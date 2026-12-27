"use strict";
/* Chat de atendimento com RESPOSTAS PRONTAS (sem IA). O texto do cliente é comparado com as palavras-chave de cada resposta;
   se não achar, oferece os assuntos e, na segunda tentativa, chama você. As respostas podem ser editadas em /atendimento-admin.
   Redis: chat:<cid> (mensagens) · chatmeta:<cid> (JSON) · chats (ZSET) · chat:replies (JSON com as respostas editadas) */
const S = require("./store");

const CID_RE = /^[a-f0-9]{24}$/;
const kMsgs = c => "chat:" + c, kMeta = c => "chatmeta:" + c;

async function getMeta(cid) { const v = await S.redis("GET", kMeta(cid)); return v ? JSON.parse(v) : null; }
async function saveMeta(m) { await S.redis("SET", kMeta(m.cid), JSON.stringify(m)); await S.redis("ZADD", "chats", m.lastAt, m.cid); }
async function messages(cid, from = 0) {
  const raw = (await S.redis("LRANGE", kMsgs(cid), from, -1)) || [];
  return raw.map((r, i) => ({ n: from + i, ...JSON.parse(r) }));
}
async function push(cid, from, text) {
  const m = { from, text: String(text).slice(0, 1500), at: Date.now() };
  await S.redis("RPUSH", kMsgs(cid), JSON.stringify(m));
  return m;
}

/* ---------- respostas prontas ----------
   title: texto do botão · keywords: palavras/frases que ativam · answer: resposta ({pedidos} vira a lista de pedidos do cliente)
   handoff: true = depois de responder, chama um atendente */
const DEFAULT_REPLIES = [
  { id: "pedido", title: "Onde está meu pedido?", keywords: ["pedido", "rastreio", "rastrear", "onde esta", "status", "chegou", "acompanhar"],
    answer: "{pedidos}\nO código de rastreio chega por e-mail e aparece na página do pedido assim que ele é enviado.", handoff: false },
  { id: "frete", title: "Frete e prazo de entrega", keywords: ["frete", "prazo", "correios", "envio", "enviar", "demora", "quanto tempo", "entrega"],
    answer: "O frete é grátis para todo o Brasil, enviado pelos Correios. O prazo depende da sua região e é informado com o código de rastreio, depois que o pedido é enviado.", handoff: false },
  { id: "pagamento", title: "Como pagar (Pix ou cartão)", keywords: ["pix", "pagamento", "pagar", "cartao", "cartão", "credito", "crédito", "debito", "boleto", "parcelar", "parcela", "parcelado", "qr code", "chave"],
    answer: "Aceitamos Pix e cartão de crédito (Visa, Mastercard, Elo, Hipercard e Amex, com parcelamento). No Pix, o site gera o QR Code e o copia e cola, direto para a conta da loja; o nome que aparece no seu banco é o do titular do MEI (Fabrício Ricard da Silva Leite), não é golpe, e a loja confirma o pagamento e avisa por e-mail. No cartão, você paga em página segura do Mercado Pago e a confirmação é automática. Boleto e débito não estão disponíveis.", handoff: false },
  { id: "paguei", title: "Paguei e não confirmou", keywords: ["paguei", "ja paguei", "confirmou", "confirmacao", "aguardando pagamento", "nao confirmou", "comprovante"],
    answer: "A confirmação do Pix é feita pela loja e pode levar um pouco. Se já passou de algumas horas, vou chamar um atendente. Tenha em mãos o número do pedido e o comprovante.", handoff: true },
  { id: "produtos", title: "Medidas, material e preço", keywords: ["medida", "tamanho", "material", "borda", "costurada", "preco", "valor", "quanto custa", "lobo", "dragao", "modelos"],
    answer: "Temos dois modelos: Lobo de Gelo e Dragão de Gelo, ambos 80 x 40 cm, com borda costurada e arte exclusiva, por R$ 99,00 cada, com frete grátis. Veja em /produtos.", handoff: false },
  { id: "garantia", title: "Garantia", keywords: ["garantia", "90 dias", "prazo de garantia"],
    answer: "Os produtos têm garantia legal de 90 dias contra defeitos de fabricação, contada a partir do recebimento (Código de Defesa do Consumidor). A garantia não cobre mau uso nem desgaste normal. Para acionar, é só falar com um atendente com o número do pedido e fotos.", handoff: false },
  { id: "defeito", title: "Produto com defeito ou errado", keywords: ["defeito", "defeituoso", "quebrou", "rasgou", "estragado", "veio errado", "danificado", "manchado", "descosturando", "problema no produto", "problema com o produto"],
    answer: "Sinto muito por isso! Vou chamar um atendente para resolver. Já pode ir mandando o número do pedido e fotos do problema.", handoff: true },
  { id: "tamanho", title: "Tamanho da camisa e trocas", keywords: ["trocar tamanho", "troca de tamanho", "trocar o tamanho", "tamanho da camisa", "tamanho da regata", "tamanho da camiseta", "tabela de medidas", "medidas da camisa", "medidas da regata", "ficou grande", "ficou pequena", "ficou pequeno", "nao serviu", "nao coube"],
    answer: "Tabela de medidas (altura x largura): P 72 x 50 cm, M 74 x 52 cm, G 75 x 54 cm, com variação de 1 a 2 cm. Se não servir, você pode trocar de tamanho uma vez, em até 7 dias após receber, com a peça sem uso, sem lavar e com a logo da nuca intacta. O frete da devolução é por conta do cliente e o envio do novo tamanho é por nossa conta. Vou chamar um atendente; informe o número do pedido e o tamanho desejado.", handoff: true },
  { id: "troca", title: "Troca, devolução ou cancelamento", keywords: ["troca", "trocar", "devolver", "devolucao", "reembolso", "estorno", "arrependimento", "desistir", "cancelar", "cancelamento"],
    answer: "Você tem direito de desistir da compra em até 7 dias após o recebimento (direito de arrependimento). Vou chamar um atendente para combinar a troca, a devolução ou o cancelamento. Informe o número do pedido.", handoff: true },
  { id: "endereco", title: "Endereço errado", keywords: ["endereco errado", "mudar endereco", "trocar endereco", "corrigir endereco", "alterar endereco", "cep errado"],
    answer: "Vou chamar um atendente. Se o pedido ainda não foi enviado, conseguimos corrigir o endereço. Já pode mandar o número do pedido e o endereço correto.", handoff: true },
  { id: "conta", title: "Conta, login e senha", keywords: ["senha", "esqueci", "login", "conta", "cadastro", "entrar", "cadastrar", "email errado"],
    answer: "É preciso ter conta para comprar: assim você acompanha os pedidos e recebe por e-mail cada atualização. Cadastre-se ou entre em /conta. Se esqueceu a senha, vou chamar um atendente para redefinir.", handoff: true },
  { id: "nota", title: "Nota fiscal", keywords: ["nota fiscal", "nf", "nfe", "cnpj", "danfe"],
    answer: "Vou chamar um atendente para te ajudar com a nota fiscal. Informe o número do pedido.", handoff: true },
  { id: "campeonato", title: "Campeonato de LoL", keywords: ["campeonato", "torneio", "lol", "league", "inscricao do time", "inscrever time", "time"],
    answer: "Temos campeonatos gamer com inscrição gratuita e mousepads de prêmio para o time campeão! Veja vagas, regulamento e o formulário em /campeonatos.", handoff: false },
  { id: "atendente", title: "Falar com um atendente", keywords: ["atendente", "humano", "pessoa", "falar com alguem", "suporte", "responsavel", "dono"],
    answer: "Claro! Vou chamar um atendente. Pode ir escrevendo sua dúvida por aqui.", handoff: true },
  { id: "oi", title: "", keywords: ["oi", "ola", "bom dia", "boa tarde", "boa noite", "eae", "hey"],
    answer: "Oi! Sou o atendimento automático da Avalanche Gaming. Escolha um assunto abaixo ou escreva sua dúvida. Se eu não resolver, chamo um atendente.", handoff: false, short: true },
  { id: "obrigado", title: "", keywords: ["obrigado", "obrigada", "valeu", "brigado", "agradeco"],
    answer: "Por nada! Se precisar de mais alguma coisa, é só escrever. 🧊", handoff: false, short: true }
];

const norm = s => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

async function getReplies() {
  const v = await S.redis("GET", "chat:replies");
  if (v) { try { const a = JSON.parse(v); if (Array.isArray(a) && a.length) return a; } catch (_) {} }
  return DEFAULT_REPLIES;
}
/* valida o que o painel envia */
function cleanReplies(list) {
  if (!Array.isArray(list) || !list.length || list.length > 40) { const e = new Error("Lista de respostas inválida."); e.status = 400; throw e; }
  const seen = new Set();
  return list.map(r => {
    const id = String(r.id || "").toLowerCase().replace(/[^a-z0-9_-]/g, "").slice(0, 30) || Math.random().toString(36).slice(2, 8);
    if (seen.has(id)) { const e = new Error("IDs repetidos."); e.status = 400; throw e; } seen.add(id);
    const answer = String(r.answer || "").replace(/\r/g, "").trim().slice(0, 1500);
    if (!answer) { const e = new Error("Toda resposta precisa de texto."); e.status = 400; throw e; }
    const keywords = (Array.isArray(r.keywords) ? r.keywords : String(r.keywords || "").split(",")).map(k => norm(k)).filter(Boolean).slice(0, 25).map(k => k.slice(0, 40));
    return { id, title: String(r.title || "").trim().slice(0, 60), keywords, answer, handoff: !!r.handoff, short: !!r.short };
  });
}

/* acha a melhor resposta: palavras inteiras, frases valem mais; empate favorece quem chama atendente */
function match(text, replies) {
  const t = " " + norm(text) + " ";
  if (t.trim().length < 2) return null;
  let best = null, bestScore = 0;
  for (const r of replies) {
    let score = 0;
    for (const k of r.keywords) if (new RegExp("(^|\\s)" + esc(k) + "(\\s|$)").test(t)) score += k.length + (k.includes(" ") ? 4 : 0);
    if (r.short && t.trim().split(" ").length > 4) score = 0;          // "oi"/"obrigado" só valem em frases curtas
    if (score > bestScore || (score === bestScore && score > 0 && r.handoff && !(best && best.handoff))) { best = r; bestScore = score; }
  }
  return bestScore > 0 ? best : null;
}

const STATUS = { pending: "aguardando pagamento", paid: "pago, preparando o envio", shipped: "enviado", delivered: "entregue", cancelled: "cancelado" };
const BRL = v => Number(v).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
function pedidosText(orders, logged) {
  if (!logged) return "Para ver o seu pedido, entre em /conta (Minha conta). Lá aparece a situação de cada pedido.";
  if (!orders.length) return "Você ainda não tem pedidos nesta conta.";
  return "Seus últimos pedidos:\n" + orders.slice(0, 3).map(o => `• #${o.short}: ${STATUS[o.status] || o.status} (${BRL(o.total)})${o.tracking ? " — rastreio " + o.tracking : ""}`).join("\n");
}
const fill = (answer, ctx) => answer.replace(/\{pedidos\}/g, pedidosText(ctx.orders || [], !!ctx.logged));

module.exports = { CID_RE, DEFAULT_REPLIES, getMeta, saveMeta, messages, push, getReplies, cleanReplies, match, fill };
