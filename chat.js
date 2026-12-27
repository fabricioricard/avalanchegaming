/* Chat de atendimento (carregado pelo menu.js em todas as páginas da loja) */
(function(){
  if(window.__avchat) return; window.__avchat = 1;
  var css = '#avc-b{position:fixed;right:16px;bottom:84px;z-index:55;width:56px;height:56px;border-radius:50%;border:1px solid #7fdcff;background:linear-gradient(135deg,#7fdcff,#2b8cff);color:#021021;cursor:pointer;box-shadow:0 8px 30px #000a,0 0 24px #4cc3ff55;display:flex;align-items:center;justify-content:center}'
  +'#avc-b svg{width:26px;height:26px}#avc-b i{position:absolute;top:-2px;right:-2px;width:14px;height:14px;border-radius:50%;background:#ff4d6a;border:2px solid #040a16;display:none}'
  +'#avc{position:fixed;right:16px;bottom:16px;z-index:95;width:min(380px,calc(100vw - 24px));height:min(560px,calc(100vh - 32px));display:none;flex-direction:column;background:#061226;border:1px solid #16345f;border-radius:18px;box-shadow:0 20px 60px #000c,0 0 40px #4cc3ff30;overflow:hidden;font-family:Inter,system-ui,sans-serif;color:#eaf6ff}'
  +'#avc.on{display:flex}#avc header{position:static;height:auto;padding:14px 16px;display:flex;align-items:center;gap:10px;background:linear-gradient(180deg,#0a1d38,#071428);border-bottom:1px solid #16345f}'
  +'#avc header b{font-family:Oswald,Impact,sans-serif;letter-spacing:.06em;text-transform:uppercase;font-size:1rem;display:block}#avc header small{color:#8fb2d0;font-size:.76rem}'
  +'#avc header button{margin-left:auto;background:#0a1f3f;border:1px solid #16345f;border-radius:50%;width:44px;height:44px;flex:none;color:#cfe9ff;font-size:1.7rem;cursor:pointer;line-height:1;padding:0}'
  +'#avc-m{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:14px 12px 14px 14px;display:flex;flex-direction:column;gap:10px;scrollbar-width:thin;scrollbar-color:#2b6cb0 transparent}'
  +'#avc-m::-webkit-scrollbar{width:8px}#avc-m::-webkit-scrollbar-track{background:transparent;margin:6px 0}#avc-m::-webkit-scrollbar-thumb{background:#1d4f8f;border-radius:8px;border:2px solid #061226}#avc-m::-webkit-scrollbar-thumb:hover{background:#2b8cff}'
  +'.avm{max-width:86%;padding:10px 13px;border-radius:14px;font-size:.92rem;line-height:1.45;white-space:pre-wrap;word-wrap:break-word}'
  +'.avm.user{align-self:flex-end;background:linear-gradient(135deg,#2b8cff,#1a62c4);color:#fff;border-bottom-right-radius:4px}'
  +'.avm.ai,.avm.agent{align-self:flex-start;background:#0f2a4d;border:1px solid #16345f;border-bottom-left-radius:4px}'
  +'.avm.agent{border-color:#7fdcff}.avm small{display:block;color:#7fdcff;font-size:.68rem;text-transform:uppercase;letter-spacing:.08em;margin-bottom:2px}'
  +'.avm.sys{align-self:center;background:none;color:#8fb2d0;font-size:.78rem;text-align:center;max-width:94%}'
  +'#avc-c{display:flex;flex-wrap:wrap;gap:6px;padding:2px 0 4px;align-self:stretch}#avc-c button{background:#0a1f3f;border:1px solid #2b8cff88;color:#cfe9ff;border-radius:999px;padding:8px 13px;font-size:.82rem;text-align:left;cursor:pointer;font-family:inherit}#avc-c button:hover{border-color:#7fdcff}'
  +'#avc-h{margin:0;background:#071428;border:0;border-top:1px solid #16345f;color:#7fdcff;padding:10px 14px;font-size:.84rem;cursor:pointer;font-family:inherit;font-weight:600}#avc-h:hover{background:#0a1d38}'
  +'#avc form{display:flex;gap:8px;padding:10px 12px 12px;border-top:1px solid #16345f;background:#071428}'
  +'#avc input{flex:1;min-width:0;padding:11px 13px;border-radius:12px;border:1px solid #16345f;background:#0a1a33;color:#eaf6ff;font-size:1rem;outline:none;font-family:inherit}#avc input:focus{border-color:#7fdcff}'
  +'#avc form button{border:0;border-radius:12px;padding:0 16px;background:linear-gradient(135deg,#7fdcff,#2b8cff);color:#021021;font-weight:700;cursor:pointer}'
  +'@media(max-width:560px){#avc{top:8px;right:8px;bottom:8px;left:8px;width:auto;height:auto}#avc-b{bottom:80px}}';
  var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
  var ls = { get:function(k){ try{return localStorage.getItem(k)||"";}catch(e){return "";} }, set:function(k,v){ try{localStorage.setItem(k,v);}catch(e){} } };
  var cid = ls.get("avc_cid"), last = -1, status = "ai", timer = null, opened = false;
  var b = document.createElement("button"); b.id = "avc-b"; b.setAttribute("aria-label","Abrir chat de atendimento");
  b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H8l-5 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg><i></i>';
  var w = document.createElement("div"); w.id = "avc"; w.setAttribute("role","dialog"); w.setAttribute("aria-label","Chat de atendimento");
  w.innerHTML = '<header><div><b>Atendimento</b><small id="avc-s">Assistente automático · atendente se precisar</small></div><button id="avc-x" aria-label="Fechar chat">×</button></header><div id="avc-m" aria-live="polite"></div><button id="avc-h">Falar com um atendente</button><form id="avc-f"><input id="avc-i" maxlength="500" placeholder="Digite sua mensagem…" autocomplete="off" aria-label="Mensagem"><button>Enviar</button></form>';
  document.body.appendChild(b); document.body.appendChild(w);
  var M = w.querySelector("#avc-m"), I = w.querySelector("#avc-i"), dot = b.querySelector("i");
  function add(m){ if(m.n <= last) return; last = m.n; var d = document.createElement("div"); d.className = "avm " + m.from;
    d.innerHTML = (m.from==="agent" ? "<small>Atendente</small>" : "") ; d.appendChild(document.createTextNode(m.text)); M.appendChild(d); M.scrollTop = M.scrollHeight;
    if(!opened && (m.from==="ai"||m.from==="agent")) dot.style.display = "block"; }
  function setStatus(s){ status = s; w.querySelector("#avc-h").style.display = s==="human" ? "none" : "block";
    w.querySelector("#avc-s").textContent = s==="human" ? "Atendente humano · respondemos aqui" : "Assistente automático · atendente se precisar"; }
  function welcome(){ if(!M.children.length){ var d = document.createElement("div"); d.className="avm ai"; d.textContent = "Oi! Sou o atendimento automático da Avalanche Gaming. Escolha um assunto abaixo ou escreva sua dúvida. Se eu não resolver, chamo um atendente."; M.appendChild(d); } }
  function call(method, body){
    var url = "/api/chat" + (method==="GET" ? "?cid="+encodeURIComponent(cid)+"&after="+last : "");
    return fetch(url, method==="GET" ? {cache:"no-store"} : {method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)}).then(function(r){ return r.json().then(function(d){ if(!r.ok) throw new Error(d.error||"Erro"); return d; }); });
  }
  function apply(d){ if(d.cid && d.cid!==cid){ cid = d.cid; ls.set("avc_cid", cid); } (d.messages||[]).forEach(add); if(d.status) setStatus(d.status); }
  function poll(){ if(!cid) return; call("GET").then(apply).catch(function(){}); }
  var topicsLoaded = false;
  function loadTopics(){ if(topicsLoaded) return; topicsLoaded = true;
    fetch("/api/chat?topics=1",{cache:"no-store"}).then(function(r){return r.json();}).then(function(d){
      var box = w.querySelector("#avc-c"); if(!box){ box = document.createElement("div"); box.id = "avc-c"; M.insertBefore(box, M.children[1] || null); } (d.topics||[]).forEach(function(t){ var x = document.createElement("button"); x.type = "button"; x.textContent = t.title; x.onclick = function(){ send("", false, t.id, t.title); }; box.appendChild(x); });
    }).catch(function(){ topicsLoaded = false; }); }
  function send(text, human, topic, label){
    var tmp = null;
    if(text || label){ tmp = document.createElement("div"); tmp.className = "avm user"; tmp.textContent = text || label; tmp.dataset.tmp = "1"; M.appendChild(tmp); M.scrollTop = M.scrollHeight; }
    call("POST",{cid:cid,text:text,after:last,action:human?"human":(topic?"topic":"send"),id:topic}).then(function(d){ if(tmp) tmp.remove(); apply(d); })
      .catch(function(e){ if(tmp) tmp.remove(); var d = document.createElement("div"); d.className="avm sys"; d.textContent = e.message || "Não foi possível enviar."; M.appendChild(d); });
  }
  /* celular: o chat acompanha a área realmente visível (barra do navegador e teclado), senão o X sai da tela */
  function fit(){ var v = window.visualViewport;
    if(!v || !opened || innerWidth > 560){ w.style.top = w.style.height = w.style.bottom = ""; return; }
    w.style.top = (v.offsetTop + 8) + "px"; w.style.height = Math.max(240, v.height - 16) + "px"; w.style.bottom = "auto"; }
  if(window.visualViewport){ visualViewport.addEventListener("resize", fit); visualViewport.addEventListener("scroll", fit); }
  function open(on){ opened = on; w.classList.toggle("on",on); b.style.display = on ? "none" : "flex";
    fit();
    if(on){ dot.style.display="none"; welcome(); loadTopics(); if(cid && last<0) poll(); setStatus(status); setTimeout(function(){ I.focus(); },50); clearInterval(timer); timer = setInterval(poll, 4000); }
    else { clearInterval(timer); timer = setInterval(poll, 20000); } }
  b.onclick = function(){ open(true); }; w.querySelector("#avc-x").onclick = function(){ open(false); };
  w.querySelector("#avc-h").onclick = function(){ send("", true); };
  w.querySelector("#avc-f").onsubmit = function(e){ e.preventDefault(); var t = I.value.trim(); if(!t) return; I.value = ""; send(t,false); };
  document.addEventListener("keydown", function(e){ if(e.key==="Escape" && opened) open(false); });
  window.avcOpen = function(){ open(true); };
  document.querySelectorAll("[data-open-chat]").forEach(function(a){ a.addEventListener("click", function(e){ e.preventDefault(); open(true); }); });
  if(cid) timer = setInterval(poll, 20000);
})();
