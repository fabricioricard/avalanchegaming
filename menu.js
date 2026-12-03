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
