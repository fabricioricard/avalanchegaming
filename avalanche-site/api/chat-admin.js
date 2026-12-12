"use strict";
const S = require("../lib/store");
const C = require("../lib/chat");

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  const pass = process.env.ADMIN_PASSWORD;
  if (!pass || !S.safeEqual(req.headers["x-admin-password"] || "", pass)) return res.status(401).json({ error: "Senha incorreta" });
  try {
    if (req.method === "GET") {
      const q = req.query || {};
      if (q.replies) return res.status(200).json({ replies: await C.getReplies() });
      if (q.cid) {
        if (!C.CID_RE.test(String(q.cid))) return res.status(400).json({ error: "Conversa inválida" });
        const meta = await C.getMeta(q.cid); if (!meta) return res.status(404).json({ error: "Conversa não encontrada" });
        if (meta.unread) { meta.unread = 0; await C.saveMeta(meta); }
        return res.status(200).json({ meta, messages: await C.messages(q.cid) });
      }
      const ids = (await S.redis("ZREVRANGE", "chats", 0, 59)) || [], list = [];
      for (const id of ids) {
        const m = await C.getMeta(id); if (!m) continue;
        const last = (await S.redis("LRANGE", "chat:" + id, -1, -1)) || [];
        list.push({ cid: id, status: m.status, name: m.name, email: m.email, unread: m.unread, lastAt: m.lastAt, last: last[0] ? JSON.parse(last[0]).text.slice(0, 90) : "" });
      }
      return res.status(200).json({ chats: list });
    }
    if (req.method !== "POST") return res.status(405).json({ error: "Método não permitido" });
    const b = req.body || {};
    if (b.action === "replies") { const list = C.cleanReplies(b.replies); await S.redis("SET", "chat:replies", JSON.stringify(list)); return res.status(200).json({ ok: true }); }
    if (b.action === "resetreplies") { await S.redis("DEL", "chat:replies"); return res.status(200).json({ ok: true }); }
    if (!C.CID_RE.test(String(b.cid || ""))) return res.status(400).json({ error: "Conversa inválida" });
    const meta = await C.getMeta(b.cid); if (!meta) return res.status(404).json({ error: "Conversa não encontrada" });
    if (b.action === "reply") {
      const text = String(b.text || "").trim().slice(0, 1500); if (!text) return res.status(400).json({ error: "Escreva a resposta." });
      await C.push(b.cid, "agent", text); meta.status = "human"; meta.unread = 0; meta.lastAt = Date.now();
    } else if (b.action === "status") {
      if (!["ai", "human", "closed"].includes(b.status)) return res.status(400).json({ error: "Situação inválida" });
      meta.status = b.status; meta.lastAt = Date.now();
      if (b.status === "ai") { meta.misses = 0; await C.push(b.cid, "sys", "Você voltou ao atendimento automático."); }
      if (b.status === "closed") await C.push(b.cid, "sys", "Atendimento encerrado. Se precisar, é só escrever de novo.");
    } else return res.status(400).json({ error: "Ação inválida" });
    await C.saveMeta(meta);
    return res.status(200).json({ ok: true });
  } catch (e) { if (e.status) return res.status(e.status).json({ error: e.message }); console.error("chat-admin", e); return res.status(500).json({ error: "Erro interno" }); }
};
