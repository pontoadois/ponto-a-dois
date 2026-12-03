/* Roleta: o casal gira e a sorte escolhe. Prontas + roletas próprias (salvas só no aparelho). */
(function () {
  "use strict";
  const $ = (s) => document.querySelector(s);
  const KEY = "pad-roletas";

  const PRESETS = [
    { id: "decide", name: "Quem decide hoje?", tag: "Leve", opts: ["Ele decide", "Ela decide", "Par ou ímpar", "Quem chegou primeiro escolhe", "Os dois escolhem juntos", "Cada um sugere e o outro escolhe"] },
    { id: "encontro", name: "Encontro surpresa", tag: "Leve", opts: ["Jantar em casa à luz de velas", "Piquenique no parque", "Cinema em casa", "Sorvete e uma caminhada", "Cozinhar juntos", "Pôr do sol em um lugar novo", "Noite de jogos de tabuleiro", "Café da manhã especial"] },
    { id: "carinho", name: "Carinho do dia", tag: "Leve", opts: ["Massagem nas mãos por 5 minutos", "Um elogio sincero", "Bilhete escondido", "Abraço de 1 minuto", "Café na cama", "Dançar uma música", "Cafuné", "Orar juntos de mãos dadas"] },
    { id: "conversa", name: "Conversa de hoje", tag: "Leve", opts: ["Algo pelo que sou grato(a)", "Um sonho para este ano", "Uma lembrança nossa", "Algo que aprendi com você", "O que mais admiro em você", "Um plano para o fim de semana"] },
    { id: "desafio", name: "Desafio leve", tag: "Leve", opts: ["10 minutos sem celular", "Foto a dois", "Dançar na sala", "Elogiar o outro por 1 minuto", "Escrever um bilhete um para o outro", "Preparar um lanche juntos"] },
    { id: "picante", name: "Noite picante", tag: "Picante", opts: ["Massagem com óleo por 10 minutos", "Beijo de 1 minuto, sem pressa", "Sussurrar o que mais gosta em você", "Banho a dois", "Dançar de luzes apagadas", "Escolher o look do outro", "Carinho nas costas", "Jantar à luz de velas e conversa a dois"] },
  ];
  const COLORS = ["#FB1669", "#5A0A2E", "#FF80BD", "#8F0F45", "#FF4D8F", "#450221"];
  const LIGHT = { "#FF80BD": 1, "#FF4D8F": 0 };
  const prem = () => !!(window.EntreNosApp && window.EntreNosApp.isPremium && window.EntreNosApp.isPremium());
  const CROWN = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11.562 3.266a.5.5 0 0 1 .876 0L15.39 8.87a1 1 0 0 0 1.516.294L21.183 5.5a.5.5 0 0 1 .798.519l-2.834 10.246a1 1 0 0 1-.956.734H5.81a1 1 0 0 1-.957-.734L2.02 6.02a.5.5 0 0 1 .798-.519l4.276 3.664a1 1 0 0 0 1.516-.294z M5 21h14"/></svg>';
  const upsell = () => { toast("Criar roletas próprias faz parte do Premium."); if (window.EntreNosApp) setTimeout(() => window.EntreNosApp.goTo("plano"), 700); };
  const reduce = () => window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  let mine = [];
  try { mine = JSON.parse(localStorage.getItem(KEY) || "[]"); if (!Array.isArray(mine)) mine = []; } catch { mine = []; }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(mine)); } catch { /* ignore */ } };

  let cur = null;      // roleta aberta
  let rot = 0;         // rotação acumulada
  let spinning = false;
  let editing = null;  // id da roleta em edição, ou null para nova

  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const views = ["#rtPlay", "#rtPick", "#rtForm"];
  function show(v) {
    views.forEach((s) => { const e = $(s); if (e) e.hidden = s !== v; });
    document.querySelectorAll("[data-rt-tab]").forEach((t) => {
      const on = (t.dataset.rtTab === "play") === (v === "#rtPlay");
      t.classList.toggle("is-on", on); t.setAttribute("aria-selected", on ? "true" : "false");
    });
    const sc = document.querySelector('.screen[data-screen="roleta"]'); if (sc) sc.scrollTop = 0;
  }

  function renderPick() {
    const dot = (r) => {
      const k = Math.min(r.opts.length, 8), s = 360 / k;
      const stops = Array.from({ length: k }, (_, i) => `${COLORS[i % COLORS.length]} ${(i * s).toFixed(1)}deg ${((i + 1) * s).toFixed(1)}deg`).join(",");
      return `<i class="rt-dot" style="background:conic-gradient(${stops})"></i>`;
    };
    const locked = (r, m) => !m && r.tag === "Picante" && !prem();
    const card = (r, m) =>
      `<button type="button" class="rt-pick${cur && cur.id === r.id ? " is-on" : ""}${locked(r, m) ? " is-locked" : ""}" data-id="${esc(r.id)}" data-mine="${m ? 1 : 0}"><span class="st-ck" aria-hidden="true"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span>${locked(r, m) ? `<span class="st-crown" title="Premium">${CROWN}</span>` : ""}${dot(r)}<b>${esc(r.name)}</b><small>${r.opts.length} opções${r.tag === "Picante" ? " · Picante" : ""}</small></button>`;
    $("#rtPresets").innerHTML = PRESETS.map((r) => card(r, false)).join("");
    $("#rtMine").innerHTML = mine.length ? mine.map((r) => card(r, true)).join("") : `<p class="rt-empty">${prem() ? "Ainda não há roletas suas. Criem a primeira!" : "Criar roletas próprias é do Premium."}</p>`;
    const nb = $("#rtNew");
    if (nb) { nb.classList.toggle("is-locked", !prem()); nb.innerHTML = prem() ? "Criar minha roleta" : `<span class="rt-lockico">${CROWN}</span>Criar minha roleta`; }
  }

  function wheel() {
    const o = cur.opts, n = o.length, seg = 360 / n, R = 87;
    const pt = (a, r) => { const t = ((a - 90) * Math.PI) / 180; return [100 + r * Math.cos(t), 100 + r * Math.sin(t)]; };
    let slices = "";
    o.forEach((t, i) => {
      const [x1, y1] = pt(i * seg, R), [x2, y2] = pt((i + 1) * seg, R);
      let fill = COLORS[i % COLORS.length];
      if (i === n - 1 && n > 1 && n % COLORS.length === 1) fill = COLORS[2];
      const ink = LIGHT[fill] ? "#450221" : "#FFF7FF";
      const label = t.length > 14 ? t.slice(0, 13) + "…" : t;
      const base = n <= 6 ? 7.8 : 7;
      const fs = Math.max(5.4, Math.min(base, 46 / (0.62 * label.length))).toFixed(2);
      // fatias da esquerda: texto de cabeça para cima (lê do aro para o centro)
      const mid = (((i + 0.5) * seg) % 360 + 360) % 360, flip = mid > 180;
      const tr = flip ? `rotate(${(mid + 90).toFixed(2)} 100 100)` : `rotate(${(mid - 90).toFixed(2)} 100 100)`;
      const tx = flip ? 32 : 168, anc = flip ? "start" : "end";
      slices += `<path d="M100 100 L${x1.toFixed(2)} ${y1.toFixed(2)} A${R} ${R} 0 ${seg > 180 ? 1 : 0} 1 ${x2.toFixed(2)} ${y2.toFixed(2)}Z" fill="${fill}" stroke="#FFF7FF" stroke-opacity=".35" stroke-width=".8"/>` +
        `<text transform="${tr}" x="${tx}" y="100" text-anchor="${anc}" dominant-baseline="central" font-size="${fs}" font-weight="700" fill="${ink}" font-family="Poppins, system-ui, sans-serif">${esc(label)}</text>`;
    });
    let bulbs = "";
    for (let k = 0; k < 20; k++) {
      const [bx, by] = pt(k * 18, 94.5);
      bulbs += `<circle class="rt-bulb rt-bulb--${k % 2}" cx="${bx.toFixed(2)}" cy="${by.toFixed(2)}" r="2.3"/>`;
    }
    $("#rtWheel").innerHTML =
      '<defs><linearGradient id="rtRim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFF7FF"/><stop offset="1" stop-color="#FF80BD"/></linearGradient>' +
      '<radialGradient id="rtGloss" cx=".32" cy=".25" r=".8"><stop offset="0" stop-color="#FFF7FF" stop-opacity=".28"/><stop offset=".5" stop-color="#FFF7FF" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="rtHubG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FF6FA8"/><stop offset="1" stop-color="#FB1669"/></linearGradient>' +
      '<linearGradient id="rtPinG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FF6FA8"/><stop offset="1" stop-color="#D90F57"/></linearGradient></defs>' +
      '<circle cx="100" cy="100" r="99" fill="url(#rtRim)"/><circle cx="100" cy="100" r="89.5" fill="#450221"/>' + bulbs +
      `<g id="rtSpinG" style="transform-box:fill-box;transform-origin:center;transform:rotate(${rot}deg)">${slices}</g>` +
      '<circle cx="100" cy="100" r="87" fill="url(#rtGloss)" pointer-events="none"/>' +
      '<g id="rtHub" style="cursor:pointer"><circle cx="100" cy="100" r="20" fill="#FFF7FF"/><circle cx="100" cy="100" r="16" fill="url(#rtHubG)"/>' +
      '<path d="M93.5 100a6.5 6.5 0 0 1 11.2-4.5M106.5 100a6.5 6.5 0 0 1-11.2 4.5M104.9 92.6v3.3h-3.3M95.1 107.4v-3.3h3.3" fill="none" stroke="#FFF7FF" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></g>' +
      '<path d="M100 20 88 0Q100-9 112 0Z" fill="url(#rtPinG)" stroke="#FFF7FF" stroke-width="2" stroke-linejoin="round"/><circle cx="100" cy="2.5" r="2.6" fill="#FFF7FF" fill-opacity=".85"/>';
    const hub = $("#rtHub"); if (hub) hub.addEventListener("click", spin);
    const head = $("#rtSub"); if (head) head.textContent = `${cur.name} · ${n} opções`;
  }

  function open(r, isMine) {
    cur = { ...r, mine: !!isMine, opts: r.opts.slice() };
    rot = 0;
    wheel();
    $("#rtResult").innerHTML = '<span class="rt-hint">Toquem em Girar</span>';
    $("#rtTools").hidden = !cur.mine;
    $("#rtSpin").textContent = "Girar";
    try { localStorage.setItem(KEY + "-last", cur.id); } catch { /* ignore */ }
    show("#rtPlay");
  }

  function spin() {
    if (spinning || !cur) return;
    spinning = true;
    $("#rtSpin").disabled = true;
    $("#rtResult").innerHTML = '<span class="rt-hint">Girando…</span>';
    const n = cur.opts.length, seg = 360 / n;
    const idx = Math.floor(Math.random() * n);
    const jitter = (Math.random() - 0.5) * seg * 0.6;
    const desired = (((360 - (idx + 0.5) * seg - jitter) % 360) + 360) % 360;
    const delta = ((desired - (rot % 360) + 360) % 360) + 360 * (reduce() ? 1 : 5);
    if (window.EntreNosSfx && !reduce()) window.EntreNosSfx.spinTicks(n, rot, delta, 4.2);
    rot += delta;
    const g = $("#rtSpinG");
    $("#rtWheel").classList.add("is-spin");
    g.style.transition = reduce() ? "transform .6s ease-out" : "transform 4.2s cubic-bezier(.12,.6,.1,1)";
    g.style.transform = `rotate(${rot}deg)`;
    const done = () => {
      spinning = false;
      $("#rtWheel").classList.remove("is-spin");
      $("#rtSpin").disabled = false;
      $("#rtSpin").textContent = "Girar de novo";
      $("#rtResult").innerHTML = '<span class="rt-hint">Toquem em Girar</span>';
      $("#rwWin").textContent = cur.opts[idx];
      $("#rwFrom").textContent = cur.name || "";
      if (window.EntreNosApp && window.EntreNosApp.openModal) window.EntreNosApp.openModal("rtwin");
      if (window.EntreNosSfx) window.EntreNosSfx.play("roleta");
    };
    let fired = false;
    const once = () => { if (fired) return; fired = true; done(); };
    g.addEventListener("transitionend", once, { once: true });
    setTimeout(once, reduce() ? 900 : 4600);
  }

  function optRow(v) {
    return `<div class="rt-opt"><input class="input" maxlength="40" placeholder="Opção" value="${esc(v || "")}" autocomplete="off"><button type="button" class="icon-btn rt-x" aria-label="Remover opção">×</button></div>`;
  }
  function openForm(r) {
    if (!prem()) { upsell(); return; }
    editing = r ? r.id : null;
    $("#rtName").value = r ? r.name : "";
    const base = r ? r.opts : ["", "", ""];
    $("#rtOpts").innerHTML = base.map(optRow).join("");
    show("#rtForm");
  }
  function toast(m) { if (window.EntreNosApp && window.EntreNosApp.showToast) window.EntreNosApp.showToast(m); }

  function bind() {
    $("#rtOpen").addEventListener("click", () => window.EntreNosApp.goTo("roleta"));
    document.addEventListener("pad-premium", () => renderPick());
    $("#rtBack").addEventListener("click", () => {
      if (!$("#rtForm").hidden) { renderPick(); show("#rtPick"); return; }
      window.EntreNosApp.goTo("inicio");
    });
    document.querySelectorAll("[data-rt-tab]").forEach((t) => t.addEventListener("click", () => {
      if (spinning) return;
      if (t.dataset.rtTab === "play") { if (cur) show("#rtPlay"); } else { renderPick(); show("#rtPick"); }
    }));
    $("#rtPick").addEventListener("click", (e) => {
      if (e.target.closest("#rtNew")) { openForm(null); return; }
      const b = e.target.closest(".rt-pick"); if (!b) return;
      const isMine = b.dataset.mine === "1";
      const r = (isMine ? mine : PRESETS).find((x) => x.id === b.dataset.id);
      if (r && !isMine && r.tag === "Picante" && !prem()) { toast("A roleta Noite picante faz parte do Premium."); return; }
      if (r) open(r, isMine);
    });
    $("#rtSpin").addEventListener("click", spin);
    $("#rwAgain").addEventListener("click", () => { if (window.EntreNosApp) window.EntreNosApp.closeModal(); setTimeout(spin, 350); });
    $("#rtEdit").addEventListener("click", () => openForm(mine.find((x) => x.id === cur.id)));
    $("#rtDel").addEventListener("click", () => {
      if (!window.confirm("Apagar esta roleta?")) return;
      mine = mine.filter((x) => x.id !== cur.id); save(); open(PRESETS[0], false);
    });
    $("#rtAdd").addEventListener("click", () => {
      if ($("#rtOpts").children.length >= 10) { toast("No máximo 10 opções."); return; }
      $("#rtOpts").insertAdjacentHTML("beforeend", optRow(""));
    });
    $("#rtOpts").addEventListener("click", (e) => {
      const x = e.target.closest(".rt-x"); if (!x) return;
      if ($("#rtOpts").children.length <= 2) { toast("Mantenha ao menos 2 opções."); return; }
      x.parentElement.remove();
    });
    $("#rtForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const name = $("#rtName").value.trim() || "Minha roleta";
      const opts = Array.from($("#rtOpts").querySelectorAll("input")).map((i) => i.value.trim()).filter(Boolean);
      if (opts.length < 2) { toast("Escreva ao menos 2 opções."); return; }
      if (editing) { const r = mine.find((x) => x.id === editing); if (r) { r.name = name; r.opts = opts; } }
      else mine.push({ id: "m" + Date.now().toString(36), name, opts });
      save();
      const r = editing ? mine.find((x) => x.id === editing) : mine[mine.length - 1];
      open(r, true);
    });
  }

  window.EntreNosRoleta = { open() {
    let last = null; try { last = localStorage.getItem(KEY + "-last"); } catch { /* ignore */ }
    const m = mine.find((x) => x.id === last);
    const r = m || PRESETS.find((x) => x.id === last) || PRESETS[0];
    open(r, !!m);
  } };
  document.addEventListener("DOMContentLoaded", bind);
})();
