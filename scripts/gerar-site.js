#!/usr/bin/env node
/* Gera as partes do site que se repetem ou dependem do domínio:
   - tags de SEO (title, description, canonical, Open Graph, Twitter Card, dados estruturados) em cada página
   - menu e links do rodapé (para o "Campeonato" e os demais aparecerem em todas as páginas)
   - uma página estática por produto em /produto/<id>.html (para o Google e o WhatsApp lerem o produto)
   - sitemap.xml e robots.txt
   Rode depois de mudar o domínio (site.config.json), o catálogo (catalog.js) ou o menu abaixo:
       node scripts/gerar-site.js                                                   */
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
const write = (f, s) => { fs.mkdirSync(path.dirname(path.join(root, f)), { recursive: true }); fs.writeFileSync(path.join(root, f), s); };

const cfg = JSON.parse(read("site.config.json"));
const SITE = cfg.url.replace(/\/+$/, "");           // <- o domínio fica só aqui
const abs = p => SITE + p;
const sb = {}; vm.runInNewContext(read("catalog.js") + ";this.CATALOG=CATALOG;", sb);
const CATALOG = sb.CATALOG;
const esc = s => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const json = o => JSON.stringify(o).replace(/</g, "\\u003c");

/* ---------- menu e rodapé (edite aqui) ---------- */
const MENU = [
  ["/produtos", "Produtos"],
  ["/conta", "Entrar"],           // menu.js troca para "Minha conta" quando o cliente está logado
  ["/#como", "Como comprar"],
  ["/atendimento", "Atendimento"],
  ["/campeonatos", "Campeonatos"]
];
const navBlock = `<div class="menu">\n` + MENU.map(([h, t]) => `      <a class="l" href="${h}">${t}</a>`).join("\n") + `\n    </div>`;
const footBlock = `<ul><li><a href="/camisas">Camisas</a></li><li><a href="/mousepads">Mousepads</a></li>` + MENU.map(([h, t]) => `<li><a href="${h}">${h === "/conta" ? "Minha conta" : t}</a></li>`).join("") + `</ul>`;

const mailto = cfg.email ? `<li><a href="mailto:${esc(cfg.email)}">${esc(cfg.email)}</a></li>` : "";
const wa = cfg.whatsapp ? `<li><a href="https://wa.me/${("55"+String(cfg.whatsapp).replace(/\D/g, "").replace(/^55(?=\d{10,11}$)/,""))}" target="_blank" rel="noopener">WhatsApp ${esc(cfg.whatsapp)}</a></li>` : "";
const footer = `<footer>
  <div class="fgrid">
    <div>
      <img class="flogo" src="/logo.svg" alt="${esc(cfg.name)}" width="203" height="58">
      <p style="margin-top:14px;max-width:340px">Camisas e mousepads gamer com arte exclusiva. Pague com Pix ou cartão e receba pelos Correios, com frete grátis.</p>
    </div>
    <div>
      <h4>Loja</h4>
      <!--foot:start-->
${footBlock}
<!--foot:end-->
    </div>
    <div>
      <h4>Ajuda e políticas</h4>
      <ul><li><a href="/quem-somos">Quem somos</a></li><li><a href="/entrega">Entrega e prazos</a></li><li><a href="/trocas">Trocas e devoluções</a></li><li><a href="/termos">Termos de uso</a></li><li><a href="/privacidade">Política de privacidade</a></li></ul>
    </div>
    <div>
      <h4>Contato e pagamento</h4>
      <ul>${mailto}${wa}<li><a href="/atendimento">Chat de atendimento</a></li><li>Pix e cartão · Frete grátis pelos Correios</li><li>🔒 Compra segura</li></ul>
    </div>
    <div>
      <h4>Siga a gente</h4>
      <div class="social"><a href="${esc(cfg.instagram)}" target="_blank" rel="noopener" aria-label="Instagram da Avalanche Gaming" title="Instagram"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4.2"/><circle cx="17.3" cy="6.7" r="1" fill="currentColor" stroke="none"/></svg></a><a href="${esc(cfg.x)}" target="_blank" rel="noopener" aria-label="X da Avalanche Gaming" title="X"><svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg></a><a href="${esc(cfg.youtube)}" target="_blank" rel="noopener" aria-label="YouTube da Avalanche Gaming" title="YouTube"><svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/></svg></a><a href="${esc(cfg.tiktok)}" target="_blank" rel="noopener" aria-label="TikTok da Avalanche Gaming" title="TikTok"><svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z"/></svg></a></div>
    </div>
  </div>
  <div class="fbottom">© <span id="year"></span> ${esc(cfg.name)}. Todos os direitos reservados.<br><span class="cnpj">CNPJ ${esc(cfg.cnpj)}</span></div>
</footer>`;
const bar = `<div class="topbar" role="note"><span>🚚 Frete grátis para todo o Brasil</span><span>💳 Pix e cartão</span><span>🛡️ Garantia de 90 dias</span><span>🔒 Compra segura</span></div>`;

