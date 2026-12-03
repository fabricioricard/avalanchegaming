"use strict";
/* Campeonatos: dados no Redis + regras de chaveamento, resultados e ranking.
   Chaves:  camps (SET de ids) · camp:<id> (JSON do campeonato, com chave e resultado)
            camp:<id>:teams (HASH id→JSON do time) · camp:rules (texto do regulamento)
            camp:lock:<id>:... (travas contra nome de time / Riot ID repetidos)            */
const crypto = require("crypto");
const S = require("./store");

const ELOS = ["Sem rank", "Ferro", "Bronze", "Prata", "Ouro", "Platina", "Esmeralda", "Diamante", "Mestre", "Grão-Mestre", "Desafiante"];
const RIOT_RE = /^[^#\s][^#]{2,15}#[A-Za-z0-9]{3,5}$/;           // Nome#TAG
const POINTS = { champion: 10, runnerUp: 6, semi: 3 };
const CODE_ALPHA = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

const DEFAULT_RULES = `1. FORMATO
Campeonato de League of Legends 5v5, mapa Summoner's Rift, com 4 times e eliminação simples. As semifinais são em melhor de 1 (MD1) e a final em melhor de 3 (MD3).

2. INSCRIÇÃO
Cada time tem 5 titulares e, se quiser, 1 reserva. O capitão preenche o formulário com o Riot ID (Nome#TAG) e o elo de cada jogador. A inscrição só vale depois de confirmada pelo organizador. As vagas são preenchidas por ordem de confirmação.

3. JOGADORES
Cada jogador só pode estar em um time por campeonato. É proibido usar conta de outra pessoa ou conta comprada. O organizador pode pedir para ver o perfil de qualquer jogador.

4. PARTIDAS
Os horários são combinados pelo organizador. Cada time deve estar com os 5 jogadores no lobby até 15 minutos após o horário marcado; passado esse prazo, o time ausente perde a partida (W.O.). O código do torneio de cada partida aparece na página, na área "Meu time", só para os dois times que vão jogar.

5. CONDUTA
Respeito acima de tudo. Ofensas, trapaça, uso de programas externos ou combinação de resultado desclassificam o time.

6. PREMIAÇÃO
O time campeão ganha um mousepad Avalanche Gaming para cada jogador. A premiação é entregue pelos Correios, com frete por nossa conta.

7. DISPOSIÇÕES GERAIS
O organizador resolve os casos não previstos. As regras podem ser ajustadas antes do início do campeonato, e os times serão avisados.

Campeonato independente, sem afiliação com a Riot Games.`;

/* ---------- util ---------- */
const norm = s => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
const clean = (s, n) => String(s == null ? "" : s).replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, n);
const rid = n => crypto.randomBytes(n).toString("hex");
const newCode = () => { let c = ""; const b = crypto.randomBytes(8); for (let i = 0; i < 8; i++) c += CODE_ALPHA[b[i] % CODE_ALPHA.length]; return c; };
const teamKey = t => norm(t.name) + "#" + norm(t.tag);
const isPow2 = n => n >= 2 && (n & (n - 1)) === 0;
const digits = s => String(s || "").replace(/\D/g, "");

/* ---------- acesso ao Redis ---------- */
const kCamp = id => "camp:" + id, kTeams = id => "camp:" + id + ":teams";
async function getCamp(id) { const v = await S.redis("GET", kCamp(id)); return v ? JSON.parse(v) : null; }
async function saveCamp(c) { await S.redis("SET", kCamp(c.id), JSON.stringify(c)); await S.redis("SADD", "camps", c.id); }
async function listCamps() {
  const ids = (await S.redis("SMEMBERS", "camps")) || [];
  const out = [];
  for (const id of ids) { const c = await getCamp(id); if (c) out.push(c); }
  return out.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
}
async function listTeams(id) {
  const flat = (await S.redis("HGETALL", kTeams(id))) || [];
  const out = [];
  for (let i = 1; i < flat.length; i += 2) { try { out.push(JSON.parse(flat[i])); } catch (_) {} }
  return out.sort((a, b) => a.createdAt - b.createdAt);
}
async function getTeam(cid, tid) { const v = await S.redis("HGET", kTeams(cid), tid); return v ? JSON.parse(v) : null; }
async function saveTeam(cid, t) { await S.redis("HSET", kTeams(cid), t.id, JSON.stringify(t)); }
async function getRules() { return (await S.redis("GET", "camp:rules")) || DEFAULT_RULES; }

