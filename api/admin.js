"use strict";
const S = require("../lib/store");
const Mail = require("../lib/mail");
const R = require("../lib/reviews");
const N = require("../lib/news");
const P = require("../lib/promo");
const A = require("../lib/auth");
const crypto = require("crypto");

const TRACKING_RE = /^[A-Z]{2}\d{9}[A-Z]{2}$/; // padrão dos Correios, ex.: AA123456789BR

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  const pass = process.env.ADMIN_PASSWORD;
  if (!pass) return res.status(500).json({ error: "ADMIN_PASSWORD não configurada" });
  if (!S.safeEqual(req.headers["x-admin-password"] || "", pass)) {
    return res.status(401).json({ error: "Senha incorreta" });
  }

  try {
    if (req.method === "GET" && req.query.reviews) {
      const all = [];
      for (const pid of Object.keys(S.PRODUCTS)) for (const v of await R.list(pid)) all.push({ ...v, productName: S.PRODUCTS[pid].name });
      return res.status(200).json({ reviews: all.sort((a, b) => b.createdAt - a.createdAt) });
    }
    if (req.method === "POST" && (req.body || {}).action === "delreview") {
      const { product, rid } = req.body;
      if (!S.PRODUCTS[product] || !/^[0-9a-f]{12}$/.test(String(rid))) return res.status(400).json({ error: "Avaliação inválida" });
      await S.redis("HDEL", R.key(product), rid);
      return res.status(200).json({ ok: true });
    }

    /* ===== Newsletter ===== */
    const hobj = a => { const o = {}; for (let i = 0; i < (a || []).length; i += 2) o[a[i]] = a[i + 1]; return o; };
    const optIns = async () => {
      const out = [];
      for (const k of (await S.redis("KEYS", "user:*")) || []) { try { const u = JSON.parse(await S.redis("GET", k)); if (u && u.marketing && u.email) out.push(u.email); } catch (e) {} }
      return out;
    };
    if (req.method === "GET" && req.query.news) {
      const campaigns = [];
      for (const id of (await S.redis("ZREVRANGE", "news:all", 0, 19)) || []) { const h = hobj(await S.redis("HGETALL", "news:" + id)); if (h.id) campaigns.push(h); }
      return res.status(200).json({ configured: N.configured(), from: process.env.MAIL_FROM || "", recipients: (await optIns()).length, campaigns });
    }
    if (req.method === "POST" && String((req.body || {}).action || "").startsWith("news-")) {
      const b = req.body, act = b.action, base = S.siteUrl(req);
      const subject = String(b.subject || "").replace(/[\r\n]+/g, " ").trim().slice(0, 150), text = String(b.body || "").slice(0, 8000);
      if (act === "news-test" || act === "news-start") {
        if (subject.length < 3) return res.status(400).json({ error: "Escreva o assunto." });
        if (text.trim().length < 10) return res.status(400).json({ error: "Escreva o texto do e-mail." });
      }
      if (act === "news-preview") return res.status(200).json({ html: N.build(subject || "Assunto do e-mail", text, base + "/api/conta?unsub=exemplo", base).html });
      if (act === "news-test") {
        const to = String(b.to || "").trim().toLowerCase();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) return res.status(400).json({ error: "E-mail de teste inválido." });
        const r = await N.sendMany([to], "[TESTE] " + subject, text, base, subject);
        return res.status(r.sent ? 200 : 502).json(r.sent ? { ok: true } : { error: "O Resend recusou o envio (código " + (r.status || "?") + "). Confira o domínio verificado e o MAIL_FROM." });
      }
      if (act === "news-start") {
        const to = await optIns();
        if (!to.length) return res.status(400).json({ error: "Ninguém aceitou receber novidades ainda." });
        const id = crypto.randomBytes(4).toString("hex");
        await S.redis("HSET", "news:" + id, "id", id, "subject", subject, "body", text, "createdAt", Date.now(), "total", to.length, "cursor", 0, "sent", 0, "failed", 0, "skipped", 0);
        for (let i = 0; i < to.length; i += 200) await S.redis("RPUSH", "news:" + id + ":to", ...to.slice(i, i + 200));
        await S.redis("ZADD", "news:all", Date.now(), id);
        return res.status(200).json({ id, total: to.length });
      }
      if (act === "news-send") {
        const id = String(b.id || ""); if (!/^[0-9a-f]{8}$/.test(id)) return res.status(400).json({ error: "Envio inválido." });
        const h = hobj(await S.redis("HGETALL", "news:" + id)); if (!h.id) return res.status(404).json({ error: "Envio não encontrado." });
        const total = Number(h.total), cursor = Number(h.cursor);
        if (cursor < total) {
          const chunk = (await S.redis("LRANGE", "news:" + id + ":to", cursor, cursor + 49)) || [];
          await S.redis("HINCRBY", "news:" + id, "cursor", chunk.length);          // avança antes de enviar: nunca manda duas vezes
          const ok = [];
          for (const em of chunk) { const u = await A.getUser(em); if (u && u.marketing) ok.push(em); }
          const r = await N.sendMany(ok, h.subject, h.body, base);
          await S.redis("HINCRBY", "news:" + id, "sent", r.sent); await S.redis("HINCRBY", "news:" + id, "failed", r.failed);
          await S.redis("HINCRBY", "news:" + id, "skipped", chunk.length - ok.length);
          if (r.failed && r.status) return res.status(502).json({ error: "O Resend recusou o envio (código " + r.status + "). Confira o domínio verificado e o MAIL_FROM.", ...hobj(await S.redis("HGETALL", "news:" + id)) });
        }
        const n = hobj(await S.redis("HGETALL", "news:" + id)); delete n.body;
        return res.status(200).json({ ...n, done: Number(n.cursor) >= Number(n.total) });
      }
      return res.status(400).json({ error: "Ação inválida" });
    }

    if (req.method === "GET" && req.query.stock) return res.status(200).json({ stock: await S.getStock() });
    if (req.method === "POST" && (req.body || {}).action === "stock") {
      const { product, qty } = req.body;
      const n = Number(qty);
      const k = S.parseSku(product);   // "dragao" ou "regata:M"
      if (!k || !Number.isInteger(n) || n < 0) return res.status(400).json({ error: "Estoque inválido" });
      const sumOf = st => Object.entries(st).filter(([sk]) => sk === k.id || sk.startsWith(k.id + ":")).reduce((t, [, v]) => t + (Number(v) || 0), 0);
      const before = sumOf(await S.getStock());
      await S.setStock(k.sku, n);
      let notified = 0;
      if (before === 0 && sumOf(await S.getStock()) > 0) notified = await P.waitNotify(k.id, S.siteUrl(req));
      return res.status(200).json({ stock: await S.getStock(), notified });
    }

    /* cupons e lista de espera */
    if (req.method === "GET" && req.query.coupons) {
      const wait = {}; for (const id of Object.keys(S.PRODUCTS)) wait[id] = await P.waitCount(id);
      return res.status(200).json({ coupons: await P.listCoupons(), wait });
    }
    if (req.method === "POST" && (req.body || {}).action === "coupon-save") return res.status(200).json({ coupon: await P.saveCoupon(req.body) });
    if (req.method === "POST" && (req.body || {}).action === "coupon-del") { await P.delCoupon(req.body.code); return res.status(200).json({ ok: true }); }

    if (req.method === "GET") {
      const orders = await S.listOrders();
      return res.status(200).json({ orders });
    }

    if (req.method === "POST") {
      const { id, action } = req.body || {};
      const o = await S.getOrder(id);
      if (!o) return res.status(404).json({ error: "Pedido não encontrado" });

      let mail = null;
      if (action === "confirm") {
        if (!["pending", "cancelled"].includes(o.status)) return res.status(400).json({ error: "Esse pedido já foi confirmado." });
        if (o.status === "cancelled") await S.holdOrderStock(o);
        o.status = "paid";
        o.paidAt = Date.now();
        mail = "paid";
      } else if (action === "cancel") {
        if (o.status !== "pending") return res.status(400).json({ error: "Só pedidos aguardando pagamento podem ser cancelados." });
        o.status = "cancelled";
        await S.releaseOrderStock(o);
      } else if (action === "ship") {
        if (!["paid", "shipped"].includes(o.status)) return res.status(400).json({ error: "Confirme o pagamento antes de enviar." });
        const code = String((req.body || {}).tracking || "").trim().toUpperCase();
        if (!/^[A-Z0-9-]{6,40}$/.test(code)) return res.status(400).json({ error: "Código inválido. Use só letras, números e hífen." });
        o.tracking = code;
        if (o.status === "paid") { o.status = "shipped"; o.shippedAt = Date.now(); mail = "shipped"; }
      } else if (action === "deliver") {
        if (o.status !== "shipped") return res.status(400).json({ error: "O pedido precisa estar enviado." });
        o.status = "delivered";
        o.deliveredAt = Date.now();
        mail = "delivered";
      } else {
        return res.status(400).json({ error: "Ação inválida" });
      }
      await S.saveOrder(o);
      if (mail) await Mail.orderMail(o, mail, S.siteUrl(req));
      return res.status(200).json({ order: o });
    }

    return res.status(405).json({ error: "Método não permitido" });
  } catch (e) {
    if (e && e.status === 400) return res.status(400).json({ error: e.message });
    console.error("admin", e);
    return res.status(500).json({ error: "Erro interno" });
  }
};