/* ---------- SEO ---------- */
function seo(o) {
  const url = o.path ? abs(o.path) : null, img = abs(o.image || cfg.ogImage);
  const L = [];
  L.push(`<title>${esc(o.title)}</title>`);
  L.push(`<meta name="description" content="${esc(o.description)}">`);
  if (url) L.push(`<link rel="canonical" href="${esc(url)}">`);
  L.push(`<meta name="robots" content="${o.noindex ? "noindex,nofollow" : "index,follow,max-image-preview:large"}">`);
  L.push(`<meta property="og:site_name" content="${esc(cfg.name)}">`);
  L.push(`<meta property="og:locale" content="pt_BR">`);
  L.push(`<meta property="og:type" content="${o.ogType || "website"}">`);
  L.push(`<meta property="og:title" content="${esc(o.title)}">`);
  L.push(`<meta property="og:description" content="${esc(o.description)}">`);
  if (url) L.push(`<meta property="og:url" content="${esc(url)}">`);
  L.push(`<meta property="og:image" content="${esc(img)}">`);
  L.push(`<meta property="og:image:width" content="1200">`, `<meta property="og:image:height" content="630">`);
  L.push(`<meta property="og:image:alt" content="${esc(o.imageAlt || cfg.name)}">`);
  if (o.extraMeta) L.push(...o.extraMeta);
  L.push(`<meta name="twitter:card" content="summary_large_image">`);
  if (cfg.twitterHandle) L.push(`<meta name="twitter:site" content="${esc(cfg.twitterHandle)}">`);
  L.push(`<meta name="twitter:title" content="${esc(o.title)}">`);
  L.push(`<meta name="twitter:description" content="${esc(o.description)}">`);
  L.push(`<meta name="twitter:image" content="${esc(img)}">`);
  L.push(`<meta name="twitter:image:alt" content="${esc(o.imageAlt || cfg.name)}">`);
  if (cfg.searchConsoleVerification) L.push(`<meta name="google-site-verification" content="${esc(cfg.searchConsoleVerification)}">`);
  if (cfg.googleAnalytics) L.push(`<script>(function(){var ID=${JSON.stringify(cfg.googleAnalytics)},K="av_ck";function get(){try{return localStorage.getItem(K)}catch(e){return null}}function set(v){try{localStorage.setItem(K,v)}catch(e){}}
function load(){if(window.__ga)return;window.__ga=1;var s=document.createElement("script");s.async=1;s.src="https://www.googletagmanager.com/gtag/js?id="+ID;document.head.appendChild(s);window.dataLayer=window.dataLayer||[];window.gtag=function(){dataLayer.push(arguments)};gtag("js",new Date());gtag("config",ID)}
function banner(){if(document.getElementById("ckb"))return;var d=document.createElement("div");d.id="ckb";d.setAttribute("role","dialog");d.setAttribute("aria-label","Aviso de cookies");d.style.cssText="position:fixed;left:16px;right:16px;bottom:16px;max-width:560px;margin:0 auto;z-index:99999;background:#071a33;color:#dbe9ff;border:1px solid #1d4f8a;border-radius:14px;padding:16px 18px;font:14px/1.5 Inter,system-ui,sans-serif;box-shadow:0 10px 40px #000a";
d.innerHTML='Usamos cookies essenciais (login e carrinho) e, se você aceitar, cookies de estatística do Google Analytics para melhorar o site. Veja a <a href="/privacidade#cookies" style="color:#7fdcff">Política de Privacidade</a>.<div style="display:flex;gap:10px;margin-top:12px;flex-wrap:wrap"><button id="ckY" style="flex:1;min-width:120px;padding:10px 14px;border:0;border-radius:999px;background:#7fdcff;color:#04101f;font-weight:700;cursor:pointer">Aceitar</button><button id="ckN" style="flex:1;min-width:120px;padding:10px 14px;border:1px solid #3a5f8a;border-radius:999px;background:transparent;color:#dbe9ff;font-weight:600;cursor:pointer">Só essenciais</button></div>';
document.body.appendChild(d);document.getElementById("ckY").onclick=function(){set("1");d.remove();load()};document.getElementById("ckN").onclick=function(){set("0");d.remove()}}
window.avCookies=function(){try{localStorage.removeItem(K)}catch(e){}banner()};
var v=get();if(v==="1")load();else if(v!=="0")document.addEventListener("DOMContentLoaded",banner)})();</script>`);
  if (cfg.metaPixel) L.push(`<script>!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version="2.0";n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,"script","https://connect.facebook.net/en_US/fbevents.js");fbq("init",${JSON.stringify(cfg.metaPixel)});fbq("track","PageView");</script>`);
  (o.jsonld || []).forEach((j, i) => L.push(`<script type="application/ld+json" id="ld-${i}">${json(j)}</script>`));
  return L.join("\n");
}