const lockNames = (cid, t) => ["camp:lock:" + cid + ":name:" + teamKey(t), ...t.players.map(p => "camp:lock:" + cid + ":rid:" + norm(p.riotId))];
async function releaseLocks(cid, t) { for (const k of lockNames(cid, t)) await S.redis("DEL", k); }

/* ---------- campeonato: campos editáveis ---------- */
const STATUS = ["open", "closed", "running", "finished"];
function sanitizeCamp(b, old) {
  const c = old ? { ...old } : { id: rid(5), createdAt: Date.now(), status: "open", bracket: null, result: null };
  const err = m => { const e = new Error(m); e.status = 400; throw e; };
  const name = clean(b.name, 80); if (name.length < 3) err("Dê um nome ao campeonato.");
  c.name = name;
  c.game = clean(b.game || "League of Legends", 40);
  c.format = clean(b.format || "5v5", 20);
  c.map = clean(b.map || "Summoner's Rift", 40);
  const slots = Number(b.slots); if (!isPow2(slots) || slots > 16) err("As vagas devem ser 2, 4, 8 ou 16 times.");
  if (old && old.bracket && slots !== old.slots) err("A chave já foi montada: não dá para mudar as vagas.");
  c.slots = slots;
  const fee = Number(b.entryFee || 0); if (!(fee >= 0 && fee < 10000)) err("Valor de inscrição inválido.");
  c.entryFee = Math.round(fee * 100) / 100;           // reservado para cobrança por Pix no futuro (hoje sempre 0)
  c.prize = clean(b.prize, 300);
  c.date = /^\d{4}-\d{2}-\d{2}$/.test(String(b.date || "")) ? b.date : "";
  c.time = /^\d{2}:\d{2}$/.test(String(b.time || "")) ? b.time : "";
  c.location = clean(b.location, 160);
  c.description = clean(b.description, 600);
  if (b.status !== undefined) { if (!STATUS.includes(b.status)) err("Situação inválida."); if (old && old.bracket && (b.status === "open")) err("Com a chave montada, as inscrições não podem ser reabertas."); c.status = b.status; }
  c.updatedAt = Date.now();
  return c;
}

/* ---------- chave (eliminação simples) ---------- */
const boFor = (round, rounds) => (round === rounds ? 3 : 1);   // final MD3, as demais MD1
const need = bo => Math.ceil(bo / 2);
function roundName(round, rounds) {
  const left = rounds - round;
  return left === 0 ? "Final" : left === 1 ? "Semifinal" : left === 2 ? "Quartas de final" : "Oitavas de final";
}
function buildBracket(teamIds) {
  const n = teamIds.length, rounds = Math.log2(n), matches = [];
  for (let r = 1; r <= rounds; r++) {
    for (let i = 0; i < n / 2 ** r; i++) {
      matches.push({ id: `r${r}m${i + 1}`, round: r, idx: i, name: roundName(r, rounds), bo: boFor(r, rounds), a: null, b: null, sa: null, sb: null, winner: null, code: "" });
    }
  }
  for (let i = 0; i < n / 2; i++) { const m = matches.find(x => x.round === 1 && x.idx === i); m.a = teamIds[i * 2]; m.b = teamIds[i * 2 + 1]; }
  return { rounds, matches };
}
const findMatch = (br, id) => br.matches.find(m => m.id === id);
const nextOf = (br, m) => m.round < br.rounds ? { m: br.matches.find(x => x.round === m.round + 1 && x.idx === Math.floor(m.idx / 2)), slot: m.idx % 2 === 0 ? "a" : "b" } : null;
const loserOf = m => m.winner ? (m.winner === m.a ? m.b : m.a) : null;

