"use strict";
const N = require("./news");
/* E-mails para o cliente (pedido recebido, pago, enviado, entregue) pelo Resend.
   Sem RESEND_API_KEY nada é enviado e o site funciona normalmente. */
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const brl = v => Number(v).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

async function send(to, subject, html) {
  const key = process.env.RESEND_API_KEY, from = process.env.MAIL_FROM;
  if (!key || !from || !to) return false;
  try {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST", headers: { Authorization: "Bearer " + key, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to: [to], subject, html }), signal: AbortSignal.timeout(6000)
    });
    if (!r.ok) console.error("mail", r.status, await r.text().catch(() => ""));
    return r.ok;
  } catch (e) { console.error("mail", e.message); return false; }
}

const wrap = (title, body, btn, base) => N.layout({ title, base, preheader: "", inner: body + (btn ? N.btnHtml(btn[0], btn[1]) : ""), footer: "" });

const itemsHtml = o => `<ul style="padding-left:20px;margin:0 0 16px;font-size:16px;line-height:1.7;color:#cfe6f7">${o.items.map(i => `<li>${esc(i.qty)}× ${esc(i.name)}</li>`).join("")}</ul><p>Total: <b>${brl(o.total)}</b> · frete grátis</p>`;

/* kind: created | paid | shipped | delivered */
async function orderMail(o, kind, base) {
  try {
    const to = o.customer && o.customer.email; if (!to) return false;
    const link = `${base}/order?id=${encodeURIComponent(o.id)}`, name = esc((o.customer.name || "").split(" ")[0]);
    const T = {
      created: [`Recebemos o seu pedido #${o.short}`, "Pedido recebido", `<p>Oi, ${name}! Seu pedido está aguardando o pagamento por Pix. Assim que confirmarmos, avisamos aqui.</p>${itemsHtml(o)}`, ["Ver pedido e Pix", link]],
      paid: [`Pagamento confirmado, pedido #${o.short}`, "Pagamento confirmado ✅", `<p>Oi, ${name}! Recebemos o seu pagamento. Já vamos preparar o envio.</p>${itemsHtml(o)}`, ["Acompanhar pedido", link]],
      shipped: [`Seu pedido #${o.short} foi enviado`, "Pedido enviado 📦", `<p>Oi, ${name}! Seu mousepad está a caminho.</p><p>Código de rastreio:<br><b style="font-size:20px;letter-spacing:.08em">${esc(o.tracking)}</b></p>`, ["Rastrear pedido", link]],
      delivered: [`Pedido #${o.short} entregue`, "Pedido entregue 🎉", `<p>Oi, ${name}! Seu pedido foi entregue. Gostou? Conta pra gente: deixe sua avaliação do produto na página dele.</p>`, ["Ver meu pedido", link]]
    }[kind];
    if (!T) return false;
    return await send(to, T[0], wrap(T[1], T[2], T[3], base));
  } catch (e) { console.error("orderMail", e.message); return false; }
}
module.exports = { send, orderMail };