const organization = {
  "@context": "https://schema.org", "@type": "Organization", name: cfg.name, url: SITE + "/",
  logo: abs("/icon-512.png"), taxID: cfg.cnpj, sameAs: [cfg.instagram, cfg.x, cfg.youtube, cfg.tiktok].filter(Boolean)
};
const website = { "@context": "https://schema.org", "@type": "WebSite", name: cfg.name, url: SITE + "/", inLanguage: "pt-BR" };

function productLd(p) {
  return {
    "@context": "https://schema.org", "@type": "Product",
    name: p.title || ("Mousepad " + p.name), description: p.short, sku: "AVL-" + p.id.toUpperCase(),
    image: (p.gallery || []).filter(g => !g.ill && !g.art).map(g => abs(g.src)).concat([abs(p.webp || p.img)]), brand: { "@type": "Brand", name: cfg.name },
    offers: {
      "@type": "Offer", url: abs("/produto/" + p.id), priceCurrency: "BRL", price: Number(CATALOG.price).toFixed(2),
      availability: (p.sizes ? Object.values(p.sizeStock || {}).some(v => v > 0) : p.stock > 0) ? "https://schema.org/InStock" : "https://schema.org/OutOfStock", itemCondition: "https://schema.org/NewCondition",
      seller: { "@type": "Organization", name: cfg.name },
      shippingDetails: {
        "@type": "OfferShippingDetails", shippingRate: { "@type": "MonetaryAmount", value: "0", currency: "BRL" },
        shippingDestination: { "@type": "DefinedRegion", addressCountry: "BR" },
        deliveryTime: {
          "@type": "ShippingDeliveryTime",
          handlingTime: { "@type": "QuantitativeValue", minValue: 0, maxValue: 3, unitCode: "DAY" },
          transitTime: { "@type": "QuantitativeValue", minValue: 3, maxValue: 12, unitCode: "DAY" }
        }
      },
      hasMerchantReturnPolicy: {
        "@type": "MerchantReturnPolicy", applicableCountry: "BR",
        returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow", merchantReturnDays: 7,
        returnMethod: "https://schema.org/ReturnByMail", returnFees: "https://schema.org/FreeReturn",
        merchantReturnLink: abs("/trocas")
      }
    }
  };
}

