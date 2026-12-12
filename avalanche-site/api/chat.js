"use strict";
const crypto = require("crypto");
const S = require("../lib/store");
const A = require("../lib/auth");
const C = require("../lib/chat");

const ip = req => (req.headers["x-forwarded-for"] || "").split(",")[0].trim() || "unknown";
async function limited(key, max, secs) { const n = Number(await S.redis("INCR", key)); if (n === 1) await S.redis("EXPIRE", key, secs); return n > max; }
const view = (m, pub) => pub.map(x => ({ n: x.n, from: x.from, text: x.text, at: x.at }));

async function userOrders(user) {
  if (!user) return [];
  const ids = (await S.redis("LRANGE", "uorders:" + user.email, 0, 4)) || [], out = [];
  for (const id of ids) { const o = await S.getOrder(id); if (o) out.push(o); }
  return out;
}

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  try {
    if (req.method === "GET") {                       // atualização das mensagens (o navegador consulta a cada poucos segundos)
      const q = req.query || {}, cid = String(q.cid || "");
      if (!C.CID_RE.test(cid)) return res.status(200).json({ messages: [], status: "ai" });
      const meta = await C.getMeta(cid);
      if (!meta) return res.status(200).json({ messages: [], status: "ai" });
      const msgs = await C.messages(cid, Math.max(0, Number(q.after) + 1 || 0));
      return res.status(200).json({ messages: view(meta, msgs), status: meta.status });
    }
    if (req.method !== "POST") return res.status(405).json({ error: "Método não permitido" });
    const b = req.body || {};
    if (await limited("rlch:" + ip(req), 40, 600)) return res.status(429).json({ error: "Muitas mensagens. Aguarde alguns minutos." });
    const text = String(b.text || "").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, 500);
    const user = await A.userFrom(req);
    let cid = String(b.cid || "");
    let meta = C.CID_RE.test(cid) ? await C.getMeta(cid) : null;
    if (!meta) {
      cid = crypto.randomBytes(12).toString("hex");
      meta = { cid, status: "ai", createdAt: Date.now(), lastAt: Date.now(), aiCount: 0, unread: 0, email: user ? user.email : "", name: user ? user.name : "" };
    }
    if (user && !meta.email) { meta.email = user.email; meta.name = user.name; }

    const wantsHuman = b.action === "human";
    if (!text && !wantsHuman) return res.status(400).json({ error: "Escreva uma mensagem." });
    if (text) await C.push(cid, "user", text);
    meta.lastAt = Date.now();
    let notify = null;

    if (wantsHuman || meta.status === "human") {
      if (meta.status !== "human") { meta.status = "human"; notify = "pediu atendente"; await C.push(cid, "sys", "Chamamos um atendente. Em breve ele responde por aqui. Pode deixar sua mensagem."); }
      else notify = "nova mensagem";
      meta.unread += text ? 1 : 0;
    } else if (meta.status === "closed") {
      meta.status = "ai";
    }
    if (meta.status === "ai" && text) {
      if (meta.aiCount >= 20) {
        meta.status = "human"; notify = "limite da IA";
        await C.push(cid, "sys", "Vou chamar um atendente para continuar com você.");
      } else {
        const hist = (await C.messages(cid)).filter(m => m.from !== "sys");
        let reply = await C.aiReply(hist, await userOrders(user));
        meta.aiCount++;
        if (reply.startsWith(C.HANDOFF)) {
          reply = reply.slice(C.HANDOFF.length).trim() || "Vou chamar um atendente para te ajudar.";
          meta.status = "human"; notify = "IA não resolveu";
          await C.push(cid, "ai", reply);
          await C.push(cid, "sys", "Um atendente vai responder por aqui. Pode continuar escrevendo.");
        } else await C.push(cid, "ai", reply);
      }
      if (meta.status === "human") meta.unread += 1;
    }
    await C.saveMeta(meta);
    if (notify) {
      try { await S.notifyOwner(`💬 Atendimento (${notify}): ${meta.name || "visitante"}${meta.email ? " <" + meta.email + ">" : ""}\n"${text.slice(0, 200)}"\n${S.siteUrl(req)}/atendimento-admin`); } catch (_) {}
    }
    const all = await C.messages(cid, Math.max(0, Number(b.after) + 1 || 0));
    return res.status(200).json({ cid, status: meta.status, messages: view(meta, all) });
  } catch (e) {
    console.error("chat", e);
    return res.status(500).json({ error: "Erro interno" });
  }
};
