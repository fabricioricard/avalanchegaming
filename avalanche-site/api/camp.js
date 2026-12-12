"use strict";
const S = require("../lib/store");
const C = require("../lib/camp");

const ip = req => (req.headers["x-forwarded-for"] || "").split(",")[0].trim() || "unknown";
async function limit(key, max, secs) {
  const n = Number(await S.redis("INCR", key));
  if (n === 1) await S.redis("EXPIRE", key, secs);
  return n > max;
}

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  try {
    if (req.method === "GET") {
      const camps = await C.listCamps();
      const out = [];
      for (const c of camps) out.push(C.publicCamp(c, await C.listTeams(c.id)));
      return res.status(200).json({ camps: out, rules: await C.getRules(), ranking: C.buildRanking(camps), elos: C.ELOS });
    }
    if (req.method !== "POST") return res.status(405).json({ error: "Método não permitido" });
    const b = req.body || {};

    /* ---- inscrição do time ---- */
    if (b.action === "register") {
      if (b.website) return res.status(200).json({ ok: true });             // isca para robôs
      if (await limit("rlc:" + ip(req), 6, 3600)) return res.status(429).json({ error: "Muitas tentativas. Aguarde um pouco." });
      const camp = await C.getCamp(String(b.camp || ""));
      if (!camp) return res.status(404).json({ error: "Campeonato não encontrado." });
      if (camp.status !== "open") return res.status(409).json({ error: "As inscrições deste campeonato estão encerradas." });
      const v = C.validateRegistration(b);
      const teams = await C.listTeams(camp.id);
      const approved = teams.filter(t => t.status === "approved").length;
      if (approved >= camp.slots) return res.status(409).json({ error: "Vagas esgotadas." });
      if (teams.filter(t => t.status === "pending").length >= camp.slots * 3) return res.status(409).json({ error: "Muitas inscrições em análise. Tente novamente mais tarde." });

      const team = { id: C.rid(5), ...v, status: "pending", accessCode: C.newCode(), createdAt: Date.now(), campId: camp.id, entryFee: camp.entryFee || 0 };
      const taken = [];
      for (const k of C.lockNames(camp.id, team)) {
        const ok = await S.redis("SET", k, team.id, "NX");
        if (!ok) {
          for (const t of taken) await S.redis("DEL", t);
          const isName = k.includes(":name:");
          return res.status(409).json({ error: isName ? "Já existe um time com esse nome e tag neste campeonato." : "Um dos Riot IDs já está inscrito em outro time deste campeonato." });
        }
        taken.push(k);
      }
      await C.saveTeam(camp.id, team);
      try { await S.notifyOwner(`🏆 Nova inscrição no campeonato "${camp.name}": ${team.name} [${team.tag}] — capitão ${team.captain.name}. Aprove em /campeonato-admin`); } catch (_) {}
      return res.status(200).json({ ok: true, teamId: team.id, accessCode: team.accessCode });
    }

    /* ---- "meu time": situação e códigos de partida, só com o código do time ---- */
    if (b.action === "myteam") {
      if (await limit("rlm:" + ip(req), 30, 600)) return res.status(429).json({ error: "Muitas tentativas. Aguarde alguns minutos." });
      const camp = await C.getCamp(String(b.camp || ""));
      const code = String(b.code || "").trim().toUpperCase();
      if (!camp || code.length !== 8) return res.status(404).json({ error: "Código não encontrado." });
      const teams = await C.listTeams(camp.id);
      const team = teams.find(t => S.safeEqual(t.accessCode, code));
      if (!team) return res.status(404).json({ error: "Código não encontrado." });
      const byId = Object.fromEntries(teams.map(t => [t.id, t]));
      const matches = (camp.bracket ? camp.bracket.matches : []).filter(m => m.a === team.id || m.b === team.id).map(m => {
        const oppId = m.a === team.id ? m.b : m.a;
        return { id: m.id, name: m.name, bo: m.bo, opponent: oppId && byId[oppId] ? `${byId[oppId].name} [${byId[oppId].tag}]` : null, sa: m.sa, sb: m.sb, mine: m.a === team.id ? "a" : "b", winner: m.winner, code: m.code || "" };
      });
      return res.status(200).json({ team: { name: team.name, tag: team.tag, status: team.status }, camp: camp.name, matches });
    }
    return res.status(400).json({ error: "Ação inválida" });
  } catch (err) {
    if (err.status) return res.status(err.status).json({ error: err.message });
    console.error("camp", err);
    return res.status(500).json({ error: "Erro interno" });
  }
};