/* ---------- páginas ---------- */
const PAGES = {
  "index.html": {
    path: "/", title: "Avalanche Gaming | Camisas e Mousepads Gamer",
    description: "Camisas e mousepads gamer da Avalanche Gaming: Camisa Regata Dragão de Fogo, Lobo de Gelo e Dragão de Gelo por R$ 99, com frete grátis pelos Correios e pagamento por Pix ou cartão.",
    jsonld: [organization, website]
  },
  "produtos.html": {
    path: "/produtos", title: "Produtos | Avalanche Gaming",
    description: "Veja todos os produtos da Avalanche Gaming: camisas e mousepads gamer com arte exclusiva, frete grátis e pagamento por Pix ou cartão."
  },
  "comprar.html": {
    path: "/comprar", title: "Comprar | Avalanche Gaming", noindex: true,
    description: "Produtos disponíveis agora na Avalanche Gaming."
  },
  "camisas.html": {
    path: "/camisas", title: "Camisas gamer | Avalanche Gaming",
    description: "Veja as camisas gamer da Avalanche Gaming, com arte exclusiva. R$ 99 com frete grátis e pagamento por Pix ou cartão."
  },
  "mousepads.html": {
    path: "/mousepads", title: "Mousepads gamer | Avalanche Gaming",
    description: "Veja os mousepads gamer da coleção Avalanche, com arte exclusiva e borda costurada. R$ 99 com frete grátis e pagamento por Pix ou cartão."
  },
  "campeonatos.html": {
    path: "/campeonatos", title: "Campeonatos | Avalanche Gaming",
    description: "Campeonatos gamer da Avalanche Gaming com inscrição gratuita. O time campeão leva mousepads da Avalanche Gaming. Veja as vagas, a chave e o ranking.",
    imageAlt: "Campeonatos da Avalanche Gaming"
  },
  "atendimento.html": {
    path: "/atendimento", title: "Atendimento ao cliente | Avalanche Gaming",
    description: "Tire dúvidas sobre pedidos, frete, pagamento por Pix ou cartão e garantia das camisas e mousepads Avalanche Gaming. Fale com a gente pelo chat."
  },
  "conta.html": {
    path: "/conta", title: "Minha conta | Avalanche Gaming", noindex: true,
    description: "Entre ou crie sua conta Avalanche Gaming para acompanhar pedidos e salvar seu endereço."
  },
  "404.html": {
    title: "Página não encontrada | Avalanche Gaming", noindex: true,
    description: "A página que você procura não existe. Volte para o início da Avalanche Gaming."
  },
  "produto.html": { /* versão antiga com ?id=..., fica fora do Google (as páginas boas são /produto/<id>) */
    title: "Mousepad | Avalanche Gaming", noindex: true,
    description: "Mousepad gamer da coleção Avalanche, com arte exclusiva e frete grátis."
  }
};

function replaceBlock(html, name, content, file) {
  const re = new RegExp(`<!--${name}:start-->[\\s\\S]*?<!--${name}:end-->`);
  if (!re.test(html)) throw new Error(`${file}: faltam os marcadores <!--${name}:start--> e <!--${name}:end-->`);
  return html.replace(re, () => `<!--${name}:start-->\n${content}\n<!--${name}:end-->`);
}
function apply(html, file, page) {
  html = replaceBlock(html, "seo", seo(page), file);
  html = replaceBlock(html, "nav", navBlock, file);
  if (/<footer>[\s\S]*?<\/footer>/.test(html)) html = html.replace(/<footer>[\s\S]*?<\/footer>/, () => footer);
  html = html.replace(/<div class="topbar"[\s\S]*?<\/div>\s*/, "");
  if (!/^(404|order)/.test(file) || file === "404.html") html = html.replace(/<header>/, () => bar + "\n<header>");
  return html;
}

