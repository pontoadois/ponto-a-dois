/* ============================================================
   Ponto a Dois — Lógica do jogo
   JavaScript puro. Sem frameworks.
   Estrutura de dados em arrays/objetos para fácil edição.
   ============================================================ */

(function () {
  "use strict";

  /* ============================================================
     1. DADOS — vêm de cards.js (window.EntreNosData)
     Para editar o conteúdo, mexa em cards.js.
     ============================================================ */
  const D = window.EntreNosData;
  if (!D) { console.error("cards.js não foi carregado."); return; }
  const CATEGORIES = D.categories;
  const INTENSITIES = D.intensities;
  const INT_ORDER = ["leve", "picante", "intenso"];
  const PREMIUM_CATS = D.premiumCats || [];
  const COMING_SOON = ["posicoes"]; // categorias que ainda não abriram: aparecem com cadeado e "Em breve"

  function formatLabel(value) {
    if (value === null || value === undefined) return "";
    const str = String(value).trim();
    if (!str) return "";
    return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
  }

  const ART_DEFAULT = "img/posicao.png"; // ilustração padrão das cartas de Posições

  function positionImageUrl(p) {
    if (!p.image) return "";
    if (/^https?:\/\//i.test(p.image)) return p.image; // URL completa
    return D.positionImageBase ? D.positionImageBase + p.image : "";
  }

  /* ============================================================
     3. ESTADO + localStorage
     ============================================================ */
  const STORAGE_KEY = "entre-nos-settings-v1";

  const defaultSettings = {
    categories: [],   // nada vem marcado: quem joga escolhe
    catsVersion: 3,
    intensities: ["leve", "picante"],
    depths: ["leve", "picante"],   // níveis de Fé e Família
    mode: "livre",   // "livre" | "noite"
    track: "casal",   // aba do Jogo livre: "casal" | "fe"
    player1: "",   // Ele (o homem)
    player2: "",   // Ela (a mulher)
  };

  let state = {
    settings: loadSettings(),
    // jogo
    deck: [],        // baralho filtrado atual
    drawIndex: 0,    // próxima posição do deck embaralhado
    round: 1,
    mode: "livre",
    reserve: {},     // cartas extras por etapa (Noite de Encontro)
    ended: false,
    turnsPlayed: 0,  // cada jogada concluída; 2 jogadas = 1 rodada
    turn: 1,         // 1 ou 2
    currentCard: null,
  };

  function loadSettings() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return { ...defaultSettings };
      const parsed = JSON.parse(raw);
      const merged = { ...defaultSettings, ...parsed };
      if (!Array.isArray(merged.depths) || !merged.depths.length) merged.depths = ["leve", "picante"];
      // Migração: categorias antigas "romance", "picante" e "surpresa" foram removidas
      if (Array.isArray(merged.categories)) {
        const removed = ["romance", "picante", "surpresa"];
        const hasOld = merged.categories.some((c) => removed.includes(c));
        if (hasOld) {
          merged.categories = merged.categories.filter((c) => !removed.includes(c));
          if (!merged.categories.includes("intimidade")) merged.categories.push("intimidade");
        }
      }
      // Migração v2: "beijos" virou "carinho" e "desafios" virou "diversao";
      // "conexao" é nova e entra automaticamente
      if (Array.isArray(merged.categories)) {
        const map = { beijos: "carinho", desafios: "diversao" };
        const hadOld = merged.categories.some((c) => map[c]);
        merged.categories = Array.from(new Set(merged.categories.map((c) => map[c] || c)));
        if (hadOld && !merged.categories.includes("conexao")) merged.categories.unshift("conexao");
        merged.categories = merged.categories.filter((c) => CATEGORIES.some((x) => x.id === c));
        if (!merged.categories.length) merged.categories = [...defaultSettings.categories];
      }
      // Migração v3: a categoria "verdade" (Verdade ou Desafio) entra para quem já tinha configuração
      if ((parsed.catsVersion || 0) < 3) {
        if (!merged.categories.includes("verdade")) merged.categories.push("verdade");
        merged.catsVersion = 3;
      }
      if (merged.mode !== "livre" && merged.mode !== "noite") merged.mode = "livre";
      // Migração: antes havia um único nível cumulativo ("intensity"); agora é uma lista de níveis
      if (!Array.isArray(parsed.intensities)) {
        const idx = INT_ORDER.indexOf(parsed.intensity);
        merged.intensities = idx >= 0 ? INT_ORDER.slice(0, idx + 1) : [...defaultSettings.intensities];
      }
      merged.intensities = INT_ORDER.filter((i) => merged.intensities.includes(i));
      if (!merged.intensities.length) merged.intensities = [...defaultSettings.intensities];
      delete merged.intensity;
      delete merged.couple;
      delete merged.man; // a escolha "quem é o homem" foi substituída pelos campos Ele e Ela
      return merged;
    } catch {
      return { ...defaultSettings };
    }
  }

  function saveSettings() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.settings));
    } catch { /* ignore */ }
  }

  /* ============================================================
     4. UTILITÁRIOS
     ============================================================ */
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  // Categorias só dos jogos do dia (não aparecem no Jogo livre)
  const EXTRA_CATS = {
    desafio: { id: "desafio", name: "Desafio do casal", icon: '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.4"/></svg>' },
    nossas: { id: "nossas", name: "Nossas cartas", icon: '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="3" width="13" height="18" rx="2.5"/><path d="M14.5 13.5 20 8l1.5 1.5-5.5 5.5-2 .5z"/><path d="M8 8h5M8 11.5h3"/></svg>' },
    cantada: { id: "cantada", name: "Cantada do dia", icon: '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20.5C5 15.5 3 12 3 8.8A4.8 4.8 0 0 1 12 6.5a4.8 4.8 0 0 1 9 2.3c0 3.2-2 6.7-9 11.7Z"/></svg>' },
  };
  function catById(id) { return CATEGORIES.find((c) => c.id === id) || EXTRA_CATS[id]; }
  function intById(id) { return INTENSITIES.find((i) => i.id === id); }

  function showToast(msg, ms = 2200) {
    const t = $("#toast");
    t.textContent = msg;
    t.classList.add("is-show");
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => t.classList.remove("is-show"), ms);
  }

  /* Ajusta dinamicamente o tamanho do texto da carta para evitar overflow
     Adiciona classes `text--small` ou `text--xsmall` quando necessário. */
  function adjustCardText() {
    const el = $("#cardText");
    if (!el) return;
    el.classList.remove("text--small", "text--xsmall");
    // Se couber, nada a fazer
    if (el.scrollHeight <= el.clientHeight) return;

    // Primeiro nível de redução
    el.classList.add("text--small");
    if (el.scrollHeight <= el.clientHeight) return;

    // Segundo nível de redução
    el.classList.remove("text--small");
    el.classList.add("text--xsmall");
  }

  /* ============================================================
     5. NAVEGAÇÃO ENTRE TELAS
     ============================================================ */
  // Telas do jogo exigem login (quando o login está ativo)
  function navigate(target) {
    const A = window.EntreNosAuth;
    if (target === "setup") target = "inicio"; // a antiga tela "Monte o seu jogo" agora vive no Início
    // Quem já está logado nunca volta para a capa: o "Voltar" leva ao Início do app
    if (target === "home" && A && A.enabled && A.getSession && A.getSession() && !A.needs()) target = "inicio";
    if (A && A.enabled && ["game", "inicio", "streak", "perfil", "profile", "prefs", "roleta", "nossas", "encontro", "plano", "planos"].includes(target)) {
      const need = A.needs();
      if (need) { A.setPending(target); goTo(need); return; }
    }
    goTo(target);
  }

  function goTo(screenName) {
    $$(".screen").forEach((s) => s.classList.remove("is-active"));
    const target = $(`.screen[data-screen="${screenName}"]`);
    if (target) target.classList.add("is-active");

    document.body.dataset.screen = screenName;
    if (screenName !== "game") clearWidgets();
    const hook = window.EntreNosHooks && window.EntreNosHooks[screenName];
    if (hook) hook();
    if (screenName === "game") startGame();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  let lastFocus = null;

  function renderHowtoTypes() {
    const ul = $("#howtoTypes");
    if (!ul) return;
    ul.innerHTML = "";
    Object.values(D.formats).forEach((f) => {
      const li = document.createElement("li");
      const n = document.createElement("span");
      n.className = "howto-type-name";
      n.textContent = f.label;
      const t = document.createElement("span");
      t.className = "howto-type-help";
      t.textContent = f.help || "";
      li.append(n, t);
      ul.appendChild(li);
    });
  }

  function openModal(name) {
    const m = $(`.modal[data-modal="${name}"]`);
    if (!m) return;
    lastFocus = document.activeElement;
    m.classList.add("is-open");
    m.setAttribute("aria-hidden", "false");
    const closeBtn = $(".modal-close", m);
    if (closeBtn) closeBtn.focus();
  }
  function closeModal() {
    $$(".modal.is-open").forEach((m) => {
      m.classList.remove("is-open");
      m.setAttribute("aria-hidden", "true");
    });
    if (lastFocus && lastFocus.focus) lastFocus.focus();
    lastFocus = null;
  }

  /* ============================================================
     6. TELA DE CONFIGURAÇÃO — render e interação
     ============================================================ */

  const CHECK_SVG = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';

  // Ordem de "toque" das categorias: a mais recente vai para o centro do leque
  const touch = {};
  let touchN = 0;
  CATEGORIES.slice().reverse().forEach((c) => { touch[c.id] = ++touchN; });

  function renderFan() {
    const wrap = $("#stFan");
    if (!wrap) return;
    const picks = state.settings.categories
      .filter(inTrack)
      .map((id) => catById(id))
      .filter(Boolean)
      .sort((a, b) => touch[b.id] - touch[a.id])
      .slice(0, 3);
    const [center, left, right] = picks;
    const card = (cat, cls) =>
      cat
        ? `<div class="fan-card ${cls}">${cat.icon}<span>${cat.name}</span></div>`
        : "";
    wrap.innerHTML = card(left, "fan-card--l") + card(right, "fan-card--r") + card(center, "fan-card--c is-pop");
  }

  function levelsLabel() {
    const fe = curTrack() === "fe";
    const on = fe ? allowedDepths() : INT_ORDER.filter((i) => state.settings.intensities.includes(i));
    if (on.length === INT_ORDER.length) return "Todos os níveis";
    return on.map((id) => (fe ? DEPTHS : INTENSITIES).find((i) => i.id === id).name).join(" + ");
  }

  function renderSummary() {
    const el = $("#stSummary");
    if (!el) return;
    const n = trackCats().length;
    el.textContent = `${n} ${n === 1 ? "categoria" : "categorias"} · ${levelsLabel()}`;
    renderRecap();
  }

  // Resumo da partida (aparece só no PC e notebook, ao lado do botão Iniciar)
  function renderRecap() {
    const box = $("#stRecap");
    if (!box) return;
    const fe = curTrack() === "fe";
    const cats = state.settings.categories.filter(inTrack).map((id) => catById(id)).filter(Boolean);
    const levels = fe ? allowedDepths() : INT_ORDER.filter((i) => state.settings.intensities.includes(i));
    const usable = cats.filter((c) => !COMING_SOON.includes(c.id)).map((c) => c.id);
    const total = ((D.cards) || []).filter((c) => usable.includes(c.cat) && levels.includes(c.int)).length;
    const lvNames = levels.map((id) => (fe ? DEPTHS : INTENSITIES).find((i) => i.id === id).name);
    const chips = cats.map((c) => `<span class="recap-chip">${c.icon}${c.name}</span>`).join("") || '<span class="recap-empty">Nenhuma categoria marcada</span>';
    box.innerHTML =
      '<span class="st-label">Sua partida</span>' +
      `<div class="recap-row"><b>Categorias</b><div class="recap-chips">${chips}</div></div>` +
      `<div class="recap-row"><b>Clima</b><span>${lvNames.join(" + ") || "—"}</span></div>` +
      `<div class="recap-row"><b>Cartas</b><span>${total ? total + " cartas para jogar" : "As cartas carregam ao iniciar"}</span></div>`;
  }

  // O plano muda a coroa das categorias (quem assina não vê a coroa)
  let isPremium = false;
  function setPremium(v) {
    if (isPremium === !!v) return;
    isPremium = !!v;
    document.dispatchEvent(new CustomEvent("pad-premium", { detail: isPremium }));
    renderSetup();
  }

  const CROWN_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11.562 3.266a.5.5 0 0 1 .876 0L15.39 8.87a1 1 0 0 0 1.516.294L21.183 5.5a.5.5 0 0 1 .798.519l-2.834 10.246a1 1 0 0 1-.956.734H5.81a1 1 0 0 1-.957-.734L2.02 6.02a.5.5 0 0 1 .798-.519l4.276 3.664a1 1 0 0 0 1.516-.294z M5 21h14"/></svg>';

  const prefHidden = (id) => { const P = window.EntreNosPrefs; return !!(P && P.hidden(id)); };
  const prefComfort = () => { const P = window.EntreNosPrefs; return !!(P && P.comfort()); };
  document.addEventListener("pad-prefs-change", () => renderSetup());

  // Fé e Família têm níveis próprios (profundidade da conversa), separados da intensidade do casal
  const DEEP_CATS = ["fe", "familia", "perdao"];
  const isDeep = (id) => DEEP_CATS.includes(id);
  const curTrack = () => (state.settings.track === "fe" ? "fe" : "casal");
  const inTrack = (id) => isDeep(id) === (curTrack() === "fe");
  const trackCats = () => state.settings.categories.filter((c) => inTrack(c) && !prefHidden(c) && !COMING_SOON.includes(c));
  const DEPTHS = [
    { id: "leve", name: "Leve", desc: "Conversa simples e acolhedora" },
    { id: "picante", name: "Profundo", desc: "Mais pessoal e sincero" },
    { id: "intenso", name: "Muito profundo", desc: "De coração aberto, sem pressa" },
  ];

  const LOCK_SVG = '<svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4.5" y="10.5" width="15" height="10" rx="3"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/><circle cx="12" cy="15" r="1.2" fill="currentColor"/></svg>';

  // Correntes soltas e molengas (Posições "Em breve"): elos que seguem uma curva com folga e balançam
  function setupChains(tile) {
    const svg = tile.querySelector(".soon-chains");
    if (!svg) return;
    const NS = "http://www.w3.org/2000/svg";
    const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let w = 0, h = 0, links = [[], []], raf = 0, visible = true;
    const mk = (side) => {
      const g = document.createElementNS(NS, "g");
      g.innerHTML = side
        ? '<rect x="-3" y="-3" width="6" height="6" rx="3" fill="none" stroke="#c4104f" stroke-width="2.4"/>'
        : '<rect x="-7.5" y="-4.5" width="15" height="9" rx="4.5" fill="none" stroke="#fb1669" stroke-width="3"/><path d="M-3 -2.2h6" stroke="#fff7ff" stroke-opacity=".7" stroke-width="1.2" stroke-linecap="round"/>';
      svg.appendChild(g);
      return g;
    };
    const build = () => {
      svg.textContent = "";
      svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
      links = [[], []];
      const n = Math.ceil(Math.hypot(w, h) * 1.15 / 10);
      for (let c = 0; c < 2; c++) for (let i = 0; i < n; i++) links[c].push(mk(i % 2));
      draw(0);
    };
    const draw = (t) => {
      for (let c = 0; c < 2; c++) {
        const x0 = c ? w + 6 : -6, x2 = c ? -6 : w + 6, y0 = -6, y2 = h + 6;
        const sag = h * 0.3 + Math.sin(t * 1.5 + c * 2.1) * h * 0.07;
        const sway = Math.sin(t * 1.1 + c * 1.7) * w * 0.06;
        const x1 = (x0 + x2) / 2 + sway, y1 = (y0 + y2) / 2 + sag;
        const arr = links[c], n = arr.length;
        for (let i = 0; i < n; i++) {
          const u = i / (n - 1), v = 1 - u;
          const x = v * v * x0 + 2 * v * u * x1 + u * u * x2, y = v * v * y0 + 2 * v * u * y1 + u * u * y2;
          const dx = 2 * v * (x1 - x0) + 2 * u * (x2 - x1), dy = 2 * v * (y1 - y0) + 2 * u * (y2 - y1);
          const a = Math.atan2(dy, dx) * 180 / Math.PI;
          arr[i].setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${a.toFixed(1)})`);
        }
      }
    };
    const loop = (ms) => { draw(ms / 1000); raf = visible ? requestAnimationFrame(loop) : 0; };
    new ResizeObserver(() => {
      const nw = tile.clientWidth, nh = tile.clientHeight;
      if (!nw || !nh || (nw === w && nh === h)) return;
      w = nw; h = nh; build();
    }).observe(tile);
    if (!reduce && window.IntersectionObserver) {
      new IntersectionObserver((e) => {
        visible = e[0].isIntersecting;
        if (visible && !raf) raf = requestAnimationFrame(loop);
      }).observe(tile);
    }
  }

  function catTile(cat, locked) {
    const soon = COMING_SOON.includes(cat.id);
    const on = !soon && state.settings.categories.includes(cat.id);
    const art = (D.categoryArt || {})[cat.id] || "";
    const tile = document.createElement("button");
    tile.type = "button";
    tile.className = "st-tile" + (on ? " is-selected" : "");
    tile.dataset.cat = cat.id;
    if (soon) { tile.classList.add("is-soon"); tile.setAttribute("aria-disabled", "true"); }
    tile.setAttribute("aria-pressed", on ? "true" : "false");
    tile.innerHTML = `<span class="st-check">${CHECK_SVG}</span>
      ${locked ? `<span class="st-crown" title="Parte do conteúdo é premium">${CROWN_SVG}</span>` : ""}
      <span class="st-tile-ico">${cat.icon}</span>
      <span class="st-tile-name">${cat.name}</span>
      <span class="st-tile-sub">${cat.sub || ""}</span>
      ${art ? `<img class="tile-art" src="${art}" alt="" loading="lazy" decoding="async">` : ""}
      ${soon ? `<span class="soon-ov"><svg class="soon-chains" aria-hidden="true"></svg><span class="soon-lock"><svg class="ax" width="52" height="52" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="#axLock"/></svg></span><b>Em breve</b></span>` : ""}`;
    if (art) tile.classList.add("has-art");
    if (soon) setupChains(tile);
    tile.addEventListener("click", () => { if (soon) { showToast("Posições chega em breve."); return; } toggleCategory(cat.id); });
    return tile;
  }

  // Escala de níveis (3 passos): usada na intensidade do casal e na profundidade de Fé e Família
  function buildScale(items, on, wrap, fillEl, helpEl, onToggle, prefix) {
    const lockedIds = isPremium ? [] : PREMIUM_LEVELS;
    const idxs = on.map((i) => INT_ORDER.indexOf(i));
    const lo = Math.min(...idxs), hi = Math.max(...idxs);
    wrap.innerHTML = "";
    items.forEach((it, k) => {
      if (prefComfort() && it.id === "intenso") return;
      const sel = on.includes(it.id);
      const lock = lockedIds.includes(it.id);
      const opt = document.createElement("button");
      opt.type = "button";
      opt.className = "st-opt" + (sel ? " is-on" : "") + (lock ? " is-locked" : "");
      opt.dataset.int = it.id;
      opt.setAttribute("role", "checkbox");
      opt.setAttribute("aria-checked", sel ? "true" : "false");
      opt.innerHTML = `<span class="st-lv" aria-hidden="true">${[0, 1, 2].map((n) => `<i class="${n <= k ? "f" : ""}"></i>`).join("")}</span>
        <span class="st-ot"><b>${it.name}</b><small>${it.desc}</small></span>
        <span class="st-ck" aria-hidden="true"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span>`;
      if (lock) {
        opt.insertAdjacentHTML("beforeend", `<span class="st-crown" title="Premium">${CROWN_SVG}</span>`);
        opt.setAttribute("aria-label", it.name + " (Premium)");
        opt.addEventListener("click", () => showToast("Picante e Intenso fazem parte do Premium."));
      } else opt.addEventListener("click", () => onToggle(it.id));
      wrap.appendChild(opt);
    });
    wrap.style.gridTemplateColumns = prefComfort() ? "repeat(2, 1fr)" : "";
    if (fillEl) { fillEl.style.marginLeft = lo * 50 + "%"; fillEl.style.width = (hi - lo) * 50 + "%"; }
    const names = on.map((id) => items.find((i) => i.id === id).name);
    helpEl.textContent = names.length === 1 ? `Só cartas ${names[0]}.${lockedIds.length ? " Os outros níveis são do Premium." : ""}` : `Mistura as cartas de ${names.slice(0, -1).join(", ")} e ${names[names.length - 1]}.`;
  }

  function renderSetup() {
    const catWrap = $("#categoryChips");
    if (!catWrap) return;
    if (!isPremium) { state.settings.intensities = ["leve"]; state.settings.depths = ["leve"]; }
    state.settings.categories = state.settings.categories.filter((c) => !COMING_SOON.includes(c));
    // Categorias (a pessoa marca quantas quiser)
    catWrap.innerHTML = "";
    CATEGORIES.filter((cat) => !prefHidden(cat.id) && inTrack(cat.id)).forEach((cat) => {
      const locked = false;
      catWrap.appendChild(catTile(cat, locked));
    });
    $$("#trackTabs [data-track]").forEach((b) => {
      const on = b.dataset.track === curTrack();
      b.classList.toggle("is-on", on);
      b.setAttribute("aria-selected", on ? "true" : "false");
    });
    const fe = curTrack() === "fe";
    const lbl = $("#lblInt"); if (lbl) lbl.textContent = fe ? "Profundidade" : "Intensidade";
    if (fe) buildScale(DEPTHS, allowedDepths(), $("#intensityGrid"), $("#intFill"), $("#intHelp"), toggleDepth);
    else buildScale(INTENSITIES, allowedInts(), $("#intensityGrid"), $("#intFill"), $("#intHelp"), toggleIntensity);
    const lvlEl = $("#intLevel");
    if (lvlEl) lvlEl.textContent = "";

    renderSummary();

    // Nomes (só atualiza se o campo não está sendo digitado)
    const n1 = $("#player1Name"), n2 = $("#player2Name");
    if (document.activeElement !== n1) n1.value = state.settings.player1;
    if (document.activeElement !== n2) n2.value = state.settings.player2;
  }

  function setTrack(t) {
    state.settings.track = t === "fe" ? "fe" : "casal";
    saveSettings();
    renderSetup();
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest && e.target.closest("#trackTabs [data-track]");
    if (b) setTrack(b.dataset.track);
  });

  function toggleCategory(id) {
    if (COMING_SOON.includes(id)) return;
    const list = state.settings.categories;
    const idx = list.indexOf(id);
    if (idx >= 0) {
      list.splice(idx, 1);
    } else {
      list.push(id);
      touch[id] = ++touchN;
    }
    saveSettings();
    renderSetup();
  }

  function toggleIntensity(id) {
    const list = state.settings.intensities;
    const i = list.indexOf(id);
    if (i >= 0) {
      if (list.length <= 1) { showToast("Escolha ao menos um nível de intensidade."); return; }
      list.splice(i, 1);
    } else {
      list.push(id);
    }
    state.settings.intensities = INT_ORDER.filter((x) => list.includes(x));
    saveSettings();
    renderSetup();
  }

  function toggleDepth(id) {
    const list = state.settings.depths.slice();
    const i = list.indexOf(id);
    if (i >= 0) {
      if (list.length <= 1) { showToast("Escolha ao menos um nível de profundidade."); return; }
      list.splice(i, 1);
    } else list.push(id);
    state.settings.depths = INT_ORDER.filter((x) => list.includes(x));
    saveSettings();
    renderSetup();
  }

  function bindPlayerInputs() {
    [["#player1Name", "player1"], ["#player2Name", "player2"]].forEach(([sel, key]) => {
      const el = $(sel);
      el.addEventListener("input", () => {
        state.settings[key] = el.value.trim();
        el.classList.remove("is-invalid");
        saveSettings();
      });
    });
    $("#freePlay").addEventListener("click", () => play("livre"));
  }

  // Os dois nomes são obrigatórios: "Ele" é o homem e "Ela" é a mulher
  function namesOk() {
    const fields = [["#player1Name", state.settings.player1], ["#player2Name", state.settings.player2]];
    let first = null;
    fields.forEach(([sel, v]) => {
      const el = $(sel);
      const bad = !String(v || "").trim();
      el.classList.toggle("is-invalid", bad);
      if (bad && !first) first = el;
    });
    if (first) {
      showToast("Escreva o nome dele e o nome dela para começar.");
      first.scrollIntoView({ behavior: "smooth", block: "center" });
      first.focus({ preventScroll: true });
      return false;
    }
    return true;
  }

  // Começa uma partida direto do Início. "cats" (opcional) vale só para esta partida.
  function play(mode, cats) {
    if (mode !== "noite" && !(Array.isArray(cats) && cats.length) && !trackCats().length) { showToast("Marque ao menos uma categoria para começar."); return; }
    if (!namesOk()) return;
    state.preset = null;
    state.settings.mode = mode === "noite" ? "noite" : "livre";
    state.playCats = Array.isArray(cats) && cats.length ? cats : null;
    saveSettings();
    navigate("game");
  }

  // Preferências iniciais vindas do formulário (categorias e níveis do Jogo livre).
  // Entram quando o formulário é concluído e uma vez em cada aparelho novo; depois a pessoa muda como quiser.
  function applyPersonalization(onb, force) {
    if (!onb) return;
    const A = window.EntreNosAuth;
    const sess = A && A.getSession && A.getSession();
    const uid = sess ? sess.user.id : "local";
    const FLAG = "ponto-a-dois-onb-applied";
    let done = null;
    try { done = localStorage.getItem(FLAG); } catch { /* ignore */ }
    if (!force && done === uid) return;
    const ids = CATEGORIES.map((c) => c.id);
    const cats = (onb.cats || []).filter((id) => ids.includes(id));
    if (cats.length) state.settings.categories = cats;
    const lv = (onb.levels || []).filter((i) => INT_ORDER.includes(i));
    if (lv.length) state.settings.intensities = lv;
    saveSettings();
    renderSetup();
    try { localStorage.setItem(FLAG, uid); } catch { /* ignore */ }
  }

  // Partidas prontas (Conexão Rápida, Carta Secreta, prévia de carta premium) usam a mesma tela de jogo.
  // preset = { mode, cards, reserve, noOther, onEnd, afterEnd }
  function playPreset(preset) {
    if (!namesOk()) return false;
    state.preset = preset;
    state.playCats = null;
    navigate("game");
    return true;
  }

  // Preenche o seu nome e o do cônjuge nos campos certos (Ele = homem, Ela = mulher), se ainda estiverem vazios
  function prefillPlayers(name, gender, spouse) {
    const mine = gender === "h" ? "player1" : gender === "m" ? "player2" : null;
    const other = gender === "h" ? "player2" : gender === "m" ? "player1" : null;
    let changed = false;
    [[mine, name], [other, spouse]].forEach(([key, val]) => {
      if (key && val && !state.settings[key]) { state.settings[key] = String(val).trim().slice(0, 16); changed = true; }
    });
    if (changed) { saveSettings(); renderSetup(); }
  }

  /* ============================================================
     7. JOGO — baralho, sorteio, formatos e ações
     ============================================================ */

  // Níveis escolhidos pela pessoa (qualquer combinação)
  // Plano gratuito: só o nível Leve. Picante e Intenso (e Profundo / Muito profundo) são do Premium.
  const PREMIUM_LEVELS = ["picante", "intenso"];
  function allowedInts() {
    const l = INT_ORDER.filter((i) => state.settings.intensities.includes(i) && !(prefComfort() && i === "intenso") && (isPremium || !PREMIUM_LEVELS.includes(i)));
    return l.length ? l : ["leve"];
  }

  function allowedDepths() {
    const l = INT_ORDER.filter((i) => (state.settings.depths || ["leve", "picante"]).includes(i) && !(prefComfort() && i === "intenso") && (isPremium || !PREMIUM_LEVELS.includes(i)));
    return l.length ? l : ["leve"];
  }

  function playerName(n) {
    const v = n === 1 ? state.settings.player1 : state.settings.player2;
    return v || `Jogador ${n}`;
  }

  // Jogador 1 é "Ele" (homem) e o jogador 2 é "Ela" (mulher)
  function genderOf(n) {
    return n === 1 ? "h" : "m";
  }

  // Categorias da partida: as da Noite de Encontro ignoram a seleção do jogo livre
  function activeCats() {
    return state.playCats || trackCats();
  }

  // Ajusta "amado(a)" para "amado"/"amada" quando se sabe de quem o texto fala.
  // Cartas para os dois ficam neutras. Se o texto cita {outro}, fala da outra pessoa.
  function agree(str, card, raw) {
    if (!card || cardWho(card) === "ambos") return str;
    const subject = raw.includes("{outro}") ? (state.turn === 1 ? 2 : 1) : state.turn;
    const g = genderOf(subject);
    if (!g) return str;
    return str
      .replace(/\bele\(a\)/g, g === "h" ? "ele" : "ela")
      .replace(/o\(a\)/g, g === "h" ? "o" : "a");
  }

  function genderOk(c, g) {
    return !c.forGender || c.forGender === "ambos" || c.forGender === g;
  }

  // Pega a próxima carta que serve para quem está na vez (cartas "h"/"m" respeitam o gênero)
  function pullCard() {
    const g = genderOf(state.turn);
    while (state.drawIndex < state.deck.length) {
      const i = state.drawIndex;
      if (genderOk(state.deck[i], g)) return state.deck[i];
      const j = state.deck.findIndex((x, idx) => idx > i && genderOk(x, g));
      if (j > -1) { [state.deck[i], state.deck[j]] = [state.deck[j], state.deck[i]]; continue; }
      // Nossas cartas: nenhuma carta serve para esta vez, então a vez passa para quem pode fazer a carta
      if (state.preset && state.preset.keepAll && genderOk(state.deck[i], genderOf(state.turn === 1 ? 2 : 1))) { state.turn = state.turn === 1 ? 2 : 1; return state.deck[i]; }
      state.deck.splice(i, 1); // nenhuma carta restante serve para esta vez
    }
    return null;
  }

  // {atual} = quem está na vez; {outro} = a outra pessoa
  function fillTokens(str, card) {
    if (!str) return "";
    const cur = state.turn;
    const oth = cur === 1 ? 2 : 1;
    const named = str.replace(/\{atual\}/g, playerName(cur)).replace(/\{outro\}/g, playerName(oth));
    return agree(named, card, str);
  }

  function cardWho(c) {
    const f = D.formats[c.fmt];
    return c.who || (f && f.who) || "vez";
  }

  // Cartas ilustradas de posições (geradas de D.positions)
  function positionCards(ints) {
    return D.positions
      .filter((p) => ints.includes(p.int))
      .map((p, i) => ({
        id: "posicoes-img-" + String(i + 1).padStart(2, "0"),
        cat: "posicoes",
        int: p.int,
        fmt: "acao",
        who: "ambos",
        text: p.name + (p.desc ? " — " + p.desc : ""),
        positionImage: positionImageUrl(p),
        positionName: p.name,
      }));
  }

  function cardPool(cats, ints) {
    cats = cats.filter((c) => !COMING_SOON.includes(c));
    const depths = allowedDepths();
    let pool = D.cards.filter((c) => cats.includes(c.cat) && (isDeep(c.cat) ? depths : ints).includes(c.int));
    if (cats.includes("posicoes")) pool = pool.concat(positionCards(ints));
    return pool;
  }

  const hasTag = (c, t) => (c.tags || []).includes(t);

  /* Embaralha evitando repetir o formato em sequência e
     evitando 3 cartas seguidas da mesma categoria. */
  function smartOrder(cards, last) {
    const pool = shuffle(cards);
    const out = [];
    let prev = last || null;
    let prev2 = null;
    while (pool.length) {
      const okFmt = (c) => !prev || c.fmt !== prev.fmt;
      const okCat = (c) => !(prev && prev2 && c.cat === prev.cat && c.cat === prev2.cat);
      let idx = pool.findIndex((c) => okFmt(c) && okCat(c));
      if (idx < 0) idx = pool.findIndex(okFmt);
      if (idx < 0) idx = 0;
      const [pick] = pool.splice(idx, 1);
      out.push(pick);
      prev2 = prev;
      prev = pick;
    }
    return out;
  }

  function buildFreeDeck(last) {
    const pool = cardPool(activeCats(), allowedInts()).filter((c) => !hasTag(c, "fim"));
    return smartOrder(pool, last);
  }

  /* Noite de Encontro: etapas em ordem, ~16 cartas */
  function buildGuidedDeck() {
    const cats = activeCats();
    const allowed = allowedInts();
    const deck = [];
    state.reserve = {};
    let prev = null;

    D.stages.forEach((stage) => {
      const stageCats = stage.cats.filter((c) => cats.includes(c));
      if (!stageCats.length) return;

      let ints = stage.ints.filter((i) => allowed.includes(i));
      if (!ints.length) ints = allowed;

      let pool = cardPool(stageCats, ints).filter((c) =>
        stage.only ? stage.tags.every((t) => hasTag(c, t)) : !hasTag(c, "fim")
      );
      if (!pool.length) return;

      let rest = shuffle(pool);
      const chosen = [];

      // Cartas preferidas da etapa (ex.: "abertura" no aquecimento)
      if (stage.tags && !stage.only) {
        // até 2 cartas preferidas, com formatos diferentes entre si
        const pref = [];
        rest.filter((c) => stage.tags.some((t) => hasTag(c, t))).forEach((c) => {
          if (pref.length < 2 && !pref.some((x) => x.fmt === c.fmt)) pref.push(c);
        });
        pref.forEach((c) => chosen.push(c));
        rest = rest.filter((c) => !pref.includes(c));
      }

      while (chosen.length < stage.n && rest.length) {
        const last = chosen[chosen.length - 1] || prev;
        let idx = rest.findIndex((c) => !last || c.fmt !== last.fmt);
        if (idx < 0) idx = 0;
        chosen.push(rest.splice(idx, 1)[0]);
      }

      if (stage.ascending) {
        chosen.sort((a, b) => INT_ORDER.indexOf(a.int) - INT_ORDER.indexOf(b.int));
      }

      chosen.forEach((c) => deck.push({ ...c, stage: stage.id }));
      state.reserve[stage.id] = rest.map((c) => ({ ...c, stage: stage.id }));
      prev = chosen[chosen.length - 1] || prev;
    });

    return deck;
  }

  /* ---------- "Jogados recentemente" (fica só no aparelho) ---------- */
  const RECENT_KEY = "entre-nos-recent";
  function getRecent() {
    try { return JSON.parse(localStorage.getItem(RECENT_KEY)) || []; } catch { return []; }
  }
  function rememberRecent() {
    const cats = [...activeCats()];
    const mode = state.settings.mode;
    const one = cats.length === 1 ? CATEGORIES.find((c) => c.id === cats[0]) : null;
    const label = mode === "noite" ? "Noite de Encontro" : one ? one.name : "Jogo livre";
    const key = mode + "|" + cats.join(",");
    const list = getRecent().filter((x) => x.key !== key);
    list.unshift({ key, label, cats, mode });
    try { localStorage.setItem(RECENT_KEY, JSON.stringify(list.slice(0, 2))); } catch { /* ignore */ }
  }

  // Usado pelo menu do app: já deixa a configuração pronta antes de abrir a tela
  function applyPlay({ categories, mode }) {
    const valid = (categories || []).filter((id) => CATEGORIES.some((c) => c.id === id));
    if (valid.length) state.settings.categories = valid;
    if (mode === "livre" || mode === "noite") state.settings.mode = mode;
    saveSettings();
    renderSetup();
  }

  async function startGame() {
    clearWidgets();
    // As cartas vêm do banco (só para quem tem idade verificada)
    const A = window.EntreNosAuth;
    if (A && A.enabled) {
      try {
        await A.loadContent();
      } catch (e) {
        showToast("Não foi possível carregar as cartas. Verifique a conexão.");
        goTo("inicio");
        return;
      }
    }
    const pre = state.preset || null;
    state.mode = pre ? pre.mode : state.settings.mode === "noite" ? "noite" : "livre";
    state.presetReserve = pre ? (pre.reserve || []).slice() : [];
    state.deck = pre ? pre.cards.slice() : state.mode === "noite" ? buildGuidedDeck() : buildFreeDeck();
    if (state.deck.length === 0) {
      showToast("Nenhuma carta disponível para essas escolhas. Ajuste as categorias ou os níveis.");
      goTo("inicio");
      return;
    }
    // Jogo começou: garante as moedas do dia (o servidor conta a ofensiva ao dar os pontos do jogo)
    if (A && A.registerPlay) A.registerPlay();
    if (!pre) {
      if (A && A.completeGame) A.completeGame();
      rememberRecent();
    }
    state.drawIndex = 0;
    state.round = 1;
    state.turnsPlayed = 0;
    state.turn = 1;
    // Carta só para ela (ou só para ele): começa pela vez de quem pode jogá-la
    if (pre && state.deck[0] && !genderOk(state.deck[0], genderOf(1))) state.turn = 2;
    state.ended = false;
    state.currentCard = null;
    setEndUi(false);
    if (pre) $("#nextLabel").textContent = "Fizemos";
    drawCard(true);
  }

  function drawCard(noAnim) {
    let c = pullCard();
    if (!c) {
      if (state.preset) { finishPreset(); return; }
      if (state.mode === "noite") { showEnd(); return; }
      // Modo livre: reembaralha sem repetir a carta anterior
      state.deck = buildFreeDeck(state.currentCard);
      state.drawIndex = 0;
      c = pullCard();
      if (!c) { showToast("Nenhuma carta disponível para essas escolhas."); goTo("inicio"); return; }
    }
    state.drawIndex++;
    state.currentCard = c;
    renderCard(c, noAnim);
    updateHUD();
    updateTurn();
  }

  function showEnd() {
    state.ended = true;
    const end = {
      id: "fim",
      cat: "fim",
      fmt: "fim",
      who: "ambos",
      text: "Vocês chegaram ao fim da noite. Obrigado por dedicarem esse tempo um ao outro.",
      hint: "Que tal terminar com um beijo?",
    };
    state.currentCard = end;
    renderCard(end);
    updateHUD();
    updateTurn();
    setEndUi(true);
    burstParticles();
  }

  function setEndUi(isEnd) {
    $("#nextLabel").textContent = isEnd ? "Concluir" : "Próximo";
    $("#anotherBtn").disabled = isEnd;
  }

  /* ---------- Widgets da carta: cronômetro, contagem, escolhas ---------- */
  let timerHandle = null;
  let cdHandle = null;

  function clearWidgets() {
    if (timerHandle) { clearInterval(timerHandle); timerHandle = null; }
    if (cdHandle) { clearTimeout(cdHandle); cdHandle = null; }
  }

  function fmtTime(sec) {
    const m = Math.floor(sec / 60);
    return `${m}:${String(sec % 60).padStart(2, "0")}`;
  }

  let audioCtx = null;
  function ensureAudio() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === "suspended") audioCtx.resume();
      return audioCtx;
    } catch { return null; }
  }
  function beep() {
    const ctx = ensureAudio();
    if (!ctx) return;
    try {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = "sine";
      o.frequency.value = 880;
      g.gain.setValueAtTime(0.0001, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.22, ctx.currentTime + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.6);
      o.connect(g); g.connect(ctx.destination);
      o.start(); o.stop(ctx.currentTime + 0.65);
    } catch { /* ignore */ }
  }
  function buzz(pattern) {
    try { if (navigator.vibrate) navigator.vibrate(pattern); } catch { /* ignore */ }
  }

  function makeXBtn(mainText, subText) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "xbtn";
    const main = document.createElement("span");
    main.className = "xbtn-main";
    main.textContent = mainText;
    const sub = document.createElement("span");
    sub.className = "xbtn-sub";
    sub.textContent = subText;
    btn.append(main, sub);
    return { btn, main, sub };
  }

  function buildTimer(seconds) {
    const { btn, main, sub } = makeXBtn(fmtTime(seconds), "Toque para iniciar");
    const setIdle = () => {
      btn.classList.remove("is-running", "is-done");
      main.textContent = fmtTime(seconds);
      sub.textContent = "Toque para iniciar";
    };
    btn.addEventListener("click", () => {
      if (timerHandle) { clearInterval(timerHandle); timerHandle = null; setIdle(); return; }
      ensureAudio();
      const end = Date.now() + seconds * 1000;
      btn.classList.remove("is-done");
      btn.classList.add("is-running");
      sub.textContent = "Toque para parar";
      const tick = () => {
        const left = Math.max(0, Math.ceil((end - Date.now()) / 1000));
        main.textContent = fmtTime(left);
        if (left <= 0) {
          clearInterval(timerHandle);
          timerHandle = null;
          btn.classList.remove("is-running");
          btn.classList.add("is-done");
          main.textContent = "Tempo!";
          sub.textContent = "Toque para repetir";
          buzz([200, 100, 200]);
          beep();
        }
      };
      tick();
      timerHandle = setInterval(tick, 250);
    });
    return btn;
  }

  function buildCountdown() {
    const { btn, main, sub } = makeXBtn("Contar até 3", "Toquem quando estiverem prontos");
    btn.addEventListener("click", () => {
      if (cdHandle) return;
      ensureAudio();
      const steps = ["3", "2", "1", "Já!"];
      let i = 0;
      btn.classList.add("is-running");
      sub.textContent = "";
      const run = () => {
        main.textContent = steps[i];
        if (i < 3) buzz(40); else { buzz([120, 60, 120]); beep(); }
        i++;
        if (i < steps.length) {
          cdHandle = setTimeout(run, 900);
        } else {
          cdHandle = setTimeout(() => {
            cdHandle = null;
            btn.classList.remove("is-running");
            main.textContent = "Contar de novo";
          }, 1400);
        }
      };
      run();
    });
    return btn;
  }

  function buildOptions(opts, card) {
    const wrap = document.createElement("div");
    wrap.className = "xopts";
    opts.forEach((txt, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "xopt";
      const letter = document.createElement("span");
      letter.className = "xopt-letter";
      letter.textContent = "AB"[i] || String(i + 1);
      const t = document.createElement("span");
      t.className = "xopt-text";
      t.textContent = fillTokens(txt, card);
      b.append(letter, t);
      b.addEventListener("click", () => {
        const all = $$(".xopt", wrap);
        const already = b.classList.contains("is-picked");
        all.forEach((x) => x.classList.remove("is-picked", "is-dim"));
        if (!already) {
          b.classList.add("is-picked");
          all.forEach((x) => { if (x !== b) x.classList.add("is-dim"); });
        }
      });
      wrap.appendChild(b);
    });
    return wrap;
  }

  /* Verdade ou Desafio: a pessoa escolhe um lado e o texto aparece */
  function buildVD(c, f) {
    const wrap = document.createElement("div");
    wrap.className = "xvd";
    const row = document.createElement("div");
    row.className = "xvd-row";
    const slot = document.createElement("div");
    slot.className = "xvd-slot";
    const textEl = $("#cardText");
    const fmtEl = $("#cardFormat");
    const buttons = {};

    const pick = (kind) => {
      if (buttons[kind].classList.contains("is-picked")) return;
      clearWidgets();
      slot.textContent = "";
      Object.entries(buttons).forEach(([k, b]) => {
        b.classList.toggle("is-picked", k === kind);
        b.classList.toggle("is-dim", k !== kind);
      });
      textEl.textContent = fillTokens(kind === "truth" ? c.truth : c.dare, c);
      fmtEl.textContent = kind === "truth" ? "Verdade" : "Desafio";
      if (kind === "dare" && c.dareSeconds) slot.appendChild(buildTimer(c.dareSeconds));
      adjustCardText();
    };

    [["truth", "Verdade"], ["dare", "Desafio"]].forEach(([kind, label]) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "xvd-btn";
      b.textContent = label;
      b.addEventListener("click", () => pick(kind));
      buttons[kind] = b;
      row.appendChild(b);
    });
    wrap.append(row, slot);
    return wrap;
  }

  function renderExtra(c, f) {
    clearWidgets();
    const box = $("#cardExtra");
    box.textContent = "";
    let node = null;
    if (c.fmt === "vd") node = buildVD(c, f);
    else if (c.options && c.options.length) node = buildOptions(c.options, c);
    else if (c.seconds) node = buildTimer(c.seconds);
    else if (f && f.countdown) node = buildCountdown();
    if (node) box.appendChild(node);
    box.hidden = !node;
  }

  /* ---------- Render da carta ---------- */
  function renderCard(c, noAnim) {
    const el = $("#gameCard");
    const apply = () => {
      const isEnd = c.cat === "fim";
      const f = D.formats[c.fmt];
      const cat = isEnd
        ? { name: "Noite de Encontro", icon: catById("carinho").icon }
        : catById(c.cat);

      // Categoria
      $("#cardCategoryName").textContent = cat ? cat.name : c.cat;
      $("#cardCategoryIcon").innerHTML = cat ? cat.icon : "";
      const mir = $("#cardMirror");
      if (mir) mir.innerHTML = `<span class="cm-i">${cat ? cat.icon : ""}</span><b>${cat ? cat.name : ""}</b>`;

      // Intensidade (com nome adaptado à categoria)
      const intEl = $("#cardIntensity");
      const intName =
        (D.intLabels[c.cat] && D.intLabels[c.cat][c.int]) ||
        (intById(c.int) ? intById(c.int).name : "");
      intEl.textContent = intName;
      intEl.hidden = !intName;

      // Ícone / imagem central
      const iconEl = $("#cardIcon");
      const isPosition = c.cat === "posicoes" && !!c.positionName;
      el.classList.toggle("card--compact", !isPosition);
      const artUrl = c.cat === "posicoes" && !isEnd ? (c.positionImage || c.art || ART_DEFAULT) : "";
      iconEl.classList.toggle("has-art", !!artUrl);
      if (artUrl) el.classList.remove("card--compact");
      if (artUrl) {
        iconEl.textContent = "";
        const img = document.createElement("img");
        img.className = "card-art";
        img.alt = c.positionName || "Ilustração da posição";
        img.decoding = "async";
        img.addEventListener("error", () => {
          iconEl.classList.remove("has-art");
          iconEl.innerHTML = cat ? cat.icon : "";
        }, { once: true });
        img.src = artUrl;
        iconEl.appendChild(img);
      } else if (isPosition) {
        iconEl.textContent = "";
        const showPlaceholder = () => {
          iconEl.textContent = "";
          const ph = document.createElement("div");
          ph.className = "card-position-placeholder";
          ph.textContent = c.positionName;
          iconEl.appendChild(ph);
        };
        if (c.positionImage) {
          const img = document.createElement("img");
          img.className = "card-position-image";
          img.alt = c.positionName;
          img.addEventListener("error", showPlaceholder, { once: true });
          img.src = c.positionImage;
          iconEl.appendChild(img);
        } else {
          showPlaceholder();
        }
      } else {
        iconEl.innerHTML = cat ? cat.icon : "";
      }

      // Formato
      const fmtEl = $("#cardFormat");
      fmtEl.textContent = f ? f.label : "";
      fmtEl.hidden = !f;

      // Texto e dica
      $("#cardText").textContent = fillTokens(c.text, c);
      const hintText = fillTokens(c.hint !== undefined ? c.hint : f ? f.hint : "");
      const hintEl = $("#cardHint");
      hintEl.textContent = hintText;
      hintEl.hidden = !hintText;

      // Cronômetro / contagem / escolhas
      renderExtra(c, f);

      // Ajusta o tamanho do texto depois de montar tudo
      adjustCardText();
      updateStage();
    };
    // Verso: "eco" nas cartas normais, "rosa" nas Premium
    const variant = PREMIUM_CATS.includes(c.cat) ? "rosa" : "eco";
    const setBack = () => {
      el.dataset.back = variant;
      const bk = $("#cardBack");
      if (bk && window.CARD_BACKS) bk.innerHTML = window.CARD_BACKS[variant] || "";
    };
    clearTimeout(renderCard._t1);
    clearTimeout(renderCard._t2);
    const reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (noAnim || reduce) {
      setBack();
      apply();
      el.classList.remove("is-spin");
      return;
    }
    // A carta gira 360°: no meio do giro aparece o verso e o conteúdo troca
    setBack();
    el.classList.remove("is-spin");
    void el.offsetWidth;
    el.classList.add("is-spin");
    if (window.EntreNosSfx) window.EntreNosSfx.play("carta", { delay: 0.12 });
    renderCard._t1 = setTimeout(apply, 380);
    renderCard._t2 = setTimeout(() => el.classList.remove("is-spin"), 800);
  }

  function updateStage() {
    const line = $("#stageLine");
    const guided = state.mode === "noite";
    line.hidden = !guided;
    if (!guided) return;
    const c = state.currentCard;
    let name = "Fim";
    if (c && c.stage) {
      const st = D.stages.find((x) => x.id === c.stage);
      name = st ? st.name : "";
    }
    $("#stageName").textContent = state.ended ? "Fim da noite" : name;
    const total = Math.max(1, state.deck.length);
    const done = state.ended ? total : Math.max(0, state.drawIndex - 1);
    $("#stageBar").style.width = Math.round((done / total) * 100) + "%";
  }

  function updateHUD() {
    const lbl = $("#roundLabel");
    if (state.preset) {
      const total = state.deck.length;
      const cur = Math.min(state.drawIndex, total);
      const segs = total > 1 && total <= 8 ? `<span class="hud-seg" aria-hidden="true">${Array.from({ length: total }, (_, n) => `<i class="${n < cur ? "on" : ""}"></i>`).join("")}</span>` : "";
      lbl.innerHTML = `<span class="hud-txt">${total > 1 ? "Carta" : "Sua carta"} <b id="roundCount">${total > 1 ? cur : ""}</b>${total > 1 ? " de " + total : ""}</span>${segs}`;
    } else {
      lbl.innerHTML = `Rodada <b id="roundCount">${state.round}</b>`;
    }
  }

  function updateTurn() {
    const isPlayer1 = state.turn === 1;
    const c = state.currentCard;
    const both = c && cardWho(c) === "ambos";
    const isEnd = c && c.cat === "fim";

    $("#turnLabel").textContent = isEnd ? "Para" : both ? "Começa" : "Vez de";
    const el = $("#turnName");
    const avatar = $("#turnAvatar");
    el.textContent = isEnd ? "Vocês dois" : playerName(state.turn);
    el.classList.toggle("p1", isPlayer1);
    el.classList.toggle("p2", !isPlayer1);
    avatar.classList.toggle("p1", isPlayer1);
    avatar.classList.toggle("p2", !isPlayer1);
  }

  function nextTurn() {
    state.turn = state.turn === 1 ? 2 : 1;
    state.turnsPlayed++;
    state.round = Math.floor(state.turnsPlayed / 2) + 1;
  }

  // Evita cliques repetidos durante a animação da carta
  let busy = false;
  function lock(ms = 320) {
    if (busy) return false;
    busy = true;
    setTimeout(() => { busy = false; }, ms);
    return true;
  }

  // ---- Ações ----
  function actionNext() {
    if (!lock()) return;
    if (state.ended) {
      clearWidgets();
      setEndUi(false);
      goTo("inicio");
      showToast("Que a noite continue por aí.");
      if (window.EntreNosFx) window.EntreNosFx.celebrate();
      return;
    }
    if (state.preset && state.drawIndex >= state.deck.length) { finishPreset(); return; }
    nextTurn();
    drawCard();
  }

  // Fim de uma partida pronta: o servidor dá os pontos, volta ao Início e mostra a recompensa
  async function finishPreset() {
    const p = state.preset;
    if (!p || state.finishing) return;
    state.finishing = true; // evita concluir duas vezes enquanto o servidor responde
    let res = null;
    try { res = p.onEnd ? await p.onEnd() : null; } catch { res = null; }
    state.finishing = false;
    clearWidgets();
    state.preset = null;
    goTo("inicio");
    if (p.afterEnd) setTimeout(() => p.afterEnd(res), 350);
  }

  // "Outra": troca a carta para a mesma pessoa (não avança a vez).
  // Serve também para recusar uma carta com tranquilidade.
  function actionAnother() {
    if (!lock()) return;
    if (state.ended) return;
    if (state.preset) {
      const list = state.presetReserve || [];
      const gi = list.findIndex((x) => genderOk(x, genderOf(state.turn)));
      if (gi < 0) { showToast(state.preset.noOther || "Não há outra carta para trocar."); return; }
      const repl = list.splice(gi, 1)[0];
      state.deck[state.drawIndex - 1] = repl;
      state.currentCard = repl;
      renderCard(repl);
      updateTurn();
      return;
    }
    if (state.mode === "noite") {
      const cur = state.currentCard;
      const list = (cur && state.reserve[cur.stage]) || [];
      if (!list.length) { showToast("Não há mais cartas nesta etapa."); return; }
      const gi = list.findIndex((x) => genderOk(x, genderOf(state.turn)));
      if (gi < 0) { showToast("Não há mais cartas nesta etapa."); return; }
      const repl = list.splice(gi, 1)[0];
      state.deck[state.drawIndex - 1] = repl;
      state.currentCard = repl;
      renderCard(repl);
      updateTurn();
      return;
    }
    drawCard();
  }

  function actionRestart() {
    startGame();
    showToast("Jogo reiniciado.");
  }

  /* ============================================================
     8. PARTÍCULAS / CONFETES
     ============================================================ */
  const canvas = $("#particles");
  const ctx = canvas.getContext("2d");
  let particles = [];
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  function resizeCanvas() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = window.innerWidth * dpr;
    canvas.height = window.innerHeight * dpr;
    canvas.style.width = window.innerWidth + "px";
    canvas.style.height = window.innerHeight + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resizeCanvas();
  window.addEventListener("resize", resizeCanvas);

  let particlesRunning = false;

  function burstParticles() {
    const colors = ["#fb1669", "#fb1669", "#fb1669", "#450221", "#fff7ff"];
    const cx = window.innerWidth / 2;
    const cy = window.innerHeight / 2;
    for (let i = 0; i < 60; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 2 + Math.random() * 4;
      particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1,
        size: 3 + Math.random() * 4,
        color: colors[Math.floor(Math.random() * colors.length)],
        life: 1,
        decay: 0.012 + Math.random() * 0.01,
        rot: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 0.2,
      });
    }
    if (!particlesRunning) {
      particlesRunning = true;
      requestAnimationFrame(tickParticles);
    }
  }

  function tickParticles() {
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.08; // gravidade
      p.vx *= 0.99;
      p.life -= p.decay;
      p.rot += p.vr;
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 1.4);
      ctx.restore();
    }
    if (particles.length > 0) {
      requestAnimationFrame(tickParticles);
    } else {
      particlesRunning = false;
    }
  }

  /* ============================================================
     9. BIND DE EVENTOS
     ============================================================ */
  function bindEvents() {
    // Navegação por data-goto
    $$("[data-goto]").forEach((btn) => {
      btn.addEventListener("click", () => navigate(btn.dataset.goto));
    });
    // Modais
    $$("[data-open-modal]").forEach((btn) => {
      btn.addEventListener("click", () => openModal(btn.dataset.openModal));
    });
    $$("[data-close-modal]").forEach((btn) => {
      btn.addEventListener("click", closeModal);
    });
    // Ações do jogo
    $("#nextBtn").addEventListener("click", actionNext);
    $("#anotherBtn").addEventListener("click", actionAnother);
    $("#restartBtn").addEventListener("click", actionRestart);

    // Tecla ESC fecha modal
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeModal();
    });
  }

  /* ============================================================
     10. INIT
     ============================================================ */
  function init() {
    renderSetup();
    renderHowtoTypes();
    bindPlayerInputs();
    bindEvents();
    // Garante tela inicial ativa
    $$(".screen").forEach((s) => s.classList.remove("is-active"));
    $(".screen--home").classList.add("is-active");
  }

  window.EntreNosApp = { goTo, navigate, showToast, openModal, closeModal, applyPlay, getRecent, play, playPreset, namesOk, prefillPlayers, setPremium, isPremium: () => isPremium, applyPersonalization };

  document.addEventListener("DOMContentLoaded", init);

  /* Menu lateral recolhível (notebook e monitor) */
  (function () {
    const root = document.documentElement;
    const btn = document.getElementById("navToggle");
    if (!btn) return;
    let saved = null;
    try { saved = localStorage.getItem("pad-nav-collapsed"); } catch (e) { /* sem armazenamento */ }
    const set = (c) => { root.classList.toggle("nav-collapsed", c); btn.setAttribute("aria-expanded", String(!c)); btn.setAttribute("aria-label", c ? "Expandir menu" : "Recolher menu"); };
    set(saved === "1");
    btn.addEventListener("click", () => {
      const c = !root.classList.contains("nav-collapsed");
      set(c);
      try { localStorage.setItem("pad-nav-collapsed", c ? "1" : "0"); } catch (e) { /* ok */ }
    });
  })();

  /* Página de apresentação: versos das cartas, carta que vira, entrada ao rolar e botão fixo */
  (function () {
    const home = document.querySelector('.screen--home');
    if (!home) return;
    const reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    // versos das cartas (mesmos do jogo)
    const backs = window.CARD_BACKS || {};
    home.querySelectorAll("[data-back]").forEach((el) => {
      const svg = backs[el.dataset.back];
      if (!svg) return;
      el.innerHTML = svg;
    });
    // carta que vira
    const flip = document.getElementById("lpFlip");
    const samples = [
      ["Conexão", "O que você mais gosta de fazer ao meu lado?", "Pergunta"],
      ["Carinho", "Troquem um abraço de um minuto, sem pressa.", "Ação"],
      ["Diversão", "Qual foi o momento em que vocês mais riram juntos?", "Pergunta"],
    ];
    if (flip) {
      const cat = document.getElementById("lpFlipCat"), txt = document.getElementById("lpFlipTxt"), fmt = document.getElementById("lpFlipFmt");
      let i = 0;
      const fill = () => { const s = samples[i % samples.length]; cat.textContent = s[0]; txt.textContent = s[1]; fmt.textContent = s[2]; };
      fill();
      if (reduce) flip.classList.add("is-front");
      else {
        const step = () => {
          if (document.body.dataset.screen && document.body.dataset.screen !== "home") return;
          if (flip.classList.contains("is-front")) { flip.classList.remove("is-front"); i++; setTimeout(fill, 600); }
          else flip.classList.add("is-front");
        };
        setTimeout(step, 1600);
        setInterval(step, 3600);
      }
    }
    // entrada ao rolar
    const items = home.querySelectorAll(".lp-rv");
    if (!reduce && "IntersectionObserver" in window) {
      home.classList.add("lp-js");
      items.forEach((el) => { const sib = [...el.parentElement.children].indexOf(el); el.style.setProperty("--d", Math.min(sib, 6) * 0.08 + "s"); });
      const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); } }), { root: home, threshold: 0.15 });
      items.forEach((el) => io.observe(el));
    }
    // botão fixo depois da abertura
    const cta = document.getElementById("lpCta"), sticky = document.getElementById("lpSticky");
    if (cta && sticky && "IntersectionObserver" in window) {
      // aparece depois da abertura e some quando o rodapé (que já tem o botão) entra na tela
      const foot = home.querySelector(".lp-footer");
      const seen = new Map();
      const upd = () => { const on = !seen.get(cta) && !seen.get(foot); sticky.classList.toggle("is-on", on); sticky.tabIndex = on ? 0 : -1; sticky.setAttribute("aria-hidden", on ? "false" : "true"); };
      const io2 = new IntersectionObserver((es) => { es.forEach((e) => seen.set(e.target, e.isIntersecting)); upd(); }, { root: home, threshold: 0 });
      io2.observe(cta); if (foot) io2.observe(foot);
    }
  })();

  /* Página pública: mais animação (entrada ao rolar, números que sobem, faixa que corre) */
  (function () {
    const home = document.querySelector(".screen--home");
    if (!home || !home.querySelector(".lpx")) return;
    const reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce || !("IntersectionObserver" in window)) return;
    home.classList.add("lpx-fx");
    const tag = (sel, cls, step) => {
      home.querySelectorAll(sel).forEach((el) => {
        const i = [...el.parentElement.children].indexOf(el);
        el.classList.add("lpx-rv"); if (cls) el.classList.add(cls);
        el.style.setProperty("--d", Math.min(i * (step || 0.08), 0.6) + "s");
      });
    };
    tag(".lp-stats > div", "", 0.1);
    tag(".lpx-head");
    tag(".lpx-pl", "");
    tag(".lpx-rows li", "lpx-rv--l", 0.12);
    tag(".lpx-pc", "lpx-rv--r");
    tag(".lpx-pk", "", 0.12);
    tag(".lpx-cat", "", 0.06);
    tag(".lpx-cards article", "", 0.1);
    tag(".lpz-step", "", 0.15);
    tag(".lpz-tile", "", 0.1);
    tag(".lpz-pr-row", "lpx-rv--r", 0.12);
    tag(".lpz-pr-head", "lpx-rv--l");
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); } }), { root: home, threshold: 0.12 });
    home.querySelectorAll(".lpx-rv").forEach((el) => io.observe(el));
    // faixa "Conexão ✦ Carinho ✦ Cumplicidade" correndo sem parar
    const tk = home.querySelector(".lpx-ticker > div");
    if (tk) { const h = tk.innerHTML; tk.innerHTML = Array(6).fill("<span>" + h + "</span>").join(""); }
    // onda ao clicar nos botões
    home.addEventListener("pointerdown", (ev) => {
      const b = ev.target.closest("#lpCta, .lp-cta2, .lp-hero-more, .lp-nav-link, .lp-nav a, .lpx-cat--cta button, .lpx-pk--ig a");
      if (!b) return;
      const r = b.getBoundingClientRect(), d = document.createElement("span");
      d.className = "lpx-rip"; d.style.left = ev.clientX - r.left + "px"; d.style.top = ev.clientY - r.top + "px";
      b.appendChild(d); setTimeout(() => d.remove(), 650);
    });
    const sk = document.getElementById("lpSticky");
    if (sk) sk.addEventListener("pointerdown", (ev) => { const r = sk.getBoundingClientRect(), d = document.createElement("span"); d.className = "lpx-rip"; d.style.left = ev.clientX - r.left + "px"; d.style.top = ev.clientY - r.top + "px"; sk.appendChild(d); setTimeout(() => d.remove(), 650); });
    // barra de progresso da rolagem
    const bar = document.createElement("div"); bar.className = "lpx-prog"; bar.setAttribute("aria-hidden", "true"); home.appendChild(bar);
    let tick2 = false;
    home.addEventListener("scroll", () => {
      if (tick2) return; tick2 = true;
      requestAnimationFrame(() => { tick2 = false; const m = home.scrollHeight - home.clientHeight; bar.style.setProperty("--sp", m > 0 ? Math.min(1, home.scrollTop / m) : 0); });
    }, { passive: true });
  })();

  /* Termômetro de exemplo: números sobem quando aparece na tela */
  (function () {
    const box = document.getElementById("lpHeat");
    const home = document.querySelector(".screen--home");
    if (!box || !home) return;
    const g = document.getElementById("lpHeart"), gn = document.getElementById("lpGaugeNum"), pts = document.getElementById("lpPts"), bar = document.getElementById("lpBar");
    const st = document.getElementById("lpStreak"), sr = document.getElementById("lpStars"), co = document.getElementById("lpCoins");
    const T = { p: 68, pts: "340 / 500", bar: 68, streak: 7, stars: 340, coins: 45 };
    const set = (k) => {
      gn.textContent = Math.round(T.p * k) + "%";
      bar.style.width = T.bar * k + "%"; pts.textContent = Math.round(340 * k) + " / 500";
      st.textContent = Math.round(T.streak * k); sr.textContent = Math.round(T.stars * k); co.textContent = Math.round(T.coins * k);
    };
    const reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce || !("IntersectionObserver" in window)) { g.style.setProperty("--p", T.p); set(1); return; }
    set(0);
    const io = new IntersectionObserver((es) => {
      if (!es[0].isIntersecting) return;
      io.disconnect();
      g.style.setProperty("--p", T.p); // o coração enche com a mesma onda do app
      const t0 = performance.now(), D = 1600;
      const tick = (t) => { const k = Math.min(1, (t - t0) / D), e = 1 - Math.pow(1 - k, 3); set(e); if (k < 1) requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
    }, { root: home, threshold: 0.4 });
    io.observe(box);
  })();
})();

/* Tela sobre o jogo (computador): o baú de exemplo abre de tempos em tempos */
(function () {
  var box = document.getElementById("lpxChest");
  if (!box || (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches)) return;
  setInterval(function () {
    if (box.offsetParent === null) return;
    box.classList.add("is-open");
    setTimeout(function () { box.classList.remove("is-open"); }, 3200);
  }, 6500);
})();


/* Roleta: flocos de brilho flutuando no fundo da pagina */
(function () {
  var bg = document.getElementById("rtBg");
  if (!bg) return;
  var html = "";
  for (var i = 0; i < 34; i++) {
    var s = 6 + Math.random() * 14;
    html += '<i class="rt-spark" style="--x:' + (Math.random() * 100).toFixed(1) + '%;--y:' + (35 + Math.random() * 65).toFixed(1) + '%;--s:' + s.toFixed(1) + 'px;--t:' + (7 + Math.random() * 8).toFixed(1) + 's;--d:-' + (Math.random() * 14).toFixed(1) + 's;--dx:' + (Math.random() * 90 - 45).toFixed(0) + 'px"></i>';
  }
  bg.innerHTML = html;
})();
