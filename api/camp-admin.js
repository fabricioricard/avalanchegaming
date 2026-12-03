"use strict";
const S = require("../lib/store");
const C = require("../lib/camp");

const bad = (m, s = 400) => { const e = new Error(m); e.status = s; return e; };

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  const pass = process.env.ADMIN_PASSWORD;
  if (!pass) return res.status(500).json({ error: "ADMIN_PASSWORD não configurada" });
  if (!S.safeEqual(req.headers["x-admin-password"] || "", pass)) return res.status(401).json({ error: "Senha incorreta" });
  try {
    if (req.method === "GET") {
      const camps = await C.listCamps();
      const out = [];
      for (const c of camps) out.push({ ...c, teams: await C.listTeams(c.id) });
      return res.status(200).json({ camps: out, rules: await C.getRules(), elos: C.ELOS });
    }
    if (req.method !== "POST") return res.status(405).json({ error: "Método não permitido" });
    const b = req.body || {};
    const need = async () => { const c = await C.getCamp(String(b.camp || "")); if (!c) throw bad("Campeonato não encontrado.", 404); return c; };

    if (b.action === "save") {
      const old = b.camp && b.camp.id ? await C.getCamp(String(b.camp.id)) : null;
      if (b.camp && b.camp.id && !old) throw bad("Campeonato não encontrado.", 404);
      const c = C.sanitizeCamp(b.camp || {}, old);
      await C.saveCamp(c);
      return res.status(200).json({ ok: true, id: c.id });
    }
    if (b.action === "delete") {
      const c = await need();
      for (const t of await C.listTeams(c.id)) await C.releaseLocks(c.id, t);
      await S.redis("DEL", "camp:" + c.id + ":teams");
      await S.redis("DEL", "camp:" + c.id);
      await S.redis("SREM", "camps", c.id);
      return res.status(200).json({ ok: true });
    }
    if (b.action === "rules") {
      const text = String(b.text || "").replace(/\r/g, "").trim().slice(0, 8000);
      if (text.length < 20) throw bad("Escreva o regulamento.");
      await S.redis("SET", "camp:rules", text);
      return res.status(200).json({ ok: true });
    }
    if (b.action === "team") {                                           // aprovar / recusar / voltar para análise
      const c = await need();
      const t = await C.getTeam(c.id, String(b.team || "")); if (!t) throw bad("Time não encontrado.", 404);
      if (!["approved", "refused", "pending"].includes(b.status)) throw bad("Situação inválida.");
      if (c.bracket) throw bad("A chave já foi montada. Apague a chave para mudar os times.");
      if (b.status === "approved") {
        const teams = await C.listTeams(c.id);
        if (t.status !== "approved" && teams.filter(x => x.status === "approved").length >= c.slots) throw bad("Todas as vagas já estão preenchidas.");
      }
      if (b.status === "refused" && t.status !== "refused") await C.releaseLocks(c.id, t);   // libera nome e Riot IDs
      if (t.status === "refused" && b.status !== "refused") {
        for (const k of C.lockNames(c.id, t)) { if (!(await S.redis("SET", k, t.id, "NX"))) throw bad("Nome ou Riot ID já usado por outro time."); }
      }
      t.status = b.status; await C.saveTeam(c.id, t);
      return res.status(200).json({ ok: true });
    }
    if (b.action === "delteam") {
      const c = await need();
      const t = await C.getTeam(c.id, String(b.team || "")); if (!t) throw bad("Time não encontrado.", 404);
      if (c.bracket) throw bad("A chave já foi montada. Apague a chave primeiro.");
      if (t.status !== "refused") await C.releaseLocks(c.id, t);
      await S.redis("HDEL", "camp:" + c.id + ":teams", t.id);
      return res.status(200).json({ ok: true });
    }
    if (b.action === "bracket") {                                        // sortear ou montar na mão
      const c = await need();
      const teams = (await C.listTeams(c.id)).filter(t => t.status === "approved");
      if (c.bracket && !b.force) throw bad("Já existe uma chave. Confirme para refazer (os resultados serão apagados).");
      if (!C.isPow2(teams.length)) throw bad(`Você tem ${teams.length} time(s) aprovado(s). A chave precisa de 2, 4, 8 ou 16.`);
      let ids;
      if (b.mode === "manual") {
        ids = Array.isArray(b.order) ? b.order.map(String) : [];
        const ok = ids.length === teams.length && new Set(ids).size === ids.length && ids.every(i => teams.some(t => t.id === i));
        if (!ok) throw bad("Ordem dos times inválida.");
      } else {
        ids = teams.map(t => t.id);
        for (let i = ids.length - 1; i > 0; i--) { const j = require("crypto").randomInt(i + 1); [ids[i], ids[j]] = [ids[j], ids[i]]; }
      }
      c.bracket = C.buildBracket(ids); c.result = null; c.status = "running"; c.updatedAt = Date.now();
      await C.saveCamp(c);
      return res.status(200).json({ ok: true });
    }
    if (b.action === "clearbracket") {
      const c = await need();
      c.bracket = null; c.result = null; if (c.status === "running" || c.status === "finished") c.status = "closed";
      await C.saveCamp(c);
      return res.status(200).json({ ok: true });
    }
    if (b.action === "score") {
      const c = await need();
      const clear = b.sa === null || b.sa === "" || b.sa === undefined;
      C.setScore(c, String(b.match || ""), clear ? null : Number(b.sa), clear ? null : Number(b.sb));
      c.result = c.status === "finished" ? C.computeResult(c, await C.listTeams(c.id)) : null;
      await C.saveCamp(c);
      return res.status(200).json({ ok: true, status: c.status });
    }
    if (b.action === "code") {
      const c = await need();
      const m = c.bracket && C.findMatch(c.bracket, String(b.match || "")); if (!m) throw bad("Partida não encontrada.", 404);
      m.code = C.clean(b.code, 120); await C.saveCamp(c);
      return res.status(200).json({ ok: true });
    }
    throw bad("Ação inválida");
  } catch (err) {
    if (err.status) return res.status(err.status).json({ error: err.message });
    console.error("camp-admin", err);
    return res.status(500).json({ error: "Erro interno" });
  }
};
