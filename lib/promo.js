"use strict";
/* Cupons de desconto e lista de espera ("Avise-me quando voltar").
   Redis:  coupon:<CODIGO> (hash), coupons (set de códigos), coupon:<CODIGO>:users (set de e-mails que já usaram)
           wait:<produto> (set de e-mails) */
const S = require("./store");
const Mail = require("./mail");
const N = require("./news");

const hobj = a => { const o = {}; for (let i = 0; i < (a || []).length; i += 2) o[a[i]] = a[i + 1]; return o; };
const normCode = s => String(s || "").toUpperCase().replace(/[^A-Z0-9_-]/g, "").slice(0, 20);
const round2 = n => Math.round(n * 100) / 100;
const err = (m) => Object.assign(new Error(m), { status: 400 });

async function getCoupon(code) {
  code = normCode(code); if (!code) return null;
  const h = hobj(await S.redis("HGETALL", "coupon:" + code));
  if (!h.code) return null;
  return { code: h.code, type: h.type, value: Number(h.value), min: Number(h.min) || 0, max: Number(h.max) || 0,
    used: Number(h.used) || 0, once: h.once === "1", active: h.active !== "0", expires: Number(h.expires) || 0 };
}
async function listCoupons() {
  const out = [];
  for (const c of ((await S.redis("SMEMBERS", "coupons")) || []).sort()) { const x = await getCoupon(c); if (x) out.push(x); }
  return out;
}
async function saveCoupon(b) {
  const code = normCode(b.code);
  if (code.length < 3) throw err("O código precisa ter ao menos 3 letras ou números.");
  const type = b.type === "fixed" ? "fixed" : "pct";
  const value = Number(b.value);
  if (!(value > 0) || (type === "pct" && value > 90) || value > 1000) throw err(type === "pct" ? "Desconto de 1% a 90%." : "Valor do desconto inválido.");
  const old = await getCoupon(code);
  await S.redis("HSET", "coupon:" + code, "code", code, "type", type, "value", String(value),
    "min", String(Math.max(0, Number(b.min) || 0)), "max", String(Math.max(0, Math.floor(Number(b.max) || 0))),
    "once", b.once === false || b.once === "0" ? "0" : "1", "active", b.active === false ? "0" : "1",
    "expires", String(Number(b.expires) || 0), "used", String(old ? old.used : 0));
  await S.redis("SADD", "coupons", code);
  return getCoupon(code);
}
async function delCoupon(code) {
  code = normCode(code); if (!code) return;
  await S.redis("DEL", "coupon:" + code, "coupon:" + code + ":users");
  await S.redis("SREM", "coupons", code);
}

/* confere o cupom para um carrinho (não consome). Devolve { ok, discount, code, label } ou { ok:false, error } */
async function check(code, subtotal, email) {
  const c = await getCoupon(code);
  if (!c || !c.active) return { ok: false, error: "Cupom inválido." };
  if (c.expires && Date.now() > c.expires) return { ok: false, error: "Esse cupom expirou." };
  if (c.max && c.used >= c.max) return { ok: false, error: "Esse cupom esgotou." };
  if (c.min && subtotal < c.min) return { ok: false, error: `Cupom válido para compras a partir de R$ ${c.min.toFixed(2).replace(".", ",")}.` };
  if (c.once && email && await S.redis("SISMEMBER", "coupon:" + c.code + ":users", email)) return { ok: false, error: "Você já usou esse cupom." };
  let d = c.type === "pct" ? subtotal * c.value / 100 : c.value;
  d = round2(Math.min(d, subtotal - 1));          // o Pix nunca fica zerado
  if (d <= 0) return { ok: false, error: "Cupom sem desconto para esse carrinho." };
  return { ok: true, code: c.code, discount: d, label: c.type === "pct" ? c.value + "% de desconto" : "R$ " + c.value.toFixed(2).replace(".", ",") + " de desconto" };
}
/* consome o cupom (na criação do pedido). false se perdeu a corrida */
async function redeem(code, email) {
  const c = await getCoupon(code); if (!c) return false;
  if (c.once && email && !Number(await S.redis("SADD", "coupon:" + c.code + ":users", email))) return false;
  const used = Number(await S.redis("HINCRBY", "coupon:" + c.code, "used", 1));
  if (c.max && used > c.max) { await S.redis("HINCRBY", "coupon:" + c.code, "used", -1); if (c.once && email) await S.redis("SREM", "coupon:" + c.code + ":users", email); return false; }
  return true;
}
/* pedido cancelado devolve o cupom (uma vez) */
async function release(o) {
  if (!o.coupon || !o.coupon.held) return;
  const c = await getCoupon(o.coupon.code);
  if (c) { await S.redis("HINCRBY", "coupon:" + c.code, "used", -1); if (o.account) await S.redis("SREM", "coupon:" + c.code + ":users", o.account); }
  o.coupon.held = false;
}

/* ---------- lista de espera ---------- */
async function waitAdd(product, email) {
  if (!S.PRODUCTS[product]) throw err("Produto inválido.");
  email = String(email || "").trim().toLowerCase().slice(0, 120);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw err("E-mail inválido.");
  await S.redis("SADD", "wait:" + product, email);
}
async function waitCount(product) { return Number(await S.redis("SCARD", "wait:" + product)) || 0; }
/* chamado quando o estoque sai de 0: avisa a lista e esvazia */
async function waitNotify(product, base) {
  if (!N.configured()) return 0;                       // sem Resend a lista fica guardada
  const emails = (await S.redis("SMEMBERS", "wait:" + product)) || [];
  if (!emails.length) return 0;
  await S.redis("DEL", "wait:" + product);
  const name = S.PRODUCTS[product].name, link = `${base}/produto/${product}`;
  const html = N.layout({ title: "Voltou ao estoque ❄️", base, preheader: name + " está disponível de novo.",
    inner: `<p>Você pediu para ser avisado: o <b>${name}</b> voltou ao estoque. As unidades são poucas, garanta o seu.</p>${N.btnHtml("Ver o mousepad", link)}`, footer: "Você recebeu este aviso porque pediu para ser avisado na página do produto." });
  let n = 0;
  for (const e of emails) if (await Mail.send(e, `${name} voltou ao estoque`, html)) n++;
  return n;
}
module.exports = { normCode, getCoupon, listCoupons, saveCoupon, delCoupon, check, redeem, release, waitAdd, waitCount, waitNotify };
