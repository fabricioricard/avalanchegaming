/* Menu de celular (hambúrguer) e rolagem suave até as seções, sem #hash na URL */
(function(){
  var nav = document.querySelector("header nav"), menu = nav && nav.querySelector(".menu");
  if(menu){
    var b = document.createElement("button");
    b.type = "button"; b.className = "burger"; b.setAttribute("aria-label", "Abrir menu"); b.setAttribute("aria-expanded", "false"); b.setAttribute("aria-controls", "menu");
    b.innerHTML = "<span></span><span></span><span></span>";
    menu.id = "menu"; nav.appendChild(b);
    var set = function(on){
      menu.classList.toggle("open", on); b.setAttribute("aria-expanded", String(on));
      b.setAttribute("aria-label", on ? "Fechar menu" : "Abrir menu"); document.body.classList.toggle("menu-open", on);
    };
    b.addEventListener("click", function(){ set(!menu.classList.contains("open")); });
    menu.addEventListener("click", function(e){ if(e.target.closest("a")) set(false); });
    /* tocar fora do menu fecha */
    document.addEventListener("click", function(e){ if(menu.classList.contains("open") && !e.target.closest("#menu") && !e.target.closest(".burger")) set(false); });
    document.addEventListener("keydown", function(e){ if(e.key === "Escape" && menu.classList.contains("open")){ set(false); b.focus(); } });
    matchMedia("(min-width:901px)").addEventListener("change", function(m){ if(m.matches) set(false); });
    /* marca a página atual */
    var p = location.pathname.replace(/\/+$/, "") || "/";
    menu.querySelectorAll("a.l").forEach(function(a){
      var h = (a.getAttribute("href") || "").split("#")[0].replace(/\/+$/, "");
      if(h && h !== "" && (p === h || p.indexOf(h + "/") === 0)) a.setAttribute("aria-current", "page");
    });
  }

  /* links para seções da página inicial: rola suave e não deixa #hash na URL */
  document.addEventListener("click", function(e){
    var l = e.target.closest("a[href]"); if(!l || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || l.target === "_blank") return;
    var h = l.getAttribute("href"), home = (location.pathname.replace(/\/+$/, "") || "/") === "/";
    var m = h.match(/^(\/index\.html|\/)?#(.*)$/);
    if(!m || (m[1] && !home)) return;             /* /#como em outra página: deixa navegar */
    var id = m[2];
    if(!id){ if(l.classList.contains("logo")){ e.preventDefault(); scrollTo({top:0, behavior:"smooth"}); } return; }
    var t = document.getElementById(id); if(!t) return;
    e.preventDefault(); t.scrollIntoView({behavior:"smooth"});
    if(t.hasAttribute("tabindex")) t.focus({preventScroll:true});
    if(location.hash) history.replaceState(null, "", location.pathname + location.search);
  });

  /* chega em /#como vindo de outra página: rola até a seção e limpa o hash */
  if(location.hash.length > 1){
    var t = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if(t) addEventListener("load", function(){ t.scrollIntoView(); history.replaceState(null, "", location.pathname + location.search); });
  }
})();

/* "Entrar" vira "Minha conta" quando há sessão */
(function(){
  var a = document.querySelector('header nav .menu a[href="/conta"]'); if(!a) return;
  var c = null; try{ c = sessionStorage.getItem("acct"); }catch(e){}
  if(c === "1") a.textContent = "Minha conta";
  fetch("/api/conta",{cache:"no-store"}).then(function(r){return r.json();}).then(function(d){
    a.textContent = d.user ? "Minha conta" : "Entrar";
    try{ sessionStorage.setItem("acct", d.user ? "1" : "0"); }catch(e){}
  }).catch(function(){});
})();

/* chat de atendimento */
(function(){ var s = document.createElement("script"); s.src = "/chat.js"; s.defer = true; document.head.appendChild(s); })();

/* botão "Comprar" do topo: se só um produto tem estoque, vai direto para ele; senão abre a lista (/produtos) */
(function(){
  var cta = document.querySelector("header nav a.btn.sm[href='/produtos']"); if(!cta || !window.fetch) return;
  fetch("/api/checkout", {cache:"no-store"}).then(function(r){ return r.ok ? r.json() : null; }).then(function(d){
    if(!d || typeof d !== "object") return;
    var ids = Object.keys(d).filter(function(k){ return /^[a-z0-9-]+$/.test(k) && Number(d[k]) > 0; });
    if(ids.length === 1) cta.setAttribute("href", "/produto/" + ids[0]);
  }).catch(function(){});
})();