/* grava o placar, calcula o vencedor e avança o time. Lança erro (status 400) se algo não fizer sentido */
function setScore(camp, matchId, sa, sb) {
  const err = m => { const e = new Error(m); e.status = 400; throw e; };
  const br = camp.bracket; if (!br) err("A chave ainda não foi montada.");
  const m = findMatch(br, matchId); if (!m) err("Partida não encontrada.");
  if (!m.a || !m.b) err("Esta partida ainda não tem os dois times.");
  const clear = sa === null && sb === null;
  let winner = null;
  if (!clear) {
    sa = Number(sa); sb = Number(sb);
    const n = need(m.bo);
    if (![sa, sb].every(v => Number.isInteger(v) && v >= 0 && v <= n)) err(`Placar inválido. Em MD${m.bo}, cada time vai de 0 a ${n}.`);
    if (sa === n && sb === n) err("Os dois times não podem vencer a série.");
    winner = sa === n ? m.a : sb === n ? m.b : null;
  }
  const nx = nextOf(br, m);
  if (nx && m.winner !== winner) {
    if (nx.m.sa !== null || nx.m.sb !== null) err("A próxima partida já tem placar. Limpe o resultado dela antes de mudar este.");
  }
  m.sa = clear ? null : sa; m.sb = clear ? null : sb; m.winner = winner;
  if (nx && nx.m[nx.slot] !== winner) { nx.m[nx.slot] = winner; nx.m.winner = null; nx.m.sa = null; nx.m.sb = null; }
  const final = br.matches.find(x => x.round === br.rounds);
  if (final.winner) { camp.status = "finished"; } else if (camp.status === "finished") { camp.status = "running"; camp.result = null; }
  return camp;
}

/* classificação final: campeão, vice e semifinalistas (3 pts) — guarda uma cópia dos dados dos times */
function computeResult(camp, teams) {
  const br = camp.bracket; if (!br) return null;
  const final = br.matches.find(x => x.round === br.rounds); if (!final || !final.winner) return null;
  const byId = Object.fromEntries(teams.map(t => [t.id, t]));
  const snap = (id, place, pts) => { const t = byId[id]; if (!t) return null; return { teamKey: teamKey(t), name: t.name, tag: t.tag, place, pts, players: t.players.map(p => ({ riotId: p.riotId })) }; };
  const out = [snap(final.winner, "champion", POINTS.champion), snap(loserOf(final), "runnerUp", POINTS.runnerUp)];
  if (br.rounds >= 2) for (const m of br.matches.filter(x => x.round === br.rounds - 1)) out.push(snap(loserOf(m), "semi", POINTS.semi));
  return out.filter(Boolean);
}

/* ranking acumulado de todas as edições encerradas */
function buildRanking(camps) {
  const teams = {}, players = {};
  for (const c of camps) {
    if (c.status !== "finished" || !c.result) continue;
    for (const p of c.result) {
      const t = teams[p.teamKey] || (teams[p.teamKey] = { name: p.name, tag: p.tag, pts: 0, titles: 0, runnerUps: 0, editions: 0 });
      t.name = p.name; t.tag = p.tag; t.pts += p.pts; t.editions++;
      if (p.place === "champion") t.titles++; if (p.place === "runnerUp") t.runnerUps++;
      for (const pl of p.players) {
        const k = norm(pl.riotId);
        const q = players[k] || (players[k] = { riotId: pl.riotId, pts: 0, titles: 0, runnerUps: 0, editions: 0 });
        q.riotId = pl.riotId; q.pts += p.pts; q.editions++;
        if (p.place === "champion") q.titles++; if (p.place === "runnerUp") q.runnerUps++;
      }
    }
  }
  const sort = (a, b) => b.pts - a.pts || b.titles - a.titles || b.runnerUps - a.runnerUps || String(a.name || a.riotId).localeCompare(String(b.name || b.riotId));
  return { teams: Object.values(teams).sort(sort), players: Object.values(players).sort(sort) };
}

