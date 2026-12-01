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
  const reduce = () => window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  let mine = [];
  try { mine = JSON.parse(localStorage.getItem(KEY) || "[]"); if (!Array.isArray(mine)) mine = []; } catch { mine = []; }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(mine)); } catch { /* ignore */ } };

  let cur = null;      // roleta aberta
  let rot = 0;         // rotação acumulada
  let spinning = false;
  let editing = null;  // id da roleta em edição, ou null para nova

  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const views = ["#rtPlay", "#rtForm"];
  function show(v, title) {
    views.forEach((s) => { const e = $(s); if (e) e.hidden = s !== v; });
    $("#rtTitle").textContent = title || "Roleta";
    window.scrollTo(0, 0);
  }

  function chips() {
    const all = PRESETS.map((r) => ({ r, m: false })).concat(mine.map((r) => ({ r, m: true })));
    $("#rtChips").innerHTML = all.map(({ r, m }) => `<button type="button" role="tab" class="rt-chip${cur && cur.id === r.id ? " is-on" : ""}" data-id="${esc(r.id)}" data-mine="${m ? 1 : 0}" aria-selected="${cur && cur.id === r.id}">${esc(r.name)}</button>`).join("") + '<button type="button" class="rt-chip rt-chip--add" id="rtNew">+ Criar</button>';
    const on = $("#rtChips .is-on"); if (on && on.scrollIntoView) on.scrollIntoView({ inline: "center", block: "nearest" });
  }

  function wheel() {
    const o = cur.opts, n = o.length, seg = 360 / n, R = 96;
    const pt = (a) => { const r = ((a - 90) * Math.PI) / 180; return [100 + R * Math.cos(r), 100 + R * Math.sin(r)]; };
    let out = "";
    o.forEach((t, i) => {
      const [x1, y1] = pt(i * seg), [x2, y2] = pt((i + 1) * seg);
      const c = COLORS[i % COLORS.length];
      const fill = n > 1 && i === n - 1 && n % COLORS.length === 1 ? COLORS[2] : c;
      const dark = LIGHT[fill] ? "#450221" : "#FFF7FF";
      const mid = (i + 0.5) * seg;
      const label = t.length > 14 ? t.slice(0, 13) + "…" : t;
      const fs = n <= 6 ? 8.2 : 7.2;
      out += `<path d="M100 100 L${x1.toFixed(2)} ${y1.toFixed(2)} A${R} ${R} 0 ${seg > 180 ? 1 : 0} 1 ${x2.toFixed(2)} ${y2.toFixed(2)}Z" fill="${fill}" stroke="#160713" stroke-width="1"/>` +
        `<text transform="rotate(${(mid - 90).toFixed(2)} 100 100)" x="179" y="100" text-anchor="end" dominant-baseline="central" font-size="${fs}" font-weight="600" fill="${dark}" font-family="Poppins, system-ui, sans-serif">${esc(label)}</text>`;
    });
    out += '<circle cx="100" cy="100" r="9" fill="#160713" stroke="#FFF7FF" stroke-width="2"/>';
    $("#rtWheel").innerHTML = `<g id="rtSpinG" style="transform-origin:100px 100px;transform:rotate(${rot}deg)">${out}</g>`;
  }

  function open(r, isMine) {
    cur = { ...r, mine: !!isMine, opts: r.opts.slice() };
    rot = 0;
    wheel();
    $("#rtResult").innerHTML = '<span class="rt-hint">Toquem em Girar</span>';
    $("#rtTools").hidden = !cur.mine;
    $("#rtSpin").textContent = "Girar";
    try { localStorage.setItem(KEY + "-last", cur.id); } catch { /* ignore */ }
    chips();
    show("#rtPlay", "Roleta");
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
    rot += delta;
    const g = $("#rtSpinG");
    g.style.transition = reduce() ? "transform .6s ease-out" : "transform 4.2s cubic-bezier(.12,.6,.1,1)";
    g.style.transform = `rotate(${rot}deg)`;
    const done = () => {
      spinning = false;
      $("#rtSpin").disabled = false;
      $("#rtSpin").textContent = "Girar de novo";
      $("#rtResult").innerHTML = `<span class="rt-win">${esc(cur.opts[idx])}</span>`;
      if (window.EntreNosFx && window.EntreNosFx.chime) { try { window.EntreNosFx.chime(); } catch { /* ignore */ } }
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
    editing = r ? r.id : null;
    $("#rtName").value = r ? r.name : "";
    const base = r ? r.opts : ["", "", ""];
    $("#rtOpts").innerHTML = base.map(optRow).join("");
    show("#rtForm", r ? "Editar roleta" : "Nova roleta");
  }
  function toast(m) { if (window.EntreNosApp && window.EntreNosApp.showToast) window.EntreNosApp.showToast(m); }

  function bind() {
    $("#rtOpen").addEventListener("click", () => window.EntreNosApp.goTo("roleta"));
    $("#rtBack").addEventListener("click", () => {
      if (!$("#rtForm").hidden) { show("#rtPlay", "Roleta"); return; }
      window.EntreNosApp.goTo("inicio");
    });
    $("#rtChips").addEventListener("click", (e) => {
      if (e.target.closest("#rtNew")) { openForm(null); return; }
      const b = e.target.closest(".rt-chip"); if (!b || spinning) return;
      const isMine = b.dataset.mine === "1";
      const r = (isMine ? mine : PRESETS).find((x) => x.id === b.dataset.id);
      if (r) open(r, isMine);
    });
    $("#rtSpin").addEventListener("click", spin);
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
