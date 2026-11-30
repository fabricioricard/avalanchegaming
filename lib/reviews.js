"use strict";
/* Avaliações dos produtos. Só quem comprou (pedido enviado ou entregue) pode avaliar,
   uma vez por produto e por pedido. Guardadas no Redis: hash reviews:<produto> (id -> JSON). */
const S = require("./store");

const key = pid => "reviews:" + pid;

async function list(pid) {
  const flat = (await S.redis("HGETALL", key(pid))) || [];
  const out = [];
  if (Array.isArray(flat)) for (let i = 1; i < flat.length; i += 2) { try { out.push(JSON.parse(flat[i])); } catch (_) {} }
  else for (const v of Object.values(flat)) { try { out.push(JSON.parse(v)); } catch (_) {} }
  return out.sort((a, b) => b.createdAt - a.createdAt);
}

function summarize(rs) {
  const dist = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  for (const r of rs) dist[r.rating]++;
  const count = rs.length;
  const avg = count ? Math.round((rs.reduce((a, r) => a + r.rating, 0) / count) * 10) / 10 : 0;
  return { count, avg, dist };
}

/* o pedido pode avaliar este produto? */
async function eligibility(pid, orderId) {
  if (!S.PRODUCTS[pid]) return { ok: false, reason: "produto" };
  const o = await S.getOrder(orderId);
  if (!o) return { ok: false, reason: "sem_pedido" };
  if (!o.items.some(i => i.id === pid)) return { ok: false, reason: "outro_produto" };
  if (!["shipped", "delivered"].includes(o.status)) return { ok: false, reason: "aguardando", status: o.status };
  if (await S.redis("EXISTS", "reviewed:" + o.id + ":" + pid)) return { ok: false, reason: "ja_avaliou" };
  return { ok: true, order: o };
}

module.exports = { key, list, summarize, eligibility };