for (const [file, page] of Object.entries(PAGES)) {
  if (!fs.existsSync(path.join(root, file))) { console.log("  (pulando " + file + ", ainda não existe)"); continue; }
  let html = read(file);
  if (file === "produto.html") html = html.replace(/<!--pid:start-->[\s\S]*?<!--pid:end-->/, "<!--pid:start--><!--pid:end-->");
  write(file, apply(html, file, page));
  console.log("ok  " + file);
}

/* páginas institucionais (texto em scripts/legal.js), montadas a partir do atendimento.html */
const LEGAL = require("./legal")(cfg);
{
  const base = read("atendimento.html");
  const st = `<style>
.page{max-width:900px;margin:0 auto;padding:36px 6vw 90px}
.crumbs{font-size:.88rem;color:var(--muted);margin-bottom:18px}.crumbs a:hover{color:var(--ice)}.crumbs span{margin:0 8px;opacity:.6}
.ptitle{margin-bottom:26px;padding-bottom:14px;border-bottom:1px solid #16345f88}
.ptitle h1{font-size:clamp(2rem,5vw,3rem);line-height:1.05}
.ptitle h1::after{content:"";display:block;width:84px;height:3px;margin-top:10px;background:linear-gradient(90deg,var(--ice),transparent)}
.ptitle p{color:var(--muted);font-size:.95rem;margin-top:8px}
.legal{color:#cfe3f4;line-height:1.75}
.legal h2{font-size:1.25rem;margin:30px 0 10px;color:#fff}
.legal p,.legal ul,.legal ol{margin:0 0 12px}.legal ul,.legal ol{padding-left:22px}.legal li{margin:4px 0}
.legal a{color:var(--ice);text-decoration:underline;text-underline-offset:3px}
.legal .upd{color:var(--muted);font-size:.85rem;margin-top:28px}
</style>`;
  for (const [slug, L] of Object.entries(LEGAL)) {
    let html = base.replace(/<style>[\s\S]*?<\/style>/, () => st);
    html = html.replace(/<main[\s\S]*?<\/main>/, () => `<main class="page" id="conteudo" tabindex="-1">
  <div class="crumbs"><a href="/">Home</a><span>/</span><b style="color:var(--text);font-weight:500">${esc(L.h1)}</b></div>
  <div class="ptitle"><h1>${esc(L.h1)}</h1><p>${esc(L.sub)}</p></div>
  <div class="legal">${L.html}</div>
</main>`);
    html = html.replace(/<\/html>[\s\S]*$/, "</html>\n");
    write(slug + ".html", apply(html, slug + ".html", { path: "/" + slug, title: L.title, description: L.description }));
    console.log("ok  " + slug + ".html");
  }
}

/* uma página estática por produto, a partir do modelo produto.html */
const tpl = read("produto.html");
const dir = path.join(root, "produto");
fs.mkdirSync(dir, { recursive: true });
for (const f of fs.readdirSync(dir)) if (f.endsWith(".html")) fs.unlinkSync(path.join(dir, f));   // remove os de produtos que saíram do catálogo
for (const p of CATALOG.items) {
  const name = p.title || ("Mousepad " + p.name);
  const page = {
    path: "/produto/" + p.id, title: `${name} | Avalanche Gaming`,
    description: `${p.short} ${new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(CATALOG.price)} com frete grátis e pagamento por Pix ou cartão.`,
    image: `/images/og-${p.id}.jpg`, imageAlt: name, ogType: "product",
    extraMeta: [`<meta property="product:price:amount" content="${Number(CATALOG.price).toFixed(2)}">`, `<meta property="product:price:currency" content="BRL">`],
    jsonld: [productLd(p)]
  };
  let html = apply(tpl, "produto.html", page);
  html = html.replace(/<!--pid:start-->[\s\S]*?<!--pid:end-->/,
    `<!--pid:start--><link rel="preload" as="image" href="${p.webp || p.img}" type="image/webp" fetchpriority="high"><script>window.__PRODUCT_ID__=${JSON.stringify(p.id)};</script><!--pid:end-->`);
  write(`produto/${p.id}.html`, html);
  console.log("ok  produto/" + p.id + ".html");
}

