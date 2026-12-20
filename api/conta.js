"use strict";
const S = require("../lib/store");
const A = require("../lib/auth");
const N = require("../lib/news");

const digits = s => String(s || "").replace(/\D/g, "");
const str = (s, n) => String(s == null ? "" : s).replace(/[\u0000-\u001f]/g, " ").trim().slice(0, n);
const bad = (m, c = 400) => Object.assign(new Error(m), { status: c });
const ip = req => (req.headers["x-forwarded-for"] || "").split(",")[0].trim() || "unknown";
async function limited(key, max, secs) { const n = Number(await S.redis("INCR", key)); if (n === 1) await S.redis("EXPIRE", key, secs); return n > max; }

const publicUser = u => ({ name: u.name, email: u.email, phone: u.phone || "", address: u.address || null, marketing: !!u.marketing });
function cleanAddress(a) {
  a = a || {};
  const o = { cep: digits(a.cep), street: str(a.street, 100), number: str(a.number, 20), complement: str(a.complement, 60), district: str(a.district, 100), city: str(a.city, 100), state: str(a.state, 2).toUpperCase() };
  if (!o.cep && !o.street) return null;
  if (o.cep.length !== 8 || !o.street || !o.number || !o.district || !o.city || !/^[A-Z]{2}$/.test(o.state)) throw bad("Endereço incompleto.");
  return o;
}
async function ordersOf(email) {
  const ids = (await S.redis("LRANGE", "uorders:" + email, 0, 49)) || [];
  const out = [];
  for (const id of ids) { const o = await S.getOrder(id); if (o) out.push({ id: o.id, short: o.short, status: o.status, total: o.total, createdAt: o.createdAt, items: o.items.map(i => ({ name: i.name, qty: i.qty })), tracking: o.tracking || null }); }
  return out;
}

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  try {
    if (req.query && req.query.unsub) {                    // link "Cancelar inscrição" do e-mail (GET) e botão do Gmail/Apple Mail (POST)
      const email = N.verify(req.query.unsub), u = email && await A.getUser(email);
      if (u && u.marketing) { u.marketing = false; u.unsubAt = Date.now(); await A.saveUser(u); }
      if (req.method === "POST") return res.status(200).json({ ok: !!u });
      res.setHeader("Content-Type", "text/html; charset=utf-8");
      const page = (t, p) => `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Newsletter | Avalanche Gaming</title></head><body style="margin:0;background:#040a16;color:#eaf6ff;font-family:Arial,sans-serif;display:grid;place-items:center;min-height:100vh;padding:20px"><div style="max-width:460px;background:#0a1a33;border:1px solid #16345f;border-radius:14px;padding:30px;text-align:center"><p style="letter-spacing:.2em;color:#7fdcff;font-size:12px;margin:0 0 6px">AVALANCHE GAMING</p><h1 style="font-size:22px;margin:0 0 12px">${t}</h1><p style="color:#8fb2d0;line-height:1.6;margin:0 0 22px">${p}</p><a href="/" style="background:#4cc3ff;color:#021021;text-decoration:none;font-weight:bold;padding:12px 24px;border-radius:30px;display:inline-block">Voltar ao site</a></div></body></html>`;
      return res.status(u ? 200 : 400).send(u
        ? page("Inscrição cancelada", "Você não vai mais receber novidades por e-mail. Os avisos dos seus pedidos continuam chegando normalmente. Mudou de ideia? Entre na sua conta e marque de novo a opção de receber novidades.")
        : page("Link inválido", "Não conseguimos identificar este link. Entre na sua conta e desmarque a opção de receber novidades."));
    }
    if (req.method === "GET") {
      const u = await A.userFrom(req);
      return res.status(200).json(u ? { user: publicUser(u), orders: await ordersOf(u.email) } : { user: null });
    }
    if (req.method !== "POST") return res.status(405).json({ error: "Método não permitido" });
    const b = req.body || {};

    if (b.action === "register") {
      if (await limited("rlr:" + ip(req), 5, 3600)) throw bad("Muitas tentativas. Aguarde um pouco.", 429);
      const email = A.norm(b.email), name = str(b.name, 80), pw = String(b.password || "");
      if (name.length < 2) throw bad("Informe seu nome.");
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) throw bad("E-mail inválido.");
      if (pw.length < 8 || pw.length > 100) throw bad("A senha precisa ter pelo menos 8 caracteres.");
      if (b.terms !== true) throw bad("Aceite os termos para criar a conta.");
      const phone = digits(b.phone); if (phone && (phone.length < 10 || phone.length > 11)) throw bad("WhatsApp inválido.");
      const u = { email, name, phone, address: null, hash: await A.hashPw(pw), createdAt: Date.now(), marketing: b.marketing === true, marketingAt: b.marketing === true ? Date.now() : null };
      const ok = await S.redis("SET", "user:" + email, JSON.stringify(u), "NX");
      if (!ok) throw bad("Já existe uma conta com esse e-mail. Entre com a sua senha.", 409);
      await A.startSession(req, res, email);
      return res.status(200).json({ ok: true, user: publicUser(u) });
    }
    if (b.action === "login") {
      const email = A.norm(b.email);
      if (await limited("rll:" + ip(req) + ":" + email, 10, 600)) throw bad("Muitas tentativas. Aguarde alguns minutos.", 429);
      const u = await A.getUser(email);
      if (!u || !(await A.checkPw(String(b.password || ""), u.hash))) throw bad("E-mail ou senha incorretos.", 401);
      await A.startSession(req, res, email);
      return res.status(200).json({ ok: true, user: publicUser(u) });
    }
    if (b.action === "logout") { await A.endSession(req, res); return res.status(200).json({ ok: true }); }

    if (b.action === "adminlist") {                        // lista de e-mails que aceitaram receber novidades (para newsletter)
      const pass = process.env.ADMIN_PASSWORD;
      if (!pass || !S.safeEqual(req.headers["x-admin-password"] || "", pass)) throw bad("Senha do painel incorreta", 401);
      const keys = (await S.redis("KEYS", "user:*")) || [], rows = [];
      for (const k of keys) { const u = JSON.parse(await S.redis("GET", k)); rows.push({ name: u.name, email: u.email, phone: u.phone || "", marketing: !!u.marketing, createdAt: u.createdAt }); }
      return res.status(200).json({ total: rows.length, users: rows.sort((a, c) => c.createdAt - a.createdAt) });
    }
    if (b.action === "adminreset") {                       // esqueci a senha: você redefine pelo painel/curl com a ADMIN_PASSWORD
      const pass = process.env.ADMIN_PASSWORD;
      if (!pass || !S.safeEqual(req.headers["x-admin-password"] || "", pass)) throw bad("Senha do painel incorreta", 401);
      const u = await A.getUser(b.email); if (!u) throw bad("Conta não encontrada.", 404);
      const pw = String(b.password || ""); if (pw.length < 8) throw bad("Senha curta.");
      u.hash = await A.hashPw(pw); await A.saveUser(u);
      return res.status(200).json({ ok: true });
    }

    const u = await A.userFrom(req);
    if (!u) throw bad("Entre na sua conta.", 401);
    if (b.action === "save") {
      const name = str(b.name, 80); if (name.length < 2) throw bad("Informe seu nome.");
      const phone = digits(b.phone); if (phone && (phone.length < 10 || phone.length > 11)) throw bad("WhatsApp inválido.");
      u.name = name; u.phone = phone; u.address = cleanAddress(b.address);
      if (typeof b.marketing === "boolean" && b.marketing !== !!u.marketing) { u.marketing = b.marketing; u.marketingAt = b.marketing ? Date.now() : null; }
      await A.saveUser(u);
      return res.status(200).json({ ok: true, user: publicUser(u) });
    }
    if (b.action === "password") {
      if (!(await A.checkPw(String(b.old || ""), u.hash))) throw bad("Senha atual incorreta.", 401);
      const pw = String(b.password || ""); if (pw.length < 8 || pw.length > 100) throw bad("A nova senha precisa ter pelo menos 8 caracteres.");
      u.hash = await A.hashPw(pw); await A.saveUser(u);
      return res.status(200).json({ ok: true });
    }
    if (b.action === "delete") {                           // LGPD: o cliente exclui a própria conta e os dados pessoais
      if (await limited("rld:" + ip(req), 5, 3600)) throw bad("Muitas tentativas. Aguarde um pouco.", 429);
      if (!(await A.checkPw(String(b.password || ""), u.hash))) throw bad("Senha incorreta.", 401);
      const ids = (await S.redis("LRANGE", "uorders:" + u.email, 0, -1)) || [], orders = [];
      for (const id of ids) { const o = await S.getOrder(id); if (o) orders.push(o); }
      if (orders.some(o => ["pending", "paid", "shipped"].includes(o.status)))
        throw bad("Você tem um pedido em andamento. Depois que ele for entregue (ou cancelado) a conta pode ser excluída. Se preferir, fale com a gente pelo atendimento.", 409);
      /* pedidos: ficam só os dados sem identificação (valores, itens, status), que a loja precisa guardar por obrigação legal */
      for (const o of orders) {
        const a = o.address || {};
        o.customer = { name: "Cliente removido" }; o.address = { city: a.city || "", state: a.state || "" };
        o.account = null; o.anonymizedAt = Date.now();
        await S.saveOrder(o);
        for (const pid of Object.keys(S.PRODUCTS)) {            // avaliações: nome vira "Cliente verificado"
          const flat = (await S.redis("HGETALL", "reviews:" + pid)) || [];
          for (let i = 0; i < flat.length; i += 2) { try { const r = JSON.parse(flat[i + 1]); if (r.order === o.id && r.name !== "Cliente verificado") { r.name = "Cliente verificado"; await S.redis("HSET", "reviews:" + pid, flat[i], JSON.stringify(r)); } } catch (_) {} }
        }
      }
      for (const pid of Object.keys(S.PRODUCTS)) await S.redis("SREM", "wait:" + pid, u.email);   // lista de espera
      for (const c of ((await S.redis("SMEMBERS", "coupons")) || [])) await S.redis("SREM", "coupon:" + c + ":users", u.email);
      for (const k of ((await S.redis("KEYS", "sess:*")) || [])) { if ((await S.redis("GET", k)) === u.email) await S.redis("DEL", k); }
      await S.redis("DEL", "uorders:" + u.email);
      await S.redis("DEL", "user:" + u.email);
      res.setHeader("Set-Cookie", "av_s=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0");
      return res.status(200).json({ ok: true });
    }
    throw bad("Ação inválida");
  } catch (e) {
    if (e.status) return res.status(e.status).json({ error: e.message });
    console.error("conta", e);
    return res.status(500).json({ error: "Erro interno" });
  }
};
