"use strict";
const S = require("../lib/store");
const R = require("../lib/reviews");

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  try {
    if (req.method === "GET") {
      /* resumo de todos os produtos (para as estrelas na lista) */
      if (req.query.summary) {
        const out = {};
        for (const pid of Object.keys(S.PRODUCTS)) { const s = R.summarize(await R.list(pid)); out[pid] = { avg: s.avg, count: s.count }; }
        return res.status(200).json(out);
      }
      const pid = String(req.query.product || "");
      if (!S.PRODUCTS[pid]) return res.status(404).json({ error: "Produto inválido" });
      const rs = await R.list(pid);
      const out = { ...R.summarize(rs), reviews: rs.slice(0, 50).map(({ id, name, rating, text, createdAt }) => ({ id, name, rating, text, createdAt })) };
      if (req.query.order) {
        const e = await R.eligibility(pid, String(req.query.order));
        out.can = e.ok ? { ok: true, name: String(e.order.customer.name).split(/\s+/)[0] } : { ok: false, reason: e.reason };
      }
      return res.status(200).json(out);
    }

    if (req.method === "POST") {
      const b = req.body || {};
      const pid = String(b.product || "");
      const rating = Number(b.rating);
      const text = String(b.text || "").replace(/\s+/g, " ").trim().slice(0, 600);
      if (!Number.isInteger(rating) || rating < 1 || rating > 5) return res.status(400).json({ error: "Escolha de 1 a 5 estrelas." });
      if (text.length < 3) return res.status(400).json({ error: "Escreva um comentário curto sobre o produto." });

      const ip = (req.headers["x-forwarded-for"] || "").split(",")[0].trim() || "unknown";
      const n = Number(await S.redis("INCR", "rlr:" + ip));
      if (n === 1) await S.redis("EXPIRE", "rlr:" + ip, 600);
      if (n > 10) return res.status(429).json({ error: "Muitas tentativas. Aguarde alguns minutos." });

      const e = await R.eligibility(pid, String(b.order || ""));
      if (!e.ok) {
        const msg = {
          sem_pedido: "Só quem comprou pode avaliar.", outro_produto: "Esse pedido não tem este produto.",
          aguardando: "Você poderá avaliar quando o pedido for enviado.", ja_avaliou: "Você já avaliou este produto.", produto: "Produto inválido."
        }[e.reason];
        return res.status(403).json({ error: msg || "Não foi possível avaliar." });
      }
      /* trava contra envio duplo */
      const first = await S.redis("SET", "reviewed:" + e.order.id + ":" + pid, "1", "NX");
      if (!first) return res.status(403).json({ error: "Você já avaliou este produto." });
      const review = {
        id: S.newId().slice(0, 12), order: e.order.id, product: pid, rating, text,
        name: String(e.order.customer.name).split(/\s+/)[0].slice(0, 30), createdAt: Date.now()
      };
      await S.redis("HSET", R.key(pid), review.id, JSON.stringify(review));
      try { await S.notifyOwner(`⭐ Nova avaliação (${rating}/5) em ${S.PRODUCTS[pid].name}: "${text.slice(0, 200)}" — ${review.name}`); } catch (_) {}
      return res.status(200).json({ ok: true });
    }
    return res.status(405).json({ error: "Método não permitido" });
  } catch (err) {
    console.error("reviews", err);
    return res.status(500).json({ error: "Erro interno. Tente novamente." });
  }
};
