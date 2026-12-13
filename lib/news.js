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

/* ---- visual do e-mail (tabelas + estilos inline: funciona no Gmail, Outlook e no celular) ---- */
const FONT = "Arial,Helvetica,sans-serif";
function btnHtml(label, url) {
  return `<table role="presentation" align="center" cellpadding="0" cellspacing="0" style="margin:28px auto"><tr><td align="center" bgcolor="#4cc3ff" style="border-radius:40px;background:linear-gradient(135deg,#7fdcff,#2b8cff)"><a href="${esc(url)}" style="display:inline-block;padding:15px 34px;font-family:${FONT};font-size:15px;font-weight:bold;letter-spacing:.06em;text-transform:uppercase;color:#021021;text-decoration:none;border-radius:40px">${esc(label)} &rarr;</a></td></tr></table>`;
}
/* moldura da marca: logo, faixa de gelo, conteúdo e rodapé. footer = HTML do rodapé (opcional) */
function layout({ title, inner, base, preheader, footer }) {
  const logo = `${base}/images/email-logo.png`;
  const link = (u, t) => `<a href="${esc(u)}" style="color:#7fdcff;text-decoration:none">${t}</a>`;
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="dark"><meta name="supported-color-schemes" content="dark"><title>${esc(title)}</title></head>
<body style="margin:0;padding:0;background:#040a16">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:#040a16">${esc(preheader || "")}&#8199;&#847;&#8199;&#847;&#8199;&#847;&#8199;&#847;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#040a16" style="background:#040a16"><tr><td align="center" style="padding:30px 12px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px">
<tr><td align="center" style="padding:0 0 22px"><a href="${esc(base)}"><img src="${esc(logo)}" width="230" alt="Avalanche Gaming" style="display:block;border:0;width:230px;max-width:70%;height:auto"></a></td></tr>
<tr><td bgcolor="#0a1a33" style="background:#0a1a33;border:1px solid #16345f;border-radius:18px;overflow:hidden">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td height="5" bgcolor="#4cc3ff" style="height:5px;line-height:5px;font-size:0;background:linear-gradient(90deg,#d4f5ff,#4cc3ff,#2b8cff)">&nbsp;</td></tr>
<tr><td style="padding:34px 34px 30px;font-family:${FONT};color:#eaf6ff">
<h1 style="margin:0 0 20px;font-size:27px;line-height:1.2;color:#ffffff;font-weight:bold;letter-spacing:.01em">${esc(title)}</h1>${inner}
</td></tr></table></td></tr>
<tr><td align="center" style="padding:24px 18px 0;font-family:${FONT};font-size:12px;line-height:1.7;color:#8fb2d0">
<p style="margin:0 0 10px;font-size:13px">${link(base + "/produtos", "Mousepads")} &nbsp;·&nbsp; ${link(base + "/atendimento", "Atendimento")} &nbsp;·&nbsp; ${link(base + "/conta", "Minha conta")} &nbsp;·&nbsp; ${link("https://www.instagram.com/avalanchegamingbrasil/", "Instagram")}</p>
${footer || ""}<p style="margin:10px 0 0">Avalanche Gaming · CNPJ 70.053.930/0001-99</p>
</td></tr></table></td></tr></table></body></html>`;
}

/* ---- texto -> HTML ----
   linha em branco = novo parágrafo · "# Título" · **negrito** · [texto](https://link) · linha só com [Botão](https://link) vira botão
   ![descrição](https://link-da-imagem) numa linha só vira imagem · "---" numa linha só vira um separador com floco de neve */
const safeUrl = u => /^https?:\/\/[^\s"'<>]+$/i.test(u) ? u : "";
function inline(t) {
  let s = esc(t);
  s = s.replace(/\*\*(.+?)\*\*/g, "<b style=\"color:#ffffff\">$1</b>");
  s = s.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, (m, a, u) => safeUrl(u.replace(/&amp;/g, "&")) ? `<a href="${u}" style="color:#7fdcff">${a}</a>` : m);
  s = s.replace(/(^|[\s>(])(https?:\/\/[^\s<)]+)/g, (m, pre, u) => `${pre}<a href="${u}" style="color:#7fdcff">${u}</a>`);
  return s.replace(/\n/g, "<br>");
}
function bodyHtml(text) {
  return String(text || "").replace(/\r/g, "").split(/\n{2,}/).map(b => b.trim()).filter(Boolean).map(b => {
    let m;
    if ((m = b.match(/^!\[([^\]]*)\]\((https?:\/\/[^\s)]+)\)$/)) && safeUrl(m[2]))
      return `<p style="margin:22px 0"><img src="${esc(m[2])}" alt="${esc(m[1])}" width="530" style="display:block;width:100%;max-width:530px;height:auto;border:1px solid #16345f;border-radius:12px"></p>`;
    if ((m = b.match(/^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/)) && safeUrl(m[2])) return btnHtml(m[1], m[2]);
    if (/^-{3,}$/.test(b)) return `<p style="margin:26px 0;text-align:center;color:#2b8cff;letter-spacing:.6em;font-size:14px">&#10052; &#10052; &#10052;</p>`;
    if (/^#\s/.test(b)) return `<h2 style="font-size:20px;line-height:1.3;margin:28px 0 10px;color:#7fdcff">${inline(b.replace(/^#\s+/, ""))}</h2>`;
    return `<p style="margin:0 0 16px;font-size:16px;line-height:1.7;color:#cfe6f7">${inline(b)}</p>`;
  }).join("");
}
const bodyText = text => String(text || "").replace(/\r/g, "").replace(/!\[[^\]]*\]\([^)]*\)/g, "").replace(/\*\*(.+?)\*\*/g, "$1").replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, "$1: $2").replace(/^#\s+/gm, "").replace(/^-{3,}$/gm, "").replace(/\n{3,}/g, "\n\n");
const firstLine = text => bodyText(text).split(/\n+/).map(x => x.trim()).find(x => x && !/^https?:/.test(x)) || "";

function build(subject, text, unsubUrl, base) {
  const html = layout({
    title: subject, base, preheader: firstLine(text).slice(0, 110), inner: bodyHtml(text),
    footer: `<p style="margin:0">Você recebe este e-mail porque aceitou receber novidades ao criar sua conta na Avalanche Gaming.<br><a href="${esc(unsubUrl)}" style="color:#8fb2d0;text-decoration:underline">Cancelar inscrição</a></p>`
  });
  const plain = `${subject}\n\n${bodyText(text).trim()}\n\n--\nVocê recebe este e-mail porque aceitou receber novidades ao criar sua conta na Avalanche Gaming.\nCancelar inscrição: ${unsubUrl}\nCNPJ 70.053.930/0001-99`;
  return { html, plain };
}

const configured = () => !!(process.env.RESEND_API_KEY && process.env.MAIL_FROM);

/* envia até 100 e-mails por chamada (Resend batch). Cada pessoa recebe o seu link de cancelar. */
async function sendMany(emails, subject, text, base, title) {
  if (!configured()) throw Object.assign(new Error("E-mail não configurado: faltam RESEND_API_KEY e MAIL_FROM na Vercel."), { status: 400 });
  if (!emails.length) return { sent: 0, failed: 0 };
  const payload = emails.map(to => {
    const url = `${base}/api/conta?unsub=${encodeURIComponent(token(to))}`, m = build(title || subject, text, url, base);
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
module.exports = { token, verify, build, layout, btnHtml, sendMany, configured };
