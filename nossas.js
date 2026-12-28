/* Nossas cartas: o casal escreve as próprias cartas e joga com elas.
   As cartas ficam na conta (tabela user_cards). Plano gratuito: até 5. Premium: sem limite.
   O limite também é conferido no servidor. */
(function () {
  "use strict";
  const $ = (s) => document.querySelector(s);
  const FREE_MAX = 5;
  const auth = () => window.EntreNosAuth;
  const app = () => window.EntreNosApp;
  const D = () => window.EntreNosData;
  const prem = () => !!(app() && app().isPremium && app().isPremium());

  // Ordem e textos de cada tipo no formulário
  const ORDER = ["pergunta", "acao", "escolha", "vd", "frase", "adivinha", "juntos", "historia", "brincadeira", "missao"];
  const FIELD = {
    pergunta:    { lbl: "A pergunta", ph: "Ex.: Qual foi o dia mais feliz que vivemos juntos?" },
    acao:        { lbl: "O que fazer", ph: "Ex.: Faça uma massagem nos ombros de [o outro].", timer: true },
    escolha:     { lbl: "A pergunta", ph: "Ex.: Onde seria a nossa próxima viagem?" },
    vd:          { lbl: "", ph: "", timer: true, timerLbl: "Cronômetro do desafio" },
    frase:       { lbl: "O começo da frase", ph: "Ex.: Eu me sinto amado(a) quando você…" },
    adivinha:    { lbl: "O que adivinhar", ph: "Ex.: Adivinhe qual é a comida preferida de [o outro]." },
    juntos:      { lbl: "O que fazer juntos", ph: "Ex.: No 3, digam ao mesmo tempo o nome do nosso primeiro filme.", timer: true },
    historia:    { lbl: "Sobre o que contar", ph: "Ex.: Conte como foi o nosso primeiro encontro." },
    brincadeira: { lbl: "A brincadeira", ph: "Ex.: Imitem um ao outro por 30 segundos.", timer: true },
    missao:      { lbl: "O combinado", ph: "Ex.: Planejem um jantar surpresa para o próximo mês.", timer: true },
  };
  const TIMERS = [[0, "Sem"], [30, "30 s"], [60, "1 min"], [120, "2 min"], [300, "5 min"]];
  const CROWN = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11.562 3.266a.5.5 0 0 1 .876 0L15.39 8.87a1 1 0 0 0 1.516.294L21.183 5.5a.5.5 0 0 1 .798.519l-2.834 10.246a1 1 0 0 1-.956.734H5.81a1 1 0 0 1-.957-.734L2.02 6.02a.5.5 0 0 1 .798-.519l4.276 3.664a1 1 0 0 0 1.516-.294z M5 21h14"/></svg>';

  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  // Mostra {atual} e {outro} de um jeito legível na lista
  const pretty = (s) => esc(s).replace(/\{atual\}/g, '<i class="nc-name">quem está na vez</i>').replace(/\{outro\}/g, '<i class="nc-name">o outro</i>');
  // No formulário, {atual} e {outro} aparecem como texto legível; no banco ficam como {atual} e {outro}
  const UI_ATUAL = "[quem está na vez]", UI_OUTRO = "[o outro]";
  const toUi = (s) => String(s || "").replace(/\{atual\}/g, UI_ATUAL).replace(/\{outro\}/g, UI_OUTRO);
  const fromUi = (s) => String(s || "").split(UI_ATUAL).join("{atual}").split(UI_OUTRO).join("{outro}").trim();
  const fmtLabel = (f) => (D().formats[f] && D().formats[f].label) || f;
  const toast = (m) => app() && app().showToast(m);

  let cards = [];
  let loaded = false;
  let editing = null; // id da carta em edição
  let fmt = "pergunta";
  let secs = 0;
  let who = "";       // "" = quem estiver na vez, "h" = ele, "m" = ela
  const WHO = [["", "Quem estiver na vez"], ["h", "Ele"], ["m", "Ela"]];
  let askDel = null;  // id da carta com a pergunta "apagar?" aberta

  function show(view) {
    $("#ncHome").hidden = view !== "home";
    $("#ncForm").hidden = view !== "form";
    const sc = document.querySelector('.screen[data-screen="nossas"]');
    if (sc) sc.scrollTop = 0;
    window.scrollTo({ top: 0 });
  }

  async function load() {
    const r = await auth().listMyCards();
    if (!r.ok) { toast("Não foi possível carregar as suas cartas. Verifique a conexão."); return false; }
    cards = r.cards;
    loaded = true;
    return true;
  }

  function canCreate() { return prem() || cards.length < FREE_MAX; }

  function renderHome() {
    const n = cards.length;
    $("#ncSub").textContent = prem()
      ? (n ? `${n} ${n === 1 ? "carta criada" : "cartas criadas"}. No Premium, sem limite.` : "No Premium, vocês criam quantas quiserem.")
      : `${Math.min(n, FREE_MAX)} de ${FREE_MAX} cartas no plano gratuito. No Premium, sem limite.`;
    $("#ncPlay").hidden = !n;
    $("#ncEmpty").hidden = !!n;
    const nb = $("#ncNew");
    nb.classList.toggle("is-locked", !canCreate());
    nb.innerHTML = canCreate() ? "Criar carta" : `<span class="nc-lockico">${CROWN}</span>Criar mais cartas no Premium`;
    $("#ncItems").innerHTML = cards.map((c, i) => {
      let main = c.fmt === "vd"
        ? `<span class="nc-line"><b>Verdade:</b> ${pretty(c.truth)}</span><span class="nc-line"><b>Desafio:</b> ${pretty(c.dare)}</span>`
        : `<span class="nc-line">${pretty(c.body)}</span>`;
      if (c.fmt === "escolha" && Array.isArray(c.options)) main += `<span class="nc-opts">${esc(c.options[0])} <em>ou</em> ${esc(c.options[1])}</span>`;
      const t = c.fmt === "vd" ? c.dare_seconds : c.seconds;
      const timer = t ? `<span class="nc-tag nc-tag--soft">${t >= 60 ? t / 60 + " min" : t + " s"}</span>` : "";
      const forWho = c.for_gender ? `<span class="nc-tag nc-tag--soft">${c.for_gender === "h" ? "Ele faz" : "Ela faz"}</span>` : "";
      const del = askDel === c.id
        ? `<div class="nc-ask"><span>Apagar esta carta? Não dá para desfazer.</span><button type="button" class="nc-mini nc-mini--danger" data-del-yes="${esc(c.id)}">Apagar</button><button type="button" class="nc-mini" data-del-no>Cancelar</button></div>`
        : `<div class="nc-acts"><button type="button" class="nc-mini" data-edit="${esc(c.id)}">Editar</button><button type="button" class="nc-mini" data-del="${esc(c.id)}">Apagar</button></div>`;
      return `<article class="nc-item"><div class="nc-item-top"><span class="nc-num">${i + 1}</span><span class="nc-tag">${esc(fmtLabel(c.fmt))}</span>${forWho}${timer}</div>${main}${del}</article>`;
    }).join("");
  }

  async function open() {
    show("home");
    askDel = null;
    if (!loaded) { $("#ncItems").innerHTML = '<p class="nc-loading">Carregando…</p>'; $("#ncEmpty").hidden = true; $("#ncPlay").hidden = true; }
    renderHome();
    if (await load()) renderHome();
  }

  /* ---------- Formulário ---------- */
  function renderFmts() {
    $("#ncFmts").innerHTML = ORDER.map((k) => `<button type="button" class="nc-fmt${k === fmt ? " is-on" : ""}" role="radio" aria-checked="${k === fmt}" data-fmt="${k}">${esc(fmtLabel(k))}</button>`).join("");
    const f = FIELD[fmt];
    $("#ncFmtHelp").textContent = (D().formats[fmt] && D().formats[fmt].help) || "";
    $("#ncTextWrap").hidden = fmt === "vd";
    $("#ncTextLbl").textContent = f.lbl || "Texto da carta";
    $("#ncText").placeholder = f.ph || "";
    $("#ncOpts").hidden = fmt !== "escolha";
    $("#ncVd").hidden = fmt !== "vd";
    $("#ncTimerWrap").hidden = !f.timer;
    $("#ncTimerLbl").textContent = f.timerLbl || "Cronômetro (opcional)";
    renderTimer();
    renderWho();
  }
  function renderWho() {
    $("#ncWho").innerHTML = WHO.map(([v, t]) => `<button type="button" class="nc-tm${v === who ? " is-on" : ""}" role="radio" aria-checked="${v === who}" data-who="${v}">${t}</button>`).join("");
  }
  function renderTimer() {
    $("#ncTimer").innerHTML = TIMERS.map(([v, t]) => `<button type="button" class="nc-tm${v === secs ? " is-on" : ""}" role="radio" aria-checked="${v === secs}" data-secs="${v}">${t}</button>`).join("");
  }

  function openForm(card) {
    editing = card ? card.id : null;
    fmt = card ? card.fmt : "pergunta";
    secs = card ? (card.fmt === "vd" ? card.dare_seconds : card.seconds) || 0 : 0;
    if (!TIMERS.some(([v]) => v === secs)) secs = 0;
    who = card && card.for_gender ? card.for_gender : "";
    $("#ncFormTitle").textContent = card ? "Editar carta" : "Nova carta";
    $("#ncText").value = card && card.fmt !== "vd" ? toUi(card.body) : "";
    $("#ncOptA").value = card && Array.isArray(card.options) ? card.options[0] : "";
    $("#ncOptB").value = card && Array.isArray(card.options) ? card.options[1] : "";
    $("#ncTruth").value = card && card.truth ? toUi(card.truth) : "";
    $("#ncDare").value = card && card.dare ? toUi(card.dare) : "";
    $("#ncErr").hidden = true;
    renderFmts();
    show("form");
  }

  function fail(msg) { const e = $("#ncErr"); e.textContent = msg; e.hidden = false; }

  async function save(ev) {
    ev.preventDefault();
    const txt = fromUi($("#ncText").value);
    const row = { fmt, body: txt, options: null, seconds: null, truth: null, dare: null, dare_seconds: null, for_gender: who || null };
    if (fmt === "vd") {
      const tr = fromUi($("#ncTruth").value), da = fromUi($("#ncDare").value);
      if (!tr || !da) return fail("Escrevam a verdade e o desafio.");
      Object.assign(row, { body: "Verdade ou desafio?", truth: tr, dare: da, dare_seconds: secs || null });
    } else {
      if (!txt) return fail("Escrevam o texto da carta.");
      if (fmt === "escolha") {
        const a = $("#ncOptA").value.trim(), b = $("#ncOptB").value.trim();
        if (!a || !b) return fail("Escrevam as duas opções.");
        row.options = [a, b];
      }
      if (FIELD[fmt].timer && secs) row.seconds = secs;
    }
    const btn = $("#ncSave");
    btn.disabled = true;
    const r = await auth().saveMyCard(row, editing);
    btn.disabled = false;
    if (!r.ok) {
      if (r.reason === "limit") { toast(`No plano gratuito são até ${FREE_MAX} cartas. No Premium, sem limite.`); setTimeout(() => app().goTo("plano"), 900); return; }
      return fail("Não foi possível salvar agora. Tentem de novo.");
    }
    toast(editing ? "Carta atualizada." : "Carta criada.");
    editing = null;
    await load();
    renderHome();
    show("home");
  }

  /* ---------- Jogar ---------- */
  function play() {
    if (!cards.length) return;
    const F = D().formats;
    const deck = cards.map((c) => {
      const k = { id: "u-" + c.id, cat: "nossas", fmt: c.fmt, text: c.body, who: (F[c.fmt] && F[c.fmt].who) || "vez" };
      if (c.options) k.options = c.options;
      if (c.seconds) k.seconds = c.seconds;
      if (c.fmt === "vd") { k.truth = c.truth; k.dare = c.dare; if (c.dare_seconds) k.dareSeconds = c.dare_seconds; }
      if (c.for_gender) { k.forGender = c.for_gender; if (k.who === "ambos") k.who = "vez"; }
      return k;
    });
    for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; }
    const A = auth();
    app().playPreset({
      mode: "nossas", cards: deck, reserve: [], keepAll: true,
      noOther: "Essas são as cartas de vocês. Toquem em Fizemos para seguir.",
      onEnd: () => (A && A.completeGame ? A.completeGame() : null),
      afterEnd: () => toast("Vocês jogaram todas as cartas de vocês!"),
    });
  }

  /* Ícone: verso escuro atrás, verso rosa na frente e um "+" no canto (usa os versos reais do jogo) */
  let icoN = 0;
  function iconSvg() {
    const B = window.CARD_BACKS || {};
    const inner = (s) => String(s || "").replace(/^<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "");
    const a = "ncb" + (++icoN), b = "ncb" + (++icoN);
    return `<svg width="40" height="40" viewBox="0 0 24 24" aria-hidden="true" focusable="false" overflow="visible">`
      + `<g class="nc-ico-back"><g transform="rotate(-14 9 13)"><svg x="2.2" y="4.4" width="11" height="15.4" viewBox="0 0 378 528" preserveAspectRatio="xMidYMid slice"><clipPath id="${a}"><rect width="378" height="528" rx="60"/></clipPath><g clip-path="url(#${a})">${inner(B.eco)}</g><rect x="8" y="8" width="362" height="512" rx="56" fill="none" stroke="#FB1669" stroke-width="16"/></svg></g></g>`
      + `<g class="nc-ico-front"><svg x="8.4" y="3" width="12.4" height="17.4" viewBox="0 0 378 528" preserveAspectRatio="xMidYMid slice"><clipPath id="${b}"><rect width="378" height="528" rx="60"/></clipPath><g clip-path="url(#${b})">${inner(B.rosa)}</g></svg></g>`
      + `<g class="nc-ico-plus"><circle cx="19.2" cy="18.2" r="4.3" fill="#FFF7FF" stroke="#160713" stroke-width=".9"/><path d="M19.2 16.3v3.8M17.3 18.2h3.8" stroke="#FB1669" stroke-width="1.6" stroke-linecap="round"/></g></svg>`;
  }

  function init() {
    if (!$("#ncHome")) return;
    document.querySelectorAll("[data-nc-ico]").forEach((el) => { el.innerHTML = iconSvg(); });
    const B = window.CARD_BACKS || {};
    document.querySelectorAll(".nc-fc[data-back]").forEach((el) => { el.innerHTML = B[el.dataset.back] || ""; });
    const o = $("#ncOpen");
    if (o) o.addEventListener("click", () => app().navigate ? app().navigate("nossas") : app().goTo("nossas"));
    $("#ncBack").addEventListener("click", () => { if (!$("#ncForm").hidden) { show("home"); return; } app().goTo("inicio"); });
    $("#ncPlay").addEventListener("click", play);
    $("#ncNew").addEventListener("click", () => {
      if (!canCreate()) { toast(`No plano gratuito são até ${FREE_MAX} cartas. No Premium, sem limite.`); setTimeout(() => app().goTo("plano"), 900); return; }
      openForm(null);
    });
    $("#ncCancel").addEventListener("click", () => { editing = null; show("home"); });
    $("#ncForm").addEventListener("submit", save);
    $("#ncFmts").addEventListener("click", (e) => {
      const b = e.target.closest("[data-fmt]"); if (!b) return;
      fmt = b.dataset.fmt; if (!FIELD[fmt].timer) secs = 0; $("#ncErr").hidden = true; renderFmts();
    });
    $("#ncWho").addEventListener("click", (e) => {
      const b = e.target.closest("[data-who]"); if (!b) return;
      who = b.dataset.who || ""; renderWho();
    });
    $("#ncTimer").addEventListener("click", (e) => {
      const b = e.target.closest("[data-secs]"); if (!b) return;
      secs = Number(b.dataset.secs) || 0; renderTimer();
    });
    document.querySelectorAll("#ncForm .nc-tok").forEach((b) => b.addEventListener("click", () => {
      const ta = $("#ncText"), tok = b.dataset.tok === "{atual}" ? UI_ATUAL : UI_OUTRO;
      const s = ta.selectionStart == null ? ta.value.length : ta.selectionStart, e = ta.selectionEnd == null ? s : ta.selectionEnd;
      ta.value = (ta.value.slice(0, s) + tok + ta.value.slice(e)).slice(0, 280);
      ta.focus(); const p = Math.min(s + tok.length, ta.value.length); ta.setSelectionRange(p, p);
    }));
    $("#ncItems").addEventListener("click", async (e) => {
      const ed = e.target.closest("[data-edit]"), dl = e.target.closest("[data-del]"), yes = e.target.closest("[data-del-yes]"), no = e.target.closest("[data-del-no]");
      if (ed) { const c = cards.find((x) => x.id === ed.dataset.edit); if (c) openForm(c); return; }
      if (dl) { askDel = dl.dataset.del; renderHome(); return; }
      if (no) { askDel = null; renderHome(); return; }
      if (yes) {
        const id = yes.dataset.delYes;
        const r = await auth().deleteMyCard(id);
        askDel = null;
        if (!r.ok) { toast("Não foi possível apagar agora."); renderHome(); return; }
        cards = cards.filter((x) => x.id !== id);
        toast("Carta apagada.");
        renderHome();
      }
    });
    // Computador: setas para rolar os blocos do Início (mostra 3 por vez)
    const row = $("#expRow"), prv = $("#expPrev"), nxt = $("#expNext");
    if (row && prv && nxt) {
      const step = () => { const c = row.querySelector(".exp-card:not([hidden])"); return c ? c.getBoundingClientRect().width + 18 : row.clientWidth / 3; };
      const sync = () => {
        const max = row.scrollWidth - row.clientWidth - 2;
        prv.hidden = row.scrollLeft <= 2;
        nxt.hidden = row.scrollLeft >= max;
      };
      prv.addEventListener("click", () => row.scrollBy({ left: -step(), behavior: "smooth" }));
      nxt.addEventListener("click", () => row.scrollBy({ left: step(), behavior: "smooth" }));
      row.addEventListener("scroll", sync, { passive: true });
      window.addEventListener("resize", sync);
      new MutationObserver(sync).observe(row, { attributes: true, subtree: true, attributeFilter: ["hidden"] });
      setTimeout(sync, 300);
      const prevI = window.EntreNosHooks && window.EntreNosHooks.inicio;
      if (prevI) window.EntreNosHooks.inicio = async () => { await prevI(); setTimeout(sync, 100); };
    }
    window.EntreNosHooks = window.EntreNosHooks || {};
    const prev = window.EntreNosHooks.nossas;
    window.EntreNosHooks.nossas = () => { if (prev) prev(); open(); };
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
