"use strict";
/* Chat de atendimento: IA responde primeiro; se não resolver (ou o cliente pedir), passa para você.
   Redis: chat:<cid> (lista de mensagens) · chatmeta:<cid> (JSON) · chats (ZSET por última atividade) */
const S = require("./store");

const CID_RE = /^[a-f0-9]{24}$/;
const kMsgs = c => "chat:" + c, kMeta = c => "chatmeta:" + c;
const HANDOFF = "[ATENDENTE]";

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

const BRL = v => Number(v).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const STATUS = { pending: "aguardando pagamento", paid: "pago, em preparação para envio", shipped: "enviado", delivered: "entregue", cancelled: "cancelado" };

function ordersContext(orders) {
  if (!orders || !orders.length) return "O cliente não está logado ou não tem pedidos.";
  return "Pedidos do cliente logado:\n" + orders.map(o => `- #${o.short}: ${STATUS[o.status] || o.status}, ${BRL(o.total)}, itens: ${o.items.map(i => i.qty + "x " + i.name).join(", ")}${o.tracking ? ", rastreio: " + o.tracking : ""}`).join("\n");
}

const FACTS = `Você é o assistente virtual da loja Avalanche Gaming (mousepads gamer com tema de gelo). Responda em português do Brasil, de forma simpática, curta (no máximo 4 frases) e sem inventar nada.
FATOS DA LOJA:
- Produtos: Mousepad Lobo de Gelo e Mousepad Dragão de Gelo, R$ 99,00 cada, medida 80 x 40 cm, borda costurada, arte exclusiva.
- Frete grátis para todo o Brasil, enviado pelos Correios. Não informe prazo em dias: depende da região; o prazo e o rastreio aparecem depois do envio.
- Pagamento somente por Pix, direto para a conta da loja (o app do banco mostra o nome do titular do MEI). A confirmação do pagamento é feita pela loja, então pode levar um pouco; o cliente é avisado por e-mail e na página do pedido.
- É preciso ter conta para comprar. O cliente acompanha pedidos em "Minha conta" e recebe e-mails a cada atualização.
- Código de rastreio chega por e-mail e na página do pedido assim que é enviado.
- Garantia: 90 dias de garantia legal contra defeito de fabricação, a partir do recebimento (Código de Defesa do Consumidor). Para acionar, o cliente informa o número do pedido e envia fotos pelo atendimento; quem analisa é um atendente humano. Não cobre mau uso nem desgaste normal.
- Direito de arrependimento: 7 dias após o recebimento, conforme o Código de Defesa do Consumidor.
- Campeonato de League of Legends: página /campeonato (inscrição gratuita, prêmio em mousepads).
REGRAS:
- Use só estes fatos e os dados de pedido fornecidos. Se a pergunta for sobre outra coisa, desconto, prazo exato, defeito, troca, devolução, reembolso, pagamento que não foi reconhecido, endereço errado, cancelamento ou qualquer problema, NÃO tente resolver: responda apenas com a marca ${HANDOFF} no início seguida de uma frase avisando que vai chamar um atendente humano.
- Nunca peça senha, dados de cartão ou chave Pix. Nunca prometa prazo, desconto ou reembolso.`;

/* sem chave da IA: respostas prontas por palavra-chave (ainda funciona) */
function faq(text, orders) {
  const t = text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const has = (...w) => w.some(x => t.includes(x));
  if (has("garantia")) return "Os mousepads têm garantia legal de 90 dias contra defeito de fabricação, a partir do recebimento. Se precisar acionar, vou chamar um atendente; tenha em mãos o número do pedido e fotos do problema. Quer que eu chame?";
  if (has("defeito", "troca", "devol", "reembols", "cancel", "errado", "quebr", "nao chegou", "atras")) return HANDOFF + " Vou chamar um atendente para te ajudar com isso.";
  if (has("pedido", "rastre", "onde esta", "entrega", "chegou")) return orders && orders.length ? "Seus pedidos:\n" + orders.slice(0, 3).map(o => `#${o.short}: ${STATUS[o.status] || o.status}${o.tracking ? " (rastreio " + o.tracking + ")" : ""}`).join("\n") + "\nO código de rastreio também fica na página do pedido." : "Para ver o seu pedido, entre em \"Minha conta\". O código de rastreio chega por e-mail assim que o pedido for enviado.";
  if (has("frete", "prazo", "envio", "correios")) return "O frete é grátis para todo o Brasil, pelos Correios. O prazo depende da sua região e o rastreio chega por e-mail quando o pedido for enviado.";
  if (has("pix", "pagamento", "pagar", "cartao", "boleto")) return "O pagamento é feito por Pix, direto para a conta da loja. Depois de pagar, a loja confirma o pagamento e você recebe um e-mail. O nome que aparece no seu banco é o do titular do MEI.";
  if (has("medida", "tamanho", "material", "borda", "preco", "valor", "quanto")) return "Os mousepads Lobo de Gelo e Dragão de Gelo têm 80 x 40 cm, borda costurada e arte exclusiva, por R$ 99,00 cada, com frete grátis.";
  if (has("campeonato", "torneio", "lol", "league")) return "Temos campeonato de League of Legends com inscrição gratuita! Veja as vagas e o regulamento em /campeonato.";
  if (has("oi", "ola", "bom dia", "boa tarde", "boa noite")) return "Oi! Sou o assistente da Avalanche Gaming. Pergunte sobre produtos, frete, pagamento ou seu pedido. Se eu não resolver, chamo um atendente.";
  return HANDOFF + " Não tenho certeza dessa resposta, vou chamar um atendente.";
}

async function aiReply(history, orders) {
  const key = process.env.ANTHROPIC_API_KEY;
  const last = history[history.length - 1].text;
  if (!key) return faq(last, orders);
  try {
    const msgs = history.slice(-10).map(m => ({ role: m.from === "user" ? "user" : "assistant", content: m.text }));
    while (msgs.length && msgs[0].role !== "user") msgs.shift();
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
      body: JSON.stringify({ model: process.env.CHAT_MODEL || "claude-haiku-5-5", max_tokens: 350, system: FACTS + "\n\n" + ordersContext(orders), messages: msgs }),
      signal: AbortSignal.timeout(12000)
    });
    if (!r.ok) throw new Error("IA " + r.status);
    const j = await r.json();
    const text = (j.content || []).filter(b => b.type === "text").map(b => b.text).join("").trim();
    return text || (HANDOFF + " Vou chamar um atendente.");
  } catch (e) { console.error("chat ai", e.message); return faq(last, orders); }
}

module.exports = { CID_RE, HANDOFF, getMeta, saveMeta, messages, push, aiReply };
