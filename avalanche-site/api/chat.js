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
      if (q.topics) return res.status(200).json({ topics: (await C.getReplies()).filter(r => r.title).map(r => ({ id: r.id, title: r.title })) });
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
      meta = { cid, status: "ai", createdAt: Date.now(), lastAt: Date.now(), misses: 0, unread: 0, email: user ? user.email : "", name: user ? user.name : "" };
    }
    if (user && !meta.email) { meta.email = user.email; meta.name = user.name; }

    const wantsHuman = b.action === "human";
    const replies = await C.getReplies();
    let topic = null;
    if (b.action === "topic") { topic = replies.find(r => r.id === String(b.id || "") && r.title); if (!topic) return res.status(400).json({ error: "Assunto inválido." }); }
    if (!text && !wantsHuman && !topic) return res.status(400).json({ error: "Escreva uma mensagem." });
    const userText = topic ? topic.title : text;
    if (userText) await C.push(cid, "user", userText);
    meta.lastAt = Date.now();
    let notify = null;
    const ctx = { logged: !!user, orders: await userOrders(user) };
    const toHuman = async (why, note) => { meta.status = "human"; notify = why; if (note) await C.push(cid, "sys", note); };

    if (wantsHuman) {
      if (meta.status !== "human") await toHuman("pediu atendente", "Chamamos um atendente. Em breve ele responde por aqui. Pode deixar sua mensagem.");
    } else if (meta.status === "human") {
      notify = "nova mensagem"; meta.unread += 1;
    } else {
      if (meta.status === "closed") meta.status = "ai";
      const hit = topic || C.match(userText, replies);
      if (hit) {
        meta.misses = 0;
        await C.push(cid, "ai", C.fill(hit.answer, ctx));
        if (hit.handoff) { await toHuman("assunto: " + (hit.title || hit.id), "Um atendente vai responder por aqui. Pode continuar escrevendo."); meta.unread += 1; }
      } else {
        meta.misses = (meta.misses || 0) + 1;
        if (meta.misses >= 2) {
          await C.push(cid, "ai", "Não consegui entender direito. Vou chamar um atendente para te ajudar.");
          await toHuman("não entendi", "Um atendente vai responder por aqui. Pode continuar escrevendo."); meta.unread += 1;
        } else await C.push(cid, "ai", "Não encontrei uma resposta pronta para isso. Escolha um dos assuntos abaixo ou escreva de outro jeito. Se preferir, clique em \"Falar com um atendente\".");
      }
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
