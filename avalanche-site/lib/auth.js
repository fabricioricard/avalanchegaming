"use strict";
/* Contas de clientes: e-mail + senha (scrypt), sessão por cookie HttpOnly guardada no Redis. */
const crypto = require("crypto");
const S = require("./store");

const SESSION_DAYS = 30;
const norm = e => String(e || "").trim().toLowerCase();
const sha = t => crypto.createHash("sha256").update(t).digest("hex");
const scrypt = (pw, salt) => new Promise((ok, no) => crypto.scrypt(pw, salt, 64, { N: 16384 }, (e, k) => e ? no(e) : ok(k)));

async function hashPw(pw) { const salt = crypto.randomBytes(16); return salt.toString("hex") + ":" + (await scrypt(pw, salt)).toString("hex"); }
async function checkPw(pw, stored) {
  const [s, h] = String(stored || "").split(":"); if (!s || !h) return false;
  const k = await scrypt(pw, Buffer.from(s, "hex")); const hb = Buffer.from(h, "hex");
  return k.length === hb.length && crypto.timingSafeEqual(k, hb);
}
async function getUser(email) { const v = await S.redis("GET", "user:" + norm(email)); return v ? JSON.parse(v) : null; }
async function saveUser(u) { await S.redis("SET", "user:" + u.email, JSON.stringify(u)); }

const cookieOf = req => { const m = /(?:^|;\s*)av_s=([a-f0-9]{64})/.exec(req.headers.cookie || ""); return m ? m[1] : ""; };
async function startSession(req, res, email) {
  const t = crypto.randomBytes(32).toString("hex");
  await S.redis("SET", "sess:" + sha(t), email, "EX", SESSION_DAYS * 86400);
  const secure = (req.headers["x-forwarded-proto"] || "").includes("https") ? "; Secure" : "";
  res.setHeader("Set-Cookie", `av_s=${t}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_DAYS * 86400}${secure}`);
}
async function endSession(req, res) {
  const t = cookieOf(req); if (t) await S.redis("DEL", "sess:" + sha(t));
  res.setHeader("Set-Cookie", "av_s=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0");
}
async function userFrom(req) {
  const t = cookieOf(req); if (!t) return null;
  const email = await S.redis("GET", "sess:" + sha(t)); if (!email) return null;
  return getUser(email);
}
module.exports = { norm, hashPw, checkPw, getUser, saveUser, startSession, endSession, userFrom };