/* feed de produtos para o Google Merchant Center (Compras gratuito): /feed.txt */
{
  const cols = ["id", "title", "description", "link", "image_link", "additional_image_link", "availability", "price", "brand", "condition", "identifier_exists", "shipping", "product_type"];
  const clean = v => String(v == null ? "" : v).replace(/[\t\r\n]+/g, " ").trim();
  const cols2 = cols.concat(["item_group_id", "color", "size", "gender", "age_group", "google_product_category"]);
  const rows = [];
  for (const p of CATALOG.items) {
    const real = (p.gallery || []).filter(x => !x.ill && !x.art).map(x => abs(x.src));
    const imgs = (real.length ? real : [abs(p.webp || p.img)]);
    const price = CATALOG.price.toFixed(2) + " BRL", ship = "BR::Correios:0.00 BRL";
    if (p.sizes) {                                   // roupa: uma linha por tamanho
      const gal = (p.gallery || []).map(x => abs(x.src));
      for (const z of p.sizes)
        rows.push([p.id + "-" + z, p.title + " " + p.name + " | " + z, [p.short].concat(p.long || []).join(" ") + " Tamanho " + z + ".", abs("/produto/" + p.id), abs(p.webp || p.img), gal.slice(0, 4).join(","),
          ((p.sizeStock || {})[z] > 0 ? "in_stock" : "out_of_stock"), price, cfg.name, "new", "no", ship, "Camisas", p.id, "Preto", z, "unisex", "adult", "Apparel & Accessories > Clothing > Shirts & Tops"].map(clean).join("\t"));
    } else {
      rows.push([p.id, "Mousepad Gamer " + p.name + " 80x40 cm | " + cfg.name, [p.short].concat(p.long || []).join(" ") + " Tamanho 80 x 40 cm, borda costurada, base antiderrapante.",
        abs("/produto/" + p.id), imgs[0], imgs.slice(1, 5).join(","), (p.stock > 0 ? "in_stock" : "out_of_stock"), price, cfg.name, "new", "no", ship, "Mousepads", "", "", "", "", "", "Electronics > Electronics Accessories > Computer Accessories > Mouse Pads"].map(clean).join("\t"));
    }
  }
  write("feed.txt", cols2.join("\t") + "\n" + rows.join("\n") + "\n");
  console.log("ok  feed.txt (" + rows.length + " produtos)");
}

/* sitemap e robots */
const today = new Date().toISOString().slice(0, 10);
const urls = [["/", "1.0", "weekly"], ["/produtos", "0.9", "weekly"], ["/mousepads", "0.9", "weekly"], ["/camisas", "0.9", "weekly"], ...CATALOG.items.map(p => ["/produto/" + p.id, "0.8", "monthly"]), ["/campeonatos", "0.7", "weekly"], ["/atendimento", "0.5", "monthly"], ...Object.keys(LEGAL).map(k => ["/" + k, "0.3", "yearly"])];
write("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
  urls.map(([u, pr, fr]) => `  <url><loc>${abs(u)}</loc><lastmod>${today}</lastmod><changefreq>${fr}</changefreq><priority>${pr}</priority></url>`).join("\n") + `\n</urlset>\n`);
write("robots.txt", `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /campeonato-admin\nDisallow: /atendimento-admin\nDisallow: /newsletter-admin\nDisallow: /conta
Disallow: /order\nDisallow: /api/\n\nSitemap: ${abs("/sitemap.xml")}\n`);
console.log("ok  sitemap.xml e robots.txt (domínio: " + SITE + ")");
