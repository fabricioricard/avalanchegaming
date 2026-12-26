"use strict";
const crypto = require("crypto");

/* ===== Catálogo (os preços valem aqui, no servidor) ===== */
const PRODUCTS = {
  lobo:   { name: "Mousepad Lobo de Gelo",   price: 99, stock0: 0 },
  dragao: { name: "Mousepad Dragão de Gelo", price: 99, stock0: 1 },
  /* produto com tamanhos: o estoque é por tamanho e cada um vira um "sku" (ex.: regata:M) */
  regata: { name: "Camisa Regata Gamer Preta", price: 99, sizes: { P: 1, M: 1, G: 1 } }
};
/* sku = id do produto, ou id:tamanho nos produtos com tamanhos. É a chave do estoque e do carrinho. */
const skus = () => { const o = []; for (const [id, p] of Object.entries(PRODUCTS)) { if (p.sizes) for (const t of Object.keys(p.sizes)) o.push(id + ":" + t); else o.push(id); } return o; };
function parseSku(sku) {
  const [id, size] = String(sku).split(":");
  const p = PRODUCTS[id]; if (!p) return null;
  if (p.sizes) { if (!size || !(size in p.sizes)) return null; return { id, size, sku: id + ":" + size, p, name: p.name + " (" + size + ")", stock0: p.sizes[size] }; }
  if (size) return null;
  return { id, size: null, sku: id, p, name: p.name, stock0: p.stock0 };
}
/* stock0 = estoque inicial (usado só na 1ª vez). Depois o estoque fica no Redis e é ajustado no /admin. */
const SHIPPING = 0; // frete grátis (a loja cobre). Mantenha igual ao CONFIG.frete do index.html

/* ===== Redis =====
   Aceita as duas formas:
   - REST (Upstash): KV_REST_API_URL + KV_REST_API_TOKEN
   - Conexão normal: REDIS_URL (Redis Cloud, etc.) */
const REST_URL   = process.env.KV_REST_API_URL   || process.env.UPSTASH_REDIS_REST_URL;
const REST_TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;

let tcp = null; // cliente reaproveitado entre chamadas da mesma função
async function tcpClient() {
  if (tcp && tcp.isOpen) return tcp;
  const { createClient } = require("redis");
  const c = createClient({ url: process.env.REDIS_URL, socket: { connectTimeout: 8000 } });
  c.on("error", e => console.error("redis", e.message));
  await c.connect();
  return (tcp = c);
}

