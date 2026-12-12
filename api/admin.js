"use strict";
const S = require("../lib/store");
const Mail = require("../lib/mail");
const R = require("../lib/reviews");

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

    if (req.method === "GET" && req.query.stock) return res.status(200).json({ stock: await S.getStock() });
    if (req.method === "POST" && (req.body || {}).action === "stock") {
      const { product, qty } = req.body;
      const n = Number(qty);
      if (!S.PRODUCTS[product] || !Number.isInteger(n) || n < 0) return res.status(400).json({ error: "Estoque inválido" });
      await S.setStock(product, n);
      return res.status(200).json({ stock: await S.getStock() });
    }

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
    console.error("admin", e);
    return res.status(500).json({ error: "Erro interno" });
  }
};
