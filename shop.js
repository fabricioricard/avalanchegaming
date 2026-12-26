/* Utilidades compartilhadas das páginas de produtos */
const $ = s => document.querySelector(s);
const brl = v => Number(v).toLocaleString("pt-BR", {style:"currency", currency:"BRL"});
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

function getCart(){ try{ return JSON.parse(localStorage.getItem("cart") || "{}") || {}; }catch(_){ return {}; } }
function setCart(c){ try{ localStorage.setItem("cart", JSON.stringify(c)); }catch(_){} showCount(); }
function showCount(){ const n = Object.values(getCart()).reduce((a,b)=>a+(Number(b)||0),0); const el = $("#count"); if(el) el.textContent = n; }
/* estoque: vem do servidor (/api/checkout). Se não carregar, o site segue normal e o servidor confere no pedido. */
let STOCK = null;
function loadStock(){
  return fetch("/api/checkout", {cache:"no-store"}).then(r => r.ok ? r.json() : null).then(d => {
    STOCK = d && typeof d === "object" ? d : null;
    if(STOCK){ const c = getCart(); let ch = false; for(const id in c){ if(STOCK[id] != null && c[id] > STOCK[id]){ if(STOCK[id] > 0) c[id] = STOCK[id]; else delete c[id]; ch = true; } } if(ch) setCart(c); }
    return STOCK;
  }).catch(() => null);
}
const stockOf = id => (STOCK && STOCK[id] != null) ? STOCK[id] : Infinity;
function addToCart(id, qty){ const c = getCart(); c[id] = Math.min(10, stockOf(id), (c[id]||0) + (qty||1)); if(c[id] > 0) setCart(c); }
function toast(t){ const el = $("#toast"); if(!el) return; el.textContent = t; el.classList.add("on"); clearTimeout(toast.t); toast.t = setTimeout(()=>el.classList.remove("on"), 2400); }

(function init(){
  const y = $("#year"); if(y) y.textContent = new Date().getFullYear();
  showCount();
  let id = null; try{ id = localStorage.getItem("lastOrder"); }catch(_){}
  const a = $("#myOrder");
  if(id && a){ a.href = "/order?id=" + encodeURIComponent(id); a.style.display = ""; }
  const t = $("#top");
  if(t){ addEventListener("scroll", () => t.classList.toggle("on", scrollY > 500), {passive:true}); t.onclick = () => scrollTo({top:0, behavior:"smooth"}); }
})();

/* estrelas: avg de 0 a 5 */
function starsHtml(avg){ const p = Math.max(0, Math.min(100, Math.round(Number(avg||0) / 5 * 100))); return `<span class="stars" style="--p:${p}%" role="img" aria-label="${Number(avg||0).toLocaleString("pt-BR")} de 5 estrelas">★★★★★</span>`; }

/* <picture> com WebP e PNG de reserva, com width/height reais (evita pulo de layout) */
function picHtml(p, o){
  o = o || {};
  const alt = o.alt == null ? (p.title || "Mousepad " + p.name) : o.alt;
  const w = p.w || 1376, h = p.h || 768;
  return `<picture>${p.webp ? `<source type="image/webp" srcset="${esc(p.webp)}">` : ""}<img src="${esc(p.img)}" alt="${esc(alt)}" width="${w}" height="${h}" decoding="async"${o.eager ? ' fetchpriority="high"' : ' loading="lazy"'}${o.cls ? ` class="${o.cls}"` : ""}></picture>`;
}
