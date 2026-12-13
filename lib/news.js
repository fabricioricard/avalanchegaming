"use strict";
/* Newsletter: texto simples -> e-mail bonito, link de cancelar inscrição assinado e envio em lotes (Resend).
   O link de cancelar não precisa de login: leva um código assinado (HMAC) com o e-mail dentro. */
const crypto = require("crypto");
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const secret = () => process.env.NEWSLETTER_SECRET || process.env.ADMIN_PASSWORD || "";
const b64 = s => Buffer.from(s).toString("base64url");
const mac = e => crypto.createHmac("sha256", secret()).update("unsub:" + e).digest("base64url").slice(0, 32);
const token = email => b64(email) + "." + mac(email);
function verify(t) {
  try {
    const [p, m] = String(t || "").split("."); if (!p || !m || !secret()) return null;
    const email = Buffer.from(p, "base64url").toString("utf8");
    const ok = crypto.timingSafeEqual(Buffer.from(m), Buffer.from(mac(email)));
    return ok ? email : null;
  } catch (e) { return null; }
}

/* ---- texto -> HTML ----
   linha em branco = novo parágrafo · "# Título" · **negrito** · [texto](https://link) · linha só com [Botão](https://link) vira botão */
const safeUrl = u => /^https?:\/\/[^\s"'<>]+$/i.test(u) ? u : "";
function inline(t) {
  let s = esc(t);
  s = s.replace(/\*\*(.+?)\*\*/g, "<b>$1</b>");
  s = s.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, (m, a, u) => safeUrl(u.replace(/&amp;/g, "&")) ? `<a href="${u}" style="color:#7fdcff">${a}</a>` : m);
  s = s.replace(/(^|[\s>(])(https?:\/\/[^\s<)]+)/g, (m, pre, u) => `${pre}<a href="${u}" style="color:#7fdcff">${u}</a>`);
  return s.replace(/\n/g, "<br>");
}
function bodyHtml(text) {
  return String(text || "").replace(/\r/g, "").split(/\n{2,}/).map(b => b.trim()).filter(Boolean).map(b => {
    let m;
    if ((m = b.match(/^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/)) && safeUrl(m[2]))
      return `<p style="margin:22px 0"><a href="${esc(m[2])}" style="background:#4cc3ff;color:#021021;text-decoration:none;font-weight:bold;padding:13px 26px;border-radius:30px;display:inline-block">${esc(m[1])}</a></p>`;
    if (/^#\s/.test(b)) return `<h2 style="font-size:19px;margin:22px 0 8px;color:#fff">${inline(b.replace(/^#\s+/, ""))}</h2>`;
    return `<p style="margin:0 0 14px;line-height:1.6;color:#cfe6f7">${inline(b)}</p>`;
  }).join("");
}
const bodyText = text => String(text || "").replace(/\r/g, "").replace(/\*\*(.+?)\*\*/g, "$1").replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, "$1: $2").replace(/^#\s+/gm, "");

function build(subject, text, unsubUrl, base) {
  const html = `<div style="background:#040a16;padding:24px 12px;font-family:Arial,Helvetica,sans-serif"><div style="max-width:560px;margin:0 auto;background:#0a1a33;border:1px solid #16345f;border-radius:12px;padding:28px;color:#eaf6ff">
<p style="letter-spacing:.2em;color:#7fdcff;font-size:12px;margin:0 0 4px">AVALANCHE GAMING</p>
<h1 style="font-size:23px;margin:0 0 18px;color:#fff;line-height:1.25">${esc(subject)}</h1>${bodyHtml(text)}
<hr style="border:0;border-top:1px solid #16345f;margin:26px 0 16px">
<p style="color:#8fb2d0;font-size:12px;line-height:1.6;margin:0">Você recebe este e-mail porque aceitou receber novidades ao criar sua conta na <a href="${esc(base)}" style="color:#8fb2d0">Avalanche Gaming</a>.<br><a href="${esc(unsubUrl)}" style="color:#8fb2d0">Cancelar inscrição</a> · CNPJ 70.053.930/0001-99</p></div></div>`;
  const plain = `${subject}\n\n${bodyText(text)}\n\n--\nVocê recebe este e-mail porque aceitou receber novidades ao criar sua conta na Avalanche Gaming.\nCancelar inscrição: ${unsubUrl}\nCNPJ 70.053.930/0001-99`;
  return { html, plain };
}

const configured = () => !!(process.env.RESEND_API_KEY && process.env.MAIL_FROM);

/* envia até 100 e-mails por chamada (Resend batch). Cada pessoa recebe o seu link de cancelar. */
async function sendMany(emails, subject, text, base) {
  if (!configured()) throw Object.assign(new Error("E-mail não configurado: faltam RESEND_API_KEY e MAIL_FROM na Vercel."), { status: 400 });
  if (!emails.length) return { sent: 0, failed: 0 };
  const payload = emails.map(to => {
    const url = `${base}/api/conta?unsub=${encodeURIComponent(token(to))}`, m = build(subject, text, url, base);
    return { from: process.env.MAIL_FROM, to: [to], subject, html: m.html, text: m.plain,
      headers: { "List-Unsubscribe": `<${url}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" } };
  });
  try {
    const r = await fetch("https://api.resend.com/emails/batch", {
      method: "POST", headers: { Authorization: "Bearer " + process.env.RESEND_API_KEY, "Content-Type": "application/json" },
      body: JSON.stringify(payload), signal: AbortSignal.timeout(9000)
    });
    if (!r.ok) { console.error("news", r.status, await r.text().catch(() => "")); return { sent: 0, failed: emails.length, status: r.status }; }
    return { sent: emails.length, failed: 0 };
  } catch (e) { console.error("news", e.message); return { sent: 0, failed: emails.length }; }
}
module.exports = { token, verify, build, sendMany, configured };