async function redis(...args) {
  if (REST_URL && REST_TOKEN) {
    const r = await fetch(REST_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${REST_TOKEN}`, "Content-Type": "application/json" },
      body: JSON.stringify(args.map(String))
    });
    const j = await r.json();
    if (j.error) throw new Error("Redis: " + j.error);
    return j.result;
  }
  if (process.env.REDIS_URL) return (await tcpClient()).sendCommand(args.map(String));
  throw new Error("Redis não configurado");
}

const ID_RE = /^[a-f0-9]{20}$/;
const newId = () => crypto.randomBytes(10).toString("hex");
const shortId = id => id.slice(0, 6).toUpperCase();

async function getOrder(id) {
  if (!ID_RE.test(String(id || ""))) return null;
  const raw = await redis("GET", "order:" + id);
  return raw ? JSON.parse(raw) : null;
}
async function saveOrder(o) { await redis("SET", "order:" + o.id, JSON.stringify(o)); }
async function addOrder(o) {
  await saveOrder(o);
  await redis("ZADD", "orders", o.createdAt, o.id);
}
async function listOrders(limit = 200) {
  const ids = await redis("ZREVRANGE", "orders", 0, limit - 1);
  if (!ids || !ids.length) return [];
  const raws = await redis("MGET", ...ids.map(i => "order:" + i));
  return raws.filter(Boolean).map(r => JSON.parse(r));
}

/* ===== Estoque (Redis: stock:<id>) =====
   Cada pedido reserva as unidades na hora (DECRBY atômico); cancelar devolve. */
async function stockInit(sku) { await redis("SET", "stock:" + sku, parseSku(sku).stock0, "NX"); }
async function getStock() {
  const out = {};
  for (const id of skus()) {
    await stockInit(id);
    out[id] = Math.max(0, Number(await redis("GET", "stock:" + id)) || 0);
  }
  return out;
}
async function setStock(id, qty) { await stockInit(id); await redis("SET", "stock:" + id, Math.max(0, Math.min(9999, Math.floor(qty)))); }
/* tenta reservar {id: qty}; se faltar algo, desfaz tudo e devolve { ok:false, id, left } */
async function takeStock(want) {
  const done = [];
  for (const id of Object.keys(want)) {
    await stockInit(id);
    const left = Number(await redis("DECRBY", "stock:" + id, want[id]));
    if (left < 0) {
      await redis("INCRBY", "stock:" + id, want[id]);
      for (const [d, q] of done) await redis("INCRBY", "stock:" + d, q);
      return { ok: false, id, left: left + want[id] };
    }
    done.push([id, want[id]]);
  }
  return { ok: true };
}
const orderWant = o => { const w = {}; for (const i of o.items) { const sk = i.size ? i.id + ":" + i.size : i.id; if (parseSku(sk)) w[sk] = (w[sk] || 0) + i.qty; } return w; };
/* devolve ao estoque as unidades de um pedido (só uma vez) */
async function releaseOrderStock(o) {
  if (!o.stockHeld) return;
  for (const [id, q] of Object.entries(orderWant(o))) { await stockInit(id); await redis("INCRBY", "stock:" + id, q); }
  o.stockHeld = false;
  try { await require("./promo").release(o); } catch (e) { console.error("coupon release", e.message); }
}
/* pedido cancelado que o cliente pagou mesmo assim: reserva de novo (sem recusar; no mínimo zera) */
async function holdOrderStock(o) {
  if (o.stockHeld) return;
  for (const [id, q] of Object.entries(orderWant(o))) {
    await stockInit(id);
    if (Number(await redis("DECRBY", "stock:" + id, q)) < 0) await redis("SET", "stock:" + id, 0);
  }
  o.stockHeld = true;
}
/* pedidos sem pagamento há mais de 24h devolvem o estoque (rodado só quando o estoque acaba) */
async function expireStale(hours = 24) {
  let n = 0;
  for (const o of await listOrders(100)) {
    if (o.status === "pending" && o.stockHeld && Date.now() - o.createdAt > hours * 3600e3) {
      o.status = "cancelled"; await releaseOrderStock(o); await saveOrder(o); n++;
    }
  }
  return n;
}

/* ===== Pix estático (BR Code), cai direto na chave da loja ===== */
const tlv = (id, val) => id + String(val.length).padStart(2, "0") + val;
const clean = (s, max) => String(s).normalize("NFD").replace(/[̀-ͯ]/g, "")
  .replace(/[^A-Za-z0-9 ]/g, "").toUpperCase().trim().slice(0, max);

function crc16(str) {
  let crc = 0xFFFF;
  for (let i = 0; i < str.length; i++) {
    crc ^= str.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) crc = (crc & 0x8000) ? ((crc << 1) ^ 0x1021) & 0xFFFF : (crc << 1) & 0xFFFF;
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

/* Chave só com números e símbolos (CPF/CNPJ) vira só dígitos; as demais ficam como estão */
function normalizeKey(k) {
  k = String(k || "").trim();
  return /^[\d.\-\/]+$/.test(k) ? k.replace(/\D/g, "") : k;
}

function pixPayload({ key, name, city, amount, txid }) {
  const p =
    tlv("00", "01") + tlv("01", "11") +
    tlv("26", tlv("00", "br.gov.bcb.pix") + tlv("01", normalizeKey(key))) +
    tlv("52", "0000") + tlv("53", "986") + tlv("54", Number(amount).toFixed(2)) +
    tlv("58", "BR") + tlv("59", clean(name, 25) || "LOJA") + tlv("60", clean(city, 15) || "BRASIL") +
    tlv("62", tlv("05", String(txid || "***").slice(0, 25))) + "6304";
  return p + crc16(p);
}

/* ===== Aviso no Telegram da loja (bot criado no @BotFather) =====
   Nunca derruba o pedido: se falhar, só registra no log. O painel /admin continua sendo a fonte da verdade. */
async function tg(method, payload) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return null;
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 5000);
  try {
    const r = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload), signal: ctrl.signal
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.ok) console.error("Telegram", method, r.status, JSON.stringify(j).slice(0, 200));
    return j;
  } catch (e) {
    console.error("Telegram falhou", method, e.message);
    return null;
  } finally { clearTimeout(t); }
}

/* Manda o aviso. Com orderId, a mensagem ganha o botão "Confirmar pagamento". */
async function notifyOwner(text, orderId) {
  const chat = process.env.TELEGRAM_CHAT_ID;
  if (!process.env.TELEGRAM_BOT_TOKEN || !chat) {
    console.warn("Telegram não configurado: aviso não enviado");
    return false;
  }
  const payload = { chat_id: chat, text, disable_web_page_preview: true };
  if (orderId) payload.reply_markup = { inline_keyboard: [[{ text: "✅ Confirmar pagamento", callback_data: "c:" + orderId }]] };
  const j = await tg("sendMessage", payload);
  return !!(j && j.ok);
}

function siteUrl(req) {
  if (process.env.SITE_URL) return process.env.SITE_URL.replace(/\/$/, "");
  const host = req.headers["x-forwarded-host"] || req.headers.host;
  return `https://${host}`;
}

/* ===== Util ===== */
function safeEqual(a, b) {
  const ha = crypto.createHash("sha256").update(String(a)).digest();
  const hb = crypto.createHash("sha256").update(String(b)).digest();
  return crypto.timingSafeEqual(ha, hb);
}

module.exports = {
  PRODUCTS, SHIPPING, redis, newId, shortId, ID_RE,
  getOrder, saveOrder, addOrder, listOrders,
  PRODUCTS_SKUS: skus, parseSku, getStock, setStock, takeStock, releaseOrderStock, holdOrderStock, expireStale,
  pixPayload, crc16, safeEqual, notifyOwner, tg, siteUrl
};
