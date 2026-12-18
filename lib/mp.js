"use strict";
/* Cartão de crédito pelo Mercado Pago (Checkout Pro: o cliente digita o cartão na página do Mercado Pago).
   Variáveis na Vercel:  MP_ACCESS_TOKEN (obrigatória)
                         MP_INSTALLMENTS  (máx. de parcelas, padrão 3)
                         MP_METHODS       (tipos aceitos, padrão "credit_card"; ex.: "credit_card,debit_card") */
const API = "https://api.mercadopago.com";
const ALL = ["credit_card", "debit_card", "prepaid_card", "ticket", "atm", "bank_transfer", "account_money", "digital_currency", "digital_wallet"];

const configured = () => !!process.env.MP_ACCESS_TOKEN;
const installments = () => Math.min(12, Math.max(1, parseInt(process.env.MP_INSTALLMENTS, 10) || 3));
const allowed = () => (process.env.MP_METHODS || "credit_card").split(",").map(s => s.trim()).filter(Boolean);

async function call(method, path, body) {
  const r = await fetch(API + path, {
    method,
    headers: { Authorization: "Bearer " + process.env.MP_ACCESS_TOKEN, "Content-Type": "application/json", ...(method === "POST" ? { "X-Idempotency-Key": body && body.external_reference || "" } : {}) },
    body: body ? JSON.stringify(body) : undefined
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error("Mercado Pago " + r.status + ": " + JSON.stringify(j).slice(0, 300)); e.status = r.status; throw e; }
  return j;
}

/* cria a página de pagamento do pedido; devolve { id, url } */
async function createPreference(o, base) {
  const ok = allowed();
  const link = `${base}/order?id=${o.id}`;
  const pref = await call("POST", "/checkout/preferences", {
    items: [{ id: o.id, title: `Pedido #${o.short} - Avalanche Gaming`, quantity: 1, currency_id: "BRL", unit_price: Number(o.total) }],
    payer: { email: o.customer.email, name: o.customer.name },
    external_reference: o.id,
    notification_url: `${base}/api/checkout?mp=1`,
    back_urls: { success: link, pending: link, failure: link },
    auto_return: "approved",
    statement_descriptor: "AVALANCHE GAMING",
    payment_methods: { excluded_payment_types: ALL.filter(t => !ok.includes(t)).map(id => ({ id })), installments: installments() },
    expires: true, expiration_date_to: new Date(Date.now() + 24 * 3600e3).toISOString()
  });
  return { id: pref.id, url: pref.init_point };
}
const getPayment = id => call("GET", "/v1/payments/" + encodeURIComponent(id));

module.exports = { configured, installments, allowed, createPreference, getPayment };