/* ---------- inscrição ---------- */
function validateRegistration(b) {
  const err = m => { const e = new Error(m); e.status = 400; throw e; };
  const name = clean(b.teamName, 30), tag = clean(b.teamTag, 5).toUpperCase();
  if (name.length < 3) err("O nome do time precisa ter ao menos 3 letras.");
  if (!/^[A-Z0-9]{2,5}$/.test(tag)) err("A tag do time deve ter de 2 a 5 letras ou números.");
  const cap = b.captain || {};
  const captain = { name: clean(cap.name, 60), whatsapp: digits(cap.whatsapp).replace(/^55(?=\d{10,11}$)/, ""), email: clean(cap.email, 100).toLowerCase() };
  if (captain.name.length < 3) err("Informe o nome do capitão.");
  if (!/^\d{10,11}$/.test(captain.whatsapp)) err("WhatsApp inválido. Use DDD + número.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(captain.email)) err("E-mail inválido.");
  const list = Array.isArray(b.players) ? b.players : [];
  if (list.length < 5 || list.length > 6) err("Informe 5 titulares e, se quiser, 1 reserva.");
  const players = list.map((p, i) => {
    const riotId = clean(p && p.riotId, 22), elo = clean(p && p.elo, 20);
    const label = i < 5 ? `Titular ${i + 1}` : "Reserva";
    if (!RIOT_RE.test(riotId)) err(`${label}: Riot ID inválido. Use o formato Nome#TAG.`);
    if (!ELOS.includes(elo)) err(`${label}: escolha o elo.`);
    return { riotId, elo, sub: i >= 5 };
  });
  const seen = new Set();
  for (const p of players) { const k = norm(p.riotId); if (seen.has(k)) err(`O Riot ID ${p.riotId} aparece duas vezes no time.`); seen.add(k); }
  if (b.accept !== true) err("Aceite o regulamento para inscrever o time.");
  return { name, tag, captain, players };
}

/* ---------- visões públicas (sem contato nem códigos) ---------- */
const publicTeam = t => ({ id: t.id, name: t.name, tag: t.tag, players: t.players.map(p => ({ riotId: p.riotId, elo: p.elo, sub: !!p.sub })) });
function publicCamp(c, teams) {
  const approved = teams.filter(t => t.status === "approved");
  const o = {
    id: c.id, name: c.name, game: c.game, format: c.format, map: c.map, slots: c.slots, entryFee: c.entryFee, prize: c.prize,
    date: c.date, time: c.time, location: c.location, description: c.description, status: c.status,
    approved: approved.length, pending: teams.filter(t => t.status === "pending").length,
    slotsLeft: Math.max(0, c.slots - approved.length), teams: approved.map(publicTeam), result: c.result || null, bracket: null
  };
  if (c.bracket) o.bracket = { rounds: c.bracket.rounds, matches: c.bracket.matches.map(({ code, ...m }) => ({ ...m, hasCode: !!code })) };
  return o;
}

module.exports = {
  ELOS, POINTS, DEFAULT_RULES, RIOT_RE, norm, clean, rid, newCode, teamKey, isPow2,
  getCamp, saveCamp, listCamps, listTeams, getTeam, saveTeam, getRules, lockNames, releaseLocks,
  sanitizeCamp, buildBracket, findMatch, setScore, computeResult, buildRanking, validateRegistration, publicTeam, publicCamp, loserOf
};
