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
  ["/campeonato", "Campeonato"]
];
const navBlock = `<div class="menu">\n` + MENU.map(([h, t]) => `      <a class="l" href="${h}">${t}</a>`).join("\n") + `\n    </div>`;
const footBlock = `<ul>` + MENU.map(([h, t]) => `<li><a href="${h}">${h === "/conta" ? "Minha conta" : t}</a></li>`).join("") + `</ul>`;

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
  (o.jsonld || []).forEach((j, i) => L.push(`<script type="application/ld+json" id="ld-${i}">${json(j)}</script>`));
  return L.join("\n");
}

const organization = {
  "@context": "https://schema.org", "@type": "Organization", name: cfg.name, url: SITE + "/",
  logo: abs("/icon-512.png"), taxID: cfg.cnpj, sameAs: [cfg.instagram, cfg.x].filter(Boolean)
};
const website = { "@context": "https://schema.org", "@type": "WebSite", name: cfg.name, url: SITE + "/", inLanguage: "pt-BR" };

function productLd(p) {
  return {
    "@context": "https://schema.org", "@type": "Product",
    name: "Mousepad " + p.name, description: p.short, sku: "AVL-" + p.id.toUpperCase(),
    image: [abs(p.webp || p.img)], brand: { "@type": "Brand", name: cfg.name },
    offers: {
      "@type": "Offer", url: abs("/produto/" + p.id), priceCurrency: "BRL", price: Number(CATALOG.price).toFixed(2),
      availability: p.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock", itemCondition: "https://schema.org/NewCondition",
      seller: { "@type": "Organization", name: cfg.name },
      shippingDetails: {
        "@type": "OfferShippingDetails", shippingRate: { "@type": "MonetaryAmount", value: "0", currency: "BRL" },
        shippingDestination: { "@type": "DefinedRegion", addressCountry: "BR" }
      }
    }
  };
}

/* ---------- páginas ---------- */
const PAGES = {
  "index.html": {
    path: "/", title: "Avalanche Gaming | Mousepads e Camisas Gamer",
    description: "Mousepads gamer da coleção Avalanche: Lobo de Gelo e Dragão de Gelo por R$ 99, com borda costurada, frete grátis pelos Correios e pagamento por Pix.",
    jsonld: [organization, website]
  },
  "produtos.html": {
    path: "/produtos", title: "Mousepads gamer | Avalanche Gaming",
    description: "Veja os mousepads gamer da coleção Avalanche, com arte exclusiva e borda costurada. R$ 99 com frete grátis e pagamento por Pix."
  },
  "campeonato.html": {
    path: "/campeonato", title: "Campeonato de League of Legends | Avalanche Gaming",
    description: "Campeonato de League of Legends 5v5 com inscrição gratuita. O time campeão leva mousepads da Avalanche Gaming. Veja as vagas, a chave e o ranking.",
    imageAlt: "Campeonato de League of Legends da Avalanche Gaming"
  },
  "atendimento.html": {
    path: "/atendimento", title: "Atendimento ao cliente | Avalanche Gaming",
    description: "Tire dúvidas sobre pedidos, frete, pagamento por Pix e garantia dos mousepads Avalanche Gaming. Fale com a gente pelo chat."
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
  html = replaceBlock(html, "foot", footBlock, file);
  return html;
}

for (const [file, page] of Object.entries(PAGES)) {
  if (!fs.existsSync(path.join(root, file))) { console.log("  (pulando " + file + ", ainda não existe)"); continue; }
  let html = read(file);
  if (file === "produto.html") html = html.replace(/<!--pid:start-->[\s\S]*?<!--pid:end-->/, "<!--pid:start--><!--pid:end-->");
  write(file, apply(html, file, page));
  console.log("ok  " + file);
}

/* uma página estática por produto, a partir do modelo produto.html */
const tpl = read("produto.html");
const dir = path.join(root, "produto");
fs.mkdirSync(dir, { recursive: true });
for (const f of fs.readdirSync(dir)) if (f.endsWith(".html")) fs.unlinkSync(path.join(dir, f));   // remove os de produtos que saíram do catálogo
for (const p of CATALOG.items) {
  const name = "Mousepad " + p.name;
  const page = {
    path: "/produto/" + p.id, title: `${name} | Avalanche Gaming`,
    description: `${p.short} ${new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(CATALOG.price)} com frete grátis e pagamento por Pix.`,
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

/* sitemap e robots */
const today = new Date().toISOString().slice(0, 10);
const urls = [["/", "1.0", "weekly"], ["/produtos", "0.9", "weekly"], ...CATALOG.items.map(p => ["/produto/" + p.id, "0.8", "monthly"]), ["/campeonato", "0.7", "weekly"]];
write("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
  urls.map(([u, pr, fr]) => `  <url><loc>${abs(u)}</loc><lastmod>${today}</lastmod><changefreq>${fr}</changefreq><priority>${pr}</priority></url>`).join("\n") + `\n</urlset>\n`);
write("robots.txt", `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /campeonato-admin\nDisallow: /atendimento-admin\nDisallow: /newsletter-admin\nDisallow: /conta
Disallow: /order\nDisallow: /api/\n\nSitemap: ${abs("/sitemap.xml")}\n`);
console.log("ok  sitemap.xml e robots.txt (domínio: " + SITE + ")");
