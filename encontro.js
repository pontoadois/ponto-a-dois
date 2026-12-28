/* Nosso encontro: o casal monta o roteiro do encontro, parada por parada.
   O roteiro fica na conta (tabelas couple_dates e date_stops) e vai para o outro por um link.
   Gratuito: 1 encontro planejado por vez. Premium: encontros sem limite, modo surpresa e álbum de fotos. O casal monta cada roteiro do zero.
   As regras também são conferidas no servidor. */
(function () {
  "use strict";
  const $ = (s) => document.querySelector(s);
  const auth = () => window.EntreNosAuth;
  const app = () => window.EntreNosApp;
  const D = () => window.EntreNosData;
  const prem = () => !!(app() && app().isPremium && app().isPremium());
  const toast = (m) => app() && app().showToast(m);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const reduce = () => window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const I = (p, w = 20) => `<svg width="${w}" height="${w}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
  const ICO = {
    restaurante: I('<path d="M7 3v8a2 2 0 0 0 4 0V3M9 11v10M17 3c-2 0-3 2.5-3 6h3v12"/>'),
    bar: I('<path d="M5 4h14l-7 8zM12 12v8M8 20h8"/>'),
    cafe: I('<path d="M4 9h13v4a6 6 0 0 1-6 6h-1a6 6 0 0 1-6-6zM17 10h1.5a2.5 2.5 0 0 1 0 5H17M8 2.5c0 1.5 1 1.5 1 3M12 2.5c0 1.5 1 1.5 1 3"/>'),
    cinema: I('<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18M7 6l2 4M12 6l2 4M17 6l2 4"/>'),
    passeio: I('<path d="M13 4.5a1.5 1.5 0 1 0 0-.01M10 21l2-6 3 3v3M8 12l3-4 4 2 2 3M11 8l-1 5"/>'),
    parque: I('<path d="M12 21v-6M7 15h10L12 4z"/><path d="M5 21h14"/>'),
    show: I('<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>'),
    casa: I('<path d="M3 11 12 4l9 7M5 9.5V20h14V9.5M10 20v-5h4v5"/>'),
    viagem: I('<path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/>'),
    outro: I('<path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.6"/>'),
  };
  const KINDS = [["restaurante", "Restaurante"], ["bar", "Bar"], ["cafe", "Café"], ["cinema", "Cinema"], ["passeio", "Passeio"], ["parque", "Parque"], ["show", "Show"], ["casa", "Em casa"], ["viagem", "Viagem"], ["outro", "Outro"]];
  const kindName = (k) => (KINDS.find((x) => x[0] === k) || KINDS[9])[1];
  const CROWN = I('<path d="M11.562 3.266a.5.5 0 0 1 .876 0L15.39 8.87a1 1 0 0 0 1.516.294L21.183 5.5a.5.5 0 0 1 .798.519l-2.834 10.246a1 1 0 0 1-.956.734H5.81a1 1 0 0 1-.957-.734L2.02 6.02a.5.5 0 0 1 .798-.519l4.276 3.664a1 1 0 0 0 1.516-.294z M5 21h14"/>', 16);
  const STAR = (on) => `<svg width="30" height="30" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4L2.8 9.5l6.4-.8z" fill="${on ? "#FB1669" : "none"}" stroke="#FB1669" stroke-width="1.6" stroke-linejoin="round"/></svg>`;
  const IC = {
    up: I('<path d="m18 15-6-6-6 6"/>', 16), down: I('<path d="m6 9 6 6 6-6"/>', 16),
    share: I('<path d="M4 12v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7M16 6l-4-4-4 4M12 2v13"/>', 18),
    play: I('<path d="M7 4v16l13-8z"/>', 18), map: I('<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2zM9 4v14M15 6v14"/>', 16),
    nav: I('<path d="m3 11 19-9-9 19-2-8z"/>', 16), cam: I('<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>', 18),
    lock: I('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>', 16),
    gift: I('<path d="M20 12v9H4v-9M2 7h20v5H2zM12 21V7M12 7H7.5a2.5 2.5 0 1 1 0-5C11 2 12 7 12 7zM12 7h4.5a2.5 2.5 0 1 0 0-5C13 2 12 7 12 7z"/>', 18),
  };

  const ERR = {
    limite_gratuito: "No plano gratuito é um encontro planejado por vez. Concluam ou apaguem o atual, ou passem para o Premium.",
    premium_surpresa: "O modo surpresa é do Premium.",
    premium_roteiro: "Os roteiros prontos são do Premium.",
    premium_album: "O álbum de fotos do encontro é do Premium.",
    limite_paradas: "Cada encontro pode ter até 12 paradas.",
    error: "Não foi possível salvar. Verifique a conexão e tente de novo.",
  };

  let dates = [];
  let loaded = false;
  let cur = null;         // encontro aberto
  let view = "home";
  let stopEdit = null;    // parada em edição (objeto) ou {} para nova
  let stopForm = null;    // valores do formulário de parada
  let runIdx = 0;
  let suggest = null;     // carta sugerida na parada atual
  let fin = { rating: 0, memory: "", photos: [] };
  let askDel = null;
  let busy = false;

  const fmtDay = (d) => {
    if (!d) return "";
    const [y, m, dd] = String(d).split("-").map(Number);
    const dt = new Date(y, m - 1, dd);
    return dt.toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" });
  };
  const hhmm = (t) => (t ? String(t).slice(0, 5) : "");
  const mapsUrl = (s) => "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent([s.name, s.address].filter(Boolean).join(", "));
  const wazeUrl = (s) => "https://waze.com/ul?q=" + encodeURIComponent([s.name, s.address].filter(Boolean).join(", ")) + "&navigate=yes";
  const photo = (p) => (p ? auth().datePhotoUrl(p) : "");
  const shareUrl = (d) => location.origin + location.pathname.replace(/index\.html$/, "") + "?encontro=" + d.share_token;
  const planned = () => dates.filter((d) => d.status === "planejado");
  const canPlan = () => prem() || planned().length < 1;

  /* ---------- Dia e horário: digitar ou escolher (calendário e roleta de horas) ---------- */
  const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
  const p2 = (n) => String(n).padStart(2, "0");
  const CAL_I = I('<path d="M8 2v4 M16 2v4 M3 10h18 M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z"/>', 20);
  const CLK_I = I('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', 20);
  const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
  const ROW = 44; // altura de cada linha da roleta
  // valor guardado (AAAA-MM-DD ou HH:MM) -> texto do campo, e o contrário
  const toTxt = (kind, v) => { if (!v) return ""; if (kind === "date") { const [y, m, d] = v.split("-"); return `${d}/${m}/${y}`; } return v; };
  function fromTxt(kind, t) {
    if (kind === "date") {
      const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(t); if (!m) return null;
      const d = +m[1], mo = +m[2], y = +m[3], dt = new Date(y, mo - 1, d);
      return dt.getFullYear() === y && dt.getMonth() === mo - 1 && dt.getDate() === d && y >= 2000 && y <= 2100 ? `${m[3]}-${m[2]}-${m[1]}` : null;
    }
    const m = /^(\d{2}):(\d{2})$/.exec(t);
    return m && +m[1] < 24 && +m[2] < 60 ? t : null;
  }
  function mask(kind, raw) {
    const d = raw.replace(/\D/g, "").slice(0, kind === "date" ? 8 : 4);
    if (kind === "date") return d.length > 4 ? `${d.slice(0, 2)}/${d.slice(2, 4)}/${d.slice(4)}` : d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d;
    return d.length > 2 ? `${d.slice(0, 2)}:${d.slice(2)}` : d;
  }
  const hintTxt = (kind, v) => (kind === "date" && v ? cap(fmtDay(v)) : "");
  function pickHtml(kind, id, v, lbl) {
    const isD = kind === "date";
    return `<div class="ed-pick" data-kind="${kind}"><div class="ed-pick-field"><input class="ed-pick-in" type="text" inputmode="numeric" autocomplete="off" id="${id}Txt" maxlength="${isD ? 10 : 5}" placeholder="${isD ? "DD/MM/AAAA" : "HH:MM"}" value="${esc(toTxt(kind, v))}" aria-labelledby="${lbl}"><button type="button" class="ed-pick-btn" data-pick="${id}" aria-haspopup="dialog" aria-expanded="false" aria-label="${isD ? "Abrir o calendário" : "Escolher o horário na lista"}">${isD ? CAL_I : CLK_I}</button></div><input type="hidden" id="${id}" value="${esc(v)}"><small class="ed-pick-hint">${esc(hintTxt(kind, v))}</small><div class="cal-pop ed-pop" role="dialog" aria-label="${isD ? "Escolher o dia" : "Escolher o horário"}" hidden></div></div>`;
  }
  let pk = null; // { box, kind, vy, vm, h, m }
  const boxVal = (box) => box.querySelector('input[type="hidden"]');
  function wheel(cls, n, sel) {
    let li = ""; for (let i = 0; i < n; i++) li += `<li data-v="${p2(i)}"${p2(i) === sel ? ' class="is-sel"' : ""}>${p2(i)}</li>`;
    return `<ul class="ed-wheel ${cls}" tabindex="0" role="listbox">${li}</ul>`;
  }
  function pickRender() {
    const { box, kind } = pk, pop = box.querySelector(".ed-pop"), v = boxVal(box).value;
    if (kind === "date") {
      const first = new Date(pk.vy, pk.vm, 1).getDay(), days = new Date(pk.vy, pk.vm + 1, 0).getDate(), n = new Date();
      const today = `${n.getFullYear()}-${p2(n.getMonth() + 1)}-${p2(n.getDate())}`;
      let cells = "";
      for (let i = 0; i < first; i++) cells += '<span class="cal-empty"></span>';
      for (let d = 1; d <= days; d++) { const iso = `${pk.vy}-${p2(pk.vm + 1)}-${p2(d)}`; cells += `<button type="button" class="cal-day${iso === v ? " is-sel" : ""}${iso === today ? " is-today" : ""}" data-iso="${iso}">${d}</button>`; }
      pop.innerHTML = `<div class="cal-head"><button type="button" class="cal-nav" data-step="-1" aria-label="Mês anterior">‹</button><b class="cal-title">${MESES[pk.vm]} ${pk.vy}</b><button type="button" class="cal-nav" data-step="1" aria-label="Próximo mês">›</button></div><div class="cal-week"><span>D</span><span>S</span><span>T</span><span>Q</span><span>Q</span><span>S</span><span>S</span></div><div class="cal-grid">${cells}</div><div class="cal-foot"><button type="button" class="cal-link" data-act="clear">Limpar</button><button type="button" class="cal-link" data-act="today">Hoje</button></div>`;
      return;
    }
    pop.innerHTML = `<div class="ed-wheels"><i class="ed-wheel-band" aria-hidden="true"></i>${wheel("ed-wheel--h", 24, pk.h)}<b class="ed-wheel-sep" aria-hidden="true">:</b>${wheel("ed-wheel--m", 60, pk.m)}</div><div class="cal-foot"><button type="button" class="cal-link" data-act="clear">Limpar</button><button type="button" class="cal-link" data-act="ok">Pronto</button></div>`;
    pop.querySelectorAll(".ed-wheel").forEach((ul) => {
      const isH = ul.classList.contains("ed-wheel--h");
      ul.scrollTop = (+(isH ? pk.h : pk.m)) * ROW;
      let tm = 0;
      ul.addEventListener("scroll", () => {
        clearTimeout(tm);
        tm = setTimeout(() => {
          if (!pk) return;
          const i = Math.max(0, Math.min((isH ? 23 : 59), Math.round(ul.scrollTop / ROW)));
          pk[isH ? "h" : "m"] = p2(i);
          ul.querySelectorAll("li").forEach((li, k) => li.classList.toggle("is-sel", k === i));
          setVal(pk.box, `${pk.h}:${pk.m}`, false);
        }, 90);
      }, { passive: true });
      ul.addEventListener("keydown", (e) => {
        if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
        e.preventDefault(); ul.scrollBy({ top: e.key === "ArrowUp" ? -ROW : ROW, behavior: "smooth" });
      });
    });
  }
  // guarda o valor e atualiza o campo; "fire" avisa quem precisa salvar
  function setVal(box, v, fire) {
    const kind = box.dataset.kind, hid = boxVal(box), txt = box.querySelector(".ed-pick-in");
    const changed = hid.value !== v;
    hid.value = v;
    if (document.activeElement !== txt || !fire) txt.value = toTxt(kind, v);
    txt.classList.remove("is-bad");
    box.querySelector(".ed-pick-hint").textContent = hintTxt(kind, v);
    if (fire && changed) hid.dispatchEvent(new Event("change", { bubbles: true }));
  }
  function pickClose(fire = true) {
    if (!pk) return;
    const { box } = pk;
    box.querySelector(".ed-pop").hidden = true;
    box.querySelector(".ed-pick-btn").setAttribute("aria-expanded", "false");
    if (fire) boxVal(box).dispatchEvent(new Event("change", { bubbles: true }));
    pk = null;
  }
  function bindPickers(root) {
    root.addEventListener("input", (e) => {
      const t = e.target; if (!t.classList || !t.classList.contains("ed-pick-in")) return;
      const box = t.closest(".ed-pick"), kind = box.dataset.kind;
      const m = mask(kind, t.value); if (m !== t.value) t.value = m;
      if (!m) { setVal(box, "", true); return; }
      const v = fromTxt(kind, m);
      t.classList.toggle("is-bad", !v && m.length === (kind === "date" ? 10 : 5));
      if (v) setVal(box, v, true);
    });
    root.addEventListener("focusout", (e) => {
      const t = e.target; if (!t.classList || !t.classList.contains("ed-pick-in")) return;
      const box = t.closest(".ed-pick");
      if (t.value && !fromTxt(box.dataset.kind, t.value)) { t.value = toTxt(box.dataset.kind, boxVal(box).value); t.classList.remove("is-bad"); }
    });
    root.addEventListener("click", (e) => {
      const b = e.target.closest(".ed-pick-btn");
      if (b) {
        e.stopPropagation();
        const box = b.closest(".ed-pick");
        if (pk && pk.box === box) { pickClose(); return; }
        pickClose();
        const v = boxVal(box).value, kind = box.dataset.kind;
        const base = v && kind === "date" ? new Date(v + "T12:00:00") : new Date();
        const [h, m] = kind === "time" && v ? v.split(":") : ["20", "00"];
        pk = { box, kind, vy: base.getFullYear(), vm: base.getMonth(), h, m };
        box.querySelector(".ed-pop").hidden = false; b.setAttribute("aria-expanded", "true");
        pickRender();
        if (kind === "time" && !v) setVal(box, `${h}:${m}`, false);
        return;
      }
      const pop = e.target.closest(".ed-pop");
      if (!pop || !pk) return;
      e.stopPropagation();
      const li = e.target.closest(".ed-wheel li");
      if (li) { const ul = li.parentElement; ul.scrollTo({ top: [...ul.children].indexOf(li) * ROW, behavior: "smooth" }); return; }
      const t = e.target.closest("button"); if (!t) return;
      if (t.dataset.step) { const n = pk.vm + (+t.dataset.step); pk.vy += Math.floor(n / 12); pk.vm = ((n % 12) + 12) % 12; pickRender(); }
      else if (t.dataset.iso) { setVal(pk.box, t.dataset.iso, false); pickClose(); }
      else if (t.dataset.act === "clear") { setVal(pk.box, "", false); pickClose(); }
      else if (t.dataset.act === "today") { const n = new Date(); setVal(pk.box, `${n.getFullYear()}-${p2(n.getMonth() + 1)}-${p2(n.getDate())}`, false); pickClose(); }
      else if (t.dataset.act === "ok") { setVal(pk.box, `${pk.h}:${pk.m}`, false); pickClose(); }
    }, true);
  }
  document.addEventListener("click", (e) => { if (pk && !pk.box.contains(e.target)) pickClose(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && pk) { const b = pk.box.querySelector(".ed-pick-btn"); pickClose(); b.focus(); } });

  function paint(html) {
    pk = null;
    const el = $("#edView");
    el.innerHTML = html;
    const sc = document.querySelector('.screen[data-screen="encontro"]');
    if (sc) sc.scrollTop = 0;
    window.scrollTo({ top: 0 });
  }

  async function load() {
    const r = await auth().listDates();
    if (!r.ok) { toast("Não foi possível carregar os encontros. Verifique a conexão."); return false; }
    dates = r.dates; loaded = true;
    if (cur) cur = dates.find((d) => d.id === cur.id) || null;
    return true;
  }

  /* ---------- Início da tela ---------- */
  function stopsLine(d) {
    const n = d.stops.length;
    return n ? `${n} ${n === 1 ? "parada" : "paradas"}` : "Sem paradas ainda";
  }
  function renderHome() {
    view = "home";
    const plan = planned(), done = dates.filter((d) => d.status === "concluido");
    const sub = prem() ? "No Premium, vocês planejam quantos quiserem." : "No plano gratuito, um encontro planejado por vez.";
    const items = plan.map((d) => `<article class="ed-item" data-open="${esc(d.id)}" role="button" tabindex="0">
        <span class="ed-item-ico">${ICO[(d.stops[0] && d.stops[0].kind) || "outro"]}</span>
        <span class="ed-item-txt"><b>${esc(d.title)}</b><small>${esc([fmtDay(d.day), stopsLine(d)].filter(Boolean).join(" · "))}</small>${d.surprise ? '<em class="ed-chip">Surpresa</em>' : ""}</span>
        <span class="ed-item-go">${I('<path d="m9 18 6-6-6-6"/>', 18)}</span></article>`).join("");
    const past = done.map((d) => `<article class="ed-past" data-open="${esc(d.id)}" role="button" tabindex="0"><span class="ed-past-top"><b>${esc(d.title)}</b><span class="ed-stars-sm" aria-label="Nota ${d.rating || 0} de 5">${[1, 2, 3, 4, 5].map((n) => `<i class="${n <= (d.rating || 0) ? "on" : ""}"></i>`).join("")}</span></span><small>${esc(fmtDay(d.day) || "")}</small>${d.memory ? `<q>${esc(d.memory)}</q>` : ""}</article>`).join("");
    const newBtn = canPlan()
      ? `<button type="button" class="btn btn--primary btn--lg btn--block" id="edNew">${IC.play.replace("M7 4v16l13-8z", "M12 5v14M5 12h14")}Planejar um encontro</button>`
      : `<button type="button" class="btn btn--ghost btn--lg btn--block is-locked" id="edNew"><span class="nc-lockico">${CROWN}</span>Planejar mais de um no Premium</button>`;
    paint(`<div class="nc-head"><h2 class="rt-title">Os encontros de vocês</h2><p class="rt-sub">${sub}</p></div>
      ${items ? `<div class="ed-list">${items}</div>` : `<div class="nc-empty"><b>Nenhum encontro planejado</b><p>Montem o roteiro com os lugares, os horários e uma observação em cada parada. Depois é só mandar o link para o outro.</p></div>`}
      ${newBtn}
      ${past ? `<div class="ed-sec"><h3 class="ed-h3">Encontros que vocês viveram</h3><div class="ed-pasts">${past}</div></div>` : ""}`);
  }

  /* ---------- Novo encontro / roteiro pronto ---------- */
  async function createDate(tpl) {
    if (busy) return;
    if (!canPlan()) { toast(ERR.limite_gratuito); app().goTo("plano"); return; }
    if (tpl && !prem()) { toast(ERR.premium_roteiro); app().goTo("plano"); return; }
    busy = true;
    const r = await auth().saveDate({ title: tpl ? tpl.title : "Nosso encontro", template: tpl ? tpl.id : null });
    if (!r.ok) { busy = false; toast(ERR[r.reason] || ERR.error); if (/^(limite_gratuito|premium)/.test(r.reason)) app().goTo("plano"); return; }
    if (tpl) {
      for (let i = 0; i < tpl.stops.length; i++) {
        const [kind, name, at, note] = tpl.stops[i];
        await auth().saveStop({ date_id: r.id, pos: i, kind, name, at_time: at, note: note || null });
      }
    }
    await load();
    busy = false;
    cur = dates.find((d) => d.id === r.id) || null;
    if (cur) renderPlan(true); else renderHome();
  }

  /* ---------- Roteiro (editar) ---------- */
  function stopHtml(s, i, n, opts) {
    const pic = s.photo_path ? `<img class="ed-stop-pic" src="${esc(photo(s.photo_path))}" alt="" loading="lazy">` : `<span class="ed-stop-ico">${ICO[s.kind] || ICO.outro}</span>`;
    const links = s.address ? `<div class="ed-links"><a class="nc-mini" href="${esc(mapsUrl(s))}" target="_blank" rel="noopener">${IC.map}Maps</a><a class="nc-mini" href="${esc(wazeUrl(s))}" target="_blank" rel="noopener">${IC.nav}Waze</a></div>` : "";
    const acts = opts.edit ? (askDel === s.id
      ? `<div class="nc-ask"><span>Tirar esta parada?</span><button type="button" class="nc-mini nc-mini--danger" data-sdel-yes="${esc(s.id)}">Tirar</button><button type="button" class="nc-mini" data-sdel-no>Cancelar</button></div>`
      : `<div class="nc-acts"><button type="button" class="nc-mini" data-sedit="${esc(s.id)}">Editar</button><button type="button" class="nc-mini" data-sdel="${esc(s.id)}">Tirar</button>${opts.move ? `<span class="ed-move"><button type="button" class="nc-mini ed-mv" data-up="${i}" ${i === 0 ? "disabled" : ""} aria-label="Subir">${IC.up}</button><button type="button" class="nc-mini ed-mv" data-down="${i}" ${i === n - 1 ? "disabled" : ""} aria-label="Descer">${IC.down}</button></span>` : ""}</div>`) : "";
    return `<article class="ed-stop"><div class="ed-stop-rail"><span class="ed-stop-n">${i + 1}</span></div><div class="ed-stop-body">
      <div class="ed-stop-head">${pic}<div class="ed-stop-txt"><span class="ed-stop-meta">${esc([hhmm(s.at_time), kindName(s.kind)].filter(Boolean).join(" · "))}</span><b>${esc(s.name)}</b>${s.address ? `<small>${esc(s.address)}</small>` : ""}</div></div>
      ${s.note ? `<p class="ed-note">${esc(s.note)}</p>` : ""}${links}${acts}</div></article>`;
  }

  function renderPlan(fresh) {
    view = "plan"; askDel = fresh ? null : askDel;
    const d = cur; if (!d) { renderHome(); return; }
    const n = d.stops.length;
    const sw = (id, on, lbl, help, locked) => `<label class="ed-sw${locked ? " is-locked" : ""}"><span class="ed-sw-txt"><b>${lbl}${locked ? ` <span class="ed-lock">${CROWN}Premium</span>` : ""}</b><small>${help}</small></span><input type="checkbox" class="sw" id="${id}" ${on ? "checked" : ""}></label>`;
    paint(`<div class="nc-head"><h2 class="rt-title">Roteiro do encontro</h2></div>
      <div class="nc-field"><label class="st-label" for="edTitle">Nome do encontro</label><input class="input" id="edTitle" maxlength="60" value="${esc(d.title)}" placeholder="Ex.: Nosso sábado"></div>
      <div class="nc-field"><span class="st-label" id="edDayLbl">Dia</span>${pickHtml("date", "edDay", d.day || "", "edDayLbl")}</div>
      <div class="ed-sec"><h3 class="ed-h3">Paradas</h3>
        ${n ? `<div class="ed-stops">${d.stops.map((s, i) => stopHtml(s, i, n, { edit: true, move: true })).join("")}</div>` : `<div class="nc-empty"><b>Nenhuma parada ainda</b><p>Adicionem os lugares na ordem do encontro: onde começa, para onde vão depois e como termina.</p></div>`}
        <button type="button" class="btn btn--ghost btn--lg btn--block" id="edAddStop" ${n >= 12 ? "disabled" : ""}>+ Adicionar parada</button>
      </div>
      <div class="ed-sec"><h3 class="ed-h3">Opções</h3>
        ${sw("edSuggest", d.suggest_cards, "Sugerir cartas do jogo", "Em cada parada aparece uma carta leve. Dá para trocar ou pular.")}
        ${sw("edSurprise", d.surprise, "Modo surpresa", "Pelo link, o outro só vê cada parada na hora dela.", !prem())}
        <div class="nc-field" ${d.surprise ? "hidden" : ""}><span class="st-label" id="edModeLbl">Quem recebe o link</span><div class="nc-timer" role="radiogroup" aria-labelledby="edModeLbl"><button type="button" class="nc-tm${d.share_mode === "ver" ? " is-on" : ""}" role="radio" aria-checked="${d.share_mode === "ver"}" data-mode="ver">Só vê</button><button type="button" class="nc-tm${d.share_mode === "editar" ? " is-on" : ""}" role="radio" aria-checked="${d.share_mode === "editar"}" data-mode="editar">Pode editar</button></div></div>
      </div>
      <button type="button" class="btn btn--ghost btn--lg btn--block" id="edShare">${IC.share}Mandar o link para o outro</button>
      <button type="button" class="btn btn--primary btn--lg btn--block" id="edStart" ${n ? "" : "disabled"}>${IC.play}Começar o encontro</button>
      ${askDel === "date" ? `<div class="nc-ask ed-ask-date"><span>Apagar este encontro e todas as paradas? Não dá para desfazer.</span><button type="button" class="nc-mini nc-mini--danger" id="edDelYes">Apagar</button><button type="button" class="nc-mini" id="edDelNo">Cancelar</button></div>` : `<button type="button" class="ed-link-btn" id="edDel">Apagar encontro</button>`}`);
  }

  async function savePlanFields() {
    const d = cur; if (!d) return;
    const title = ($("#edTitle") && $("#edTitle").value.trim()) || "Nosso encontro";
    const day = ($("#edDay") && $("#edDay").value) || null;
    if (title === d.title && (day || null) === (d.day || null)) return;
    const r = await auth().saveDate({ title, day }, d.id);
    if (r.ok) { d.title = title; d.day = day; } else toast(ERR[r.reason] || ERR.error);
  }
  async function setOpt(row) {
    const d = cur;
    const r = await auth().saveDate(row, d.id);
    if (!r.ok) { toast(ERR[r.reason] || ERR.error); if (/^premium/.test(r.reason)) app().goTo("plano"); renderPlan(); return; }
    Object.assign(d, row); if (row.surprise) d.share_mode = "ver";
    renderPlan();
  }
  async function move(i, dir) {
    const s = cur.stops, j = i + dir;
    if (j < 0 || j >= s.length) return;
    [s[i], s[j]] = [s[j], s[i]];
    renderPlan();
    await Promise.all(s.map((x, k) => (x.pos !== k ? auth().saveStop({ pos: (x.pos = k) }, x.id) : null)));
  }

  /* ---------- Parada (formulário) ---------- */
  function renderStop() {
    view = "stop";
    const f = stopForm;
    const pic = f.photo_path ? `<div class="ed-photo"><img src="${esc(photo(f.photo_path))}" alt="Foto do lugar"><button type="button" class="nc-mini" id="edPhotoDel">Tirar foto</button></div>` : "";
    paint(`<form id="edStopForm" novalidate><div class="nc-head"><h2 class="rt-title">${stopEdit && stopEdit.id ? "Editar parada" : "Nova parada"}</h2></div>
      <span class="st-label">Tipo de lugar</span>
      <div class="nc-fmts ed-kinds" role="radiogroup" aria-label="Tipo de lugar">${KINDS.map(([k, t]) => `<button type="button" class="nc-fmt ed-kind${k === f.kind ? " is-on" : ""}" role="radio" aria-checked="${k === f.kind}" data-kind="${k}">${ICO[k].replace(/width="20" height="20"/, 'width="16" height="16"')}${t}</button>`).join("")}</div>
      <div class="nc-field"><label class="st-label" for="edSName">Nome do lugar</label><input class="input" id="edSName" maxlength="80" value="${esc(f.name)}" placeholder="${f.kind === "casa" ? "Ex.: Casa do meu amor" : "Ex.: Cantina da Praça"}"></div>
      <div class="nc-field" ${f.kind === "casa" ? "hidden" : ""}><label class="st-label" for="edSAddr">Endereço do lugar (opcional)</label><input class="input" id="edSAddr" maxlength="160" value="${esc(f.address)}" placeholder="Ex.: Rua das Flores, 120, Centro" autocomplete="off"><p class="nc-help">Com o endereço, aparecem os botões para abrir no Maps e no Waze.</p></div>
      <div class="nc-field"><span class="st-label" id="edSTimeLbl">Horário (opcional)</span>${pickHtml("time", "edSTime", hhmm(f.at_time), "edSTimeLbl")}</div>
      <div class="nc-field"><label class="st-label" for="edSNote">Observação (opcional)</label><textarea class="input nc-ta" id="edSNote" maxlength="200" rows="2" placeholder="Ex.: Reservar mesa na varanda.">${esc(f.note)}</textarea></div>
      <div class="nc-field"><span class="st-label">Foto do lugar (opcional)</span>${pic}<label class="btn btn--ghost btn--block ed-photo-btn">${IC.cam}<span>${f.photo_path ? "Trocar foto" : "Escolher foto"}</span><input type="file" id="edSPhoto" accept="image/*" hidden></label></div>
      <p class="nc-err" id="edSErr" role="alert" hidden></p>
      <button type="submit" class="btn btn--primary btn--lg btn--block" id="edSSave">Salvar parada</button>
      <button type="button" class="btn btn--ghost btn--lg btn--block" id="edSCancel">Cancelar</button></form>`);
  }
  function readStop() {
    const f = stopForm;
    f.name = $("#edSName").value; f.address = $("#edSAddr").value; f.at_time = $("#edSTime").value; f.note = $("#edSNote").value;
  }
  function openStop(s) {
    stopEdit = s || {};
    stopForm = { kind: (s && s.kind) || "restaurante", name: (s && s.name) || "", address: (s && s.address) || "", at_time: (s && s.at_time) || "", note: (s && s.note) || "", photo_path: (s && s.photo_path) || null, orig: (s && s.photo_path) || null, added: [] };
    renderStop();
  }
  async function saveStopForm() {
    if (busy) return;
    readStop();
    const f = stopForm, err = $("#edSErr");
    if (!f.name.trim()) { err.textContent = "Escreva o nome do lugar."; err.hidden = false; $("#edSName").focus(); return; }
    busy = true; $("#edSSave").disabled = true;
    const row = { kind: f.kind, name: f.name.trim(), address: f.kind === "casa" ? null : (f.address.trim() || null), at_time: f.at_time || null, note: f.note.trim() || null, photo_path: f.photo_path || null };
    if (!stopEdit.id) { row.date_id = cur.id; row.pos = cur.stops.length; }
    const r = await auth().saveStop(row, stopEdit.id);
    busy = false;
    if (!r.ok) { $("#edSSave").disabled = false; err.textContent = ERR[r.reason] || ERR.error; err.hidden = false; return; }
    const drop = f.added.filter((p) => p !== f.photo_path);
    if (f.orig && f.orig !== f.photo_path) drop.push(f.orig);
    auth().removeDatePhotos(drop);
    await load(); renderPlan(true);
  }
  function cancelStop() {
    const f = stopForm;
    auth().removeDatePhotos(f.added);
    renderPlan(true);
  }

  /* ---------- Durante o encontro ---------- */
  function pickCard() {
    const all = (D() && D().cards) || [];
    const pool = all.filter((c) => c.int === "leve" && !c.forGender && c.cat !== "cantada" && c.fmt !== "missao" && ["pergunta", "frase", "historia", "escolha", "juntos"].includes(c.fmt));
    if (!pool.length) return null;
    let c = pool[Math.floor(Math.random() * pool.length)];
    if (suggest && pool.length > 1 && c.id === suggest.id) c = pool[(pool.indexOf(c) + 1) % pool.length];
    return c;
  }
  const names = () => {
    const p = auth().getProfile && auth().getProfile();
    return { a: (p && p.display_name) || "Você", b: (p && p.spouse_name) || "seu amor" };
  };
  function cardText(c) {
    const n = names();
    let t = String(c.text || "").replace(/\{atual\}/g, n.a).replace(/\{outro\}/g, n.b);
    if (c.fmt === "escolha" && Array.isArray(c.options) && c.options.length === 2) t += ` ${c.options[0]} ou ${c.options[1]}?`;
    return t;
  }
  function renderRun() {
    view = "run";
    const d = cur, s = d.stops[runIdx], n = d.stops.length, last = runIdx === n - 1;
    if (d.suggest_cards && !suggest) suggest = pickCard();
    const pic = s.photo_path ? `<img class="ed-run-pic" src="${esc(photo(s.photo_path))}" alt="">` : `<span class="ed-run-ico">${ICO[s.kind] || ICO.outro}</span>`;
    const card = d.suggest_cards && suggest ? `<div class="ed-card"><span class="ed-card-tag">Carta para esta parada</span><p>${esc(cardText(suggest))}</p><div class="nc-acts"><button type="button" class="nc-mini" id="edCardNew">Outra carta</button><button type="button" class="nc-mini" id="edCardOff">Pular cartas</button></div></div>` : "";
    const reveal = d.surprise ? (s.revealed ? `<p class="nc-help ed-revealed">${IC.gift} O outro já vê esta parada.</p>` : `<button type="button" class="btn btn--ghost btn--block" id="edReveal">${IC.gift}Revelar esta parada para o outro</button>`) : "";
    const dots = d.stops.map((_, i) => `<i class="${i < runIdx ? "done" : i === runIdx ? "on" : ""}"></i>`).join("");
    paint(`<div class="nc-head"><h2 class="rt-title">${esc(d.title)}</h2><p class="rt-sub">Parada ${runIdx + 1} de ${n}</p></div>
      <div class="ed-dots" aria-hidden="true">${dots}</div>
      <article class="ed-run">${pic}<span class="ed-stop-meta">${esc([hhmm(s.at_time), kindName(s.kind)].filter(Boolean).join(" · "))}</span><h3>${esc(s.name)}</h3>${s.address ? `<small>${esc(s.address)}</small>` : ""}${s.note ? `<p class="ed-note">${esc(s.note)}</p>` : ""}
        ${s.address ? `<div class="ed-links"><a class="nc-mini" href="${esc(mapsUrl(s))}" target="_blank" rel="noopener">${IC.map}Abrir no Maps</a><a class="nc-mini" href="${esc(wazeUrl(s))}" target="_blank" rel="noopener">${IC.nav}Waze</a></div>` : ""}</article>
      ${card}${reveal}
      <button type="button" class="btn btn--primary btn--lg btn--block" id="edNext">${last ? "Terminar o encontro" : "Próxima parada"}</button>
      ${runIdx > 0 ? `<button type="button" class="btn btn--ghost btn--lg btn--block" id="edPrev">Parada anterior</button>` : ""}
      <button type="button" class="ed-link-btn" id="edRunExit">Voltar ao roteiro</button>`);
  }

  /* ---------- Fim: nota, frase, fotos e moedas ---------- */
  function renderFinish() {
    view = "finish";
    const ph = fin.photos.map((p, i) => `<span class="ed-alb-it"><img src="${esc(photo(p))}" alt=""><button type="button" data-alb-del="${i}" aria-label="Tirar foto">×</button></span>`).join("");
    const album = prem()
      ? `<div class="ed-alb">${ph}${fin.photos.length < 6 ? `<label class="ed-alb-add">${IC.cam}<span>Foto</span><input type="file" id="edAlbIn" accept="image/*" hidden></label>` : ""}</div>`
      : `<button type="button" class="ed-alb-lock" id="edAlbLock"><span class="nc-lockico">${CROWN}</span>Álbum com fotos do encontro no Premium</button>`;
    paint(`<div class="nc-head"><h2 class="rt-title">Como foi o encontro?</h2><p class="rt-sub">Guardem a lembrança e ganhem moedas no baú.</p></div>
      <div class="ed-stars" role="radiogroup" aria-label="Nota do encontro">${[1, 2, 3, 4, 5].map((n) => `<button type="button" class="ed-star" role="radio" aria-checked="${n === fin.rating}" aria-label="${n} de 5" data-star="${n}">${STAR(n <= fin.rating)}</button>`).join("")}</div>
      <div class="nc-field"><label class="st-label" for="edMem">Uma frase sobre o encontro (opcional)</label><textarea class="input nc-ta" id="edMem" maxlength="280" rows="3" placeholder="Ex.: A melhor parte foi o pôr do sol.">${esc(fin.memory)}</textarea></div>
      <div class="nc-field"><span class="st-label">Fotos do encontro</span>${album}</div>
      <button type="button" class="btn btn--primary btn--lg btn--block" id="edFinish">Concluir o encontro</button>
      <button type="button" class="btn btn--ghost btn--lg btn--block" id="edFinBack">Voltar</button>`);
  }
  async function finish() {
    if (busy) return;
    fin.memory = $("#edMem").value;
    busy = true; $("#edFinish").disabled = true;
    if (fin.photos.length) {
      const r0 = await auth().saveDate({ memory_photos: fin.photos }, cur.id);
      if (!r0.ok) { busy = false; $("#edFinish").disabled = false; toast(ERR[r0.reason] || ERR.error); return; }
    }
    const r = await auth().finishDate(cur.id, fin.rating, fin.memory);
    busy = false;
    if (!r.ok) { $("#edFinish").disabled = false; toast(r.reason === "ja_concluido" ? "Este encontro já foi concluído." : ERR.error); return; }
    const w = r.reward || {};
    toast(w.granted ? `Encontro guardado! +${w.coins || 0} moedas no baú.` : "Encontro guardado!");
    if (app().refreshHeader) app().refreshHeader();
    fin = { rating: 0, memory: "", photos: [] };
    await load(); cur = null; renderHome();
  }

  /* ---------- Encontro já vivido ---------- */
  function renderPast() {
    view = "past";
    const d = cur;
    const pics = (d.memory_photos || []).map((p) => `<img src="${esc(photo(p))}" alt="" loading="lazy">`).join("");
    paint(`<div class="nc-head"><h2 class="rt-title">${esc(d.title)}</h2><p class="rt-sub">${esc(fmtDay(d.day) || "Encontro vivido")}</p></div>
      <div class="ed-stars ed-stars--ro" aria-label="Nota ${d.rating || 0} de 5">${[1, 2, 3, 4, 5].map((n) => `<span class="ed-star">${STAR(n <= (d.rating || 0))}</span>`).join("")}</div>
      ${d.memory ? `<blockquote class="ed-quote">${esc(d.memory)}</blockquote>` : ""}
      ${pics ? `<div class="ed-alb ed-alb--ro">${pics}</div>` : ""}
      <div class="ed-sec"><h3 class="ed-h3">O roteiro</h3><div class="ed-stops">${d.stops.map((s, i) => stopHtml(s, i, d.stops.length, {})).join("")}</div></div>
      ${askDel === "date" ? `<div class="nc-ask ed-ask-date"><span>Apagar este encontro? Não dá para desfazer.</span><button type="button" class="nc-mini nc-mini--danger" id="edDelYes">Apagar</button><button type="button" class="nc-mini" id="edDelNo">Cancelar</button></div>` : `<button type="button" class="ed-link-btn" id="edDel">Apagar encontro</button>`}`);
  }

  // Encontro sem nenhuma parada é apagado sozinho ao sair, a não ser que o link já tenha sido enviado
  // (o outro pode estar adicionando as paradas pelo link).
  const SHARED_KEY = "pad-dates-shared";
  const sharedIds = () => { try { return JSON.parse(localStorage.getItem(SHARED_KEY) || "[]"); } catch { return []; } };
  const markShared = (id) => { try { const s = sharedIds(); if (!s.includes(id)) { s.push(id); localStorage.setItem(SHARED_KEY, JSON.stringify(s.slice(-50))); } } catch { /* ignore */ } };
  const isEmpty = (d) => d && d.status === "planejado" && !d.stops.length && !sharedIds().includes(d.id);
  async function dropEmpty(list) {
    const ids = list.filter(isEmpty).map((d) => d.id);
    if (!ids.length) return false;
    await Promise.all(ids.map((id) => auth().deleteDate(id)));
    dates = dates.filter((d) => !ids.includes(d.id));
    return true;
  }
  async function leavePlan() {
    const d = cur;
    await savePlanFields();
    cur = null;
    if (d) await dropEmpty([d]);
    renderHome();
  }

  async function shareLink(d) {
    markShared(d.id);
    await savePlanFields();
    const url = shareUrl(d);
    const text = `Preparei o roteiro do nosso encontro${d.day ? " de " + fmtDay(d.day) : ""} no Ponto a Dois:`;
    try {
      if (navigator.share) { await navigator.share({ title: d.title, text, url }); return; }
    } catch (e) { if (e && e.name === "AbortError") return; }
    try { await navigator.clipboard.writeText(url); toast("Link copiado. É só colar na conversa com o outro."); }
    catch { window.prompt ? window.prompt("Copie o link:", url) : toast(url); }
  }

  async function open() {
    if (!loaded) paint('<p class="nc-loading">Carregando…</p>');
    else if (view === "home") renderHome();
    if (await load()) {
      if (cur && view === "plan") { renderPlan(); return; }
      cur = null;
      await dropEmpty(dates);
      renderHome();
    }
  }
  function back() {
    if (view === "stop") { cancelStop(); return; }
    if (view === "run" || view === "finish") { renderPlan(true); return; }
    if (view === "plan") { leavePlan(); return; }
    if (view === "past") { cur = null; renderHome(); return; }
    app().goTo("inicio");
  }

  /* ---------- Cliques ---------- */
  function bindMain() {
    const root = $("#edView");
    root.addEventListener("click", async (e) => {
      const t = e.target.closest("button, [data-open], a");
      if (!t || t.tagName === "A") return;
      if (t.dataset.open) { cur = dates.find((d) => d.id === t.dataset.open); askDel = null; if (cur) (cur.status === "concluido" ? renderPast() : renderPlan(true)); return; }
      if (t.id === "edNew") { if (!canPlan()) { toast(ERR.limite_gratuito); app().goTo("plano"); return; } createDate(null); return; }
      if (t.id === "edAddStop") { await savePlanFields(); openStop(null); return; }
      if (t.dataset.sedit) { await savePlanFields(); openStop(cur.stops.find((s) => s.id === t.dataset.sedit)); return; }
      if (t.dataset.sdel) { askDel = t.dataset.sdel; await savePlanFields(); renderPlan(); return; }
      if (t.hasAttribute("data-sdel-no")) { askDel = null; renderPlan(); return; }
      if (t.dataset.sdelYes) {
        const s = cur.stops.find((x) => x.id === t.dataset.sdelYes);
        const r = await auth().deleteStop(t.dataset.sdelYes);
        if (!r.ok) { toast(ERR.error); return; }
        if (s && s.photo_path) auth().removeDatePhotos([s.photo_path]);
        askDel = null; await load(); renderPlan(); return;
      }
      if (t.dataset.up != null) { move(+t.dataset.up, -1); return; }
      if (t.dataset.down != null) { move(+t.dataset.down, 1); return; }
      if (t.dataset.mode) { if (cur.share_mode !== t.dataset.mode) { await savePlanFields(); setOpt({ share_mode: t.dataset.mode }); } return; }
      if (t.id === "edShare") { shareLink(cur); return; }
      if (t.id === "edStart") { await savePlanFields(); runIdx = 0; suggest = null; renderRun(); return; }
      if (t.id === "edDel") { askDel = "date"; if (view === "plan") { await savePlanFields(); renderPlan(); } else renderPast(); return; }
      if (t.id === "edDelNo") { askDel = null; view === "plan" ? renderPlan() : renderPast(); return; }
      if (t.id === "edDelYes") {
        const d = cur, pics = d.stops.map((s) => s.photo_path).concat(d.memory_photos || []);
        const r = await auth().deleteDate(d.id);
        if (!r.ok) { toast(ERR.error); return; }
        auth().removeDatePhotos(pics);
        askDel = null; cur = null; await load(); renderHome(); toast("Encontro apagado."); return;
      }
      // Parada
      if (t.dataset.kind) { readStop(); stopForm.kind = t.dataset.kind; renderStop(); return; }
      if (t.id === "edPhotoDel") { readStop(); stopForm.photo_path = null; renderStop(); return; }
      if (t.id === "edSCancel") { cancelStop(); return; }
      // Durante
      if (t.id === "edCardNew") { suggest = pickCard(); renderRun(); return; }
      if (t.id === "edCardOff") { cur.suggest_cards = false; auth().saveDate({ suggest_cards: false }, cur.id); renderRun(); return; }
      if (t.id === "edReveal") { const s = cur.stops[runIdx]; const r = await auth().saveStop({ revealed: true }, s.id); if (r.ok) { s.revealed = true; toast("Pronto, o outro já vê esta parada pelo link."); renderRun(); } else toast(ERR.error); return; }
      if (t.id === "edNext") { if (runIdx < cur.stops.length - 1) { runIdx++; suggest = null; renderRun(); } else { fin = { rating: 0, memory: "", photos: [] }; renderFinish(); } return; }
      if (t.id === "edPrev") { runIdx = Math.max(0, runIdx - 1); suggest = null; renderRun(); return; }
      if (t.id === "edRunExit") { renderPlan(true); return; }
      // Fim
      if (t.dataset.star) { fin.memory = $("#edMem").value; fin.rating = +t.dataset.star; renderFinish(); return; }
      if (t.dataset.albDel != null) { fin.memory = $("#edMem").value; const p = fin.photos.splice(+t.dataset.albDel, 1); auth().removeDatePhotos(p); renderFinish(); return; }
      if (t.id === "edAlbLock") { toast(ERR.premium_album); app().goTo("plano"); return; }
      if (t.id === "edFinish") { finish(); return; }
      if (t.id === "edFinBack") { auth().removeDatePhotos(fin.photos); fin = { rating: 0, memory: "", photos: [] }; renderRun(); return; }
    });
    root.addEventListener("keydown", (e) => { const t = e.target.closest("[data-open]"); if (t && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); t.click(); } });
    root.addEventListener("change", async (e) => {
      const t = e.target;
      if (t.id === "edDay") { savePlanFields(); return; }
      if (t.id === "edSuggest") { await savePlanFields(); setOpt({ suggest_cards: t.checked }); return; }
      if (t.id === "edSurprise") {
        if (!prem()) { t.checked = false; toast(ERR.premium_surpresa); app().goTo("plano"); return; }
        await savePlanFields(); setOpt({ surprise: t.checked }); return;
      }
      if (t.id === "edSPhoto" && t.files && t.files[0]) {
        readStop();
        const lbl = t.closest("label"); if (lbl) lbl.classList.add("is-busy");
        const p = await auth().uploadDatePhoto(t.files[0]);
        if (!p) { toast("Não foi possível enviar a foto. Tente outra imagem."); renderStop(); return; }
        stopForm.added.push(p); stopForm.photo_path = p; renderStop(); return;
      }
      if (t.id === "edAlbIn" && t.files && t.files[0]) {
        fin.memory = $("#edMem").value;
        const p = await auth().uploadDatePhoto(t.files[0]);
        if (!p) { toast("Não foi possível enviar a foto. Tente outra imagem."); return; }
        fin.photos.push(p); renderFinish(); return;
      }
    });
    root.addEventListener("submit", (e) => { if (e.target.id === "edStopForm") { e.preventDefault(); saveStopForm(); } });
    root.addEventListener("focusout", (e) => { if (view === "plan" && e.target.id === "edTitle") savePlanFields(); });
  }

  /* ---------- Pelo link (o outro, com ou sem conta) ---------- */
  const token = (() => { try { const t = new URLSearchParams(location.search).get("encontro"); return t && /^[a-f0-9]{20,64}$/i.test(t) ? t : null; } catch { return null; } })();
  let shared = null, sEdit = null, sAskDel = null, timer = null;

  function paintL(html) { $("#elView").innerHTML = html; }
  async function loadShared() {
    const r = await auth().getSharedDate(token);
    if (!r.ok) {
      paintL(`<div class="nc-empty"><b>${r.reason === "not_found" ? "Este encontro não existe mais" : "Não foi possível abrir o encontro"}</b><p>${r.reason === "not_found" ? "Talvez quem criou tenha apagado o roteiro. Peça um link novo." : "Verifique a conexão e tente de novo."}</p></div><button type="button" class="btn btn--primary btn--lg btn--block" id="elHome">Conhecer o Ponto a Dois</button>`);
      return;
    }
    shared = r.date; renderShared();
  }
  function renderShared() {
    const d = shared, canEdit = d.share_mode === "editar" && !d.surprise && d.status === "planejado";
    const n = d.stops.length;
    const stops = d.stops.map((s, i) => {
      let html = stopHtml(s, i, n, {});
      if (canEdit) {
        const acts = sAskDel === s.id
          ? `<div class="nc-ask"><span>Tirar esta parada?</span><button type="button" class="nc-mini nc-mini--danger" data-lsdel-yes="${esc(s.id)}">Tirar</button><button type="button" class="nc-mini" data-lsdel-no>Cancelar</button></div>`
          : `<div class="nc-acts"><button type="button" class="nc-mini" data-lsedit="${esc(s.id)}">Editar</button><button type="button" class="nc-mini" data-lsdel="${esc(s.id)}">Tirar</button></div>`;
        html = html.replace(/<\/div><\/article>$/, acts + "</div></article>");
      }
      return html;
    }).join("");
    const hidden = d.hidden ? `<div class="ed-surprise">${IC.gift}<div><b>${d.hidden === 1 ? "Ainda tem 1 parada surpresa" : `Ainda tem ${d.hidden} paradas surpresa`}</b><small>${d.next_time ? `A próxima aparece aqui às ${esc(d.next_time)}${d.day ? ", no dia do encontro" : ""}.` : "Ela aparece aqui na hora certa."}</small></div></div>` : "";
    const sub = d.status === "concluido" ? "Encontro vivido" : (fmtDay(d.day) || (d.surprise ? "Encontro surpresa" : "Roteiro do encontro"));
    paintL(`<div class="nc-head"><h2 class="rt-title">${esc(d.title)}</h2><p class="rt-sub">${esc(sub)}</p></div>
      ${n ? `<div class="ed-stops">${stops}</div>` : (d.hidden ? "" : `<div class="nc-empty"><b>O roteiro ainda está sendo montado</b><p>Volte mais tarde para ver as paradas.</p></div>`)}
      ${hidden}
      ${canEdit ? `<button type="button" class="btn btn--ghost btn--lg btn--block" id="elAdd" ${n >= 12 ? "disabled" : ""}>+ Adicionar parada</button>` : ""}
      <div class="ed-cta"><p>Jogos e cartas para casais, para fazer depois do encontro.</p><button type="button" class="btn btn--primary btn--lg btn--block" id="elHome">Conhecer o Ponto a Dois</button></div>`);
    clearTimeout(timer);
    if (d.hidden) timer = setTimeout(() => { if (document.body.dataset.screen === "encontro-link") loadShared(); }, 60000);
  }
  function renderSharedStop() {
    const f = sEdit;
    paintL(`<form id="elForm" novalidate><div class="nc-head"><h2 class="rt-title">${f.id ? "Editar parada" : "Nova parada"}</h2></div>
      <span class="st-label">Tipo de lugar</span>
      <div class="nc-fmts ed-kinds" role="radiogroup" aria-label="Tipo de lugar">${KINDS.map(([k, t]) => `<button type="button" class="nc-fmt ed-kind${k === f.kind ? " is-on" : ""}" role="radio" aria-checked="${k === f.kind}" data-lkind="${k}">${ICO[k].replace(/width="20" height="20"/, 'width="16" height="16"')}${t}</button>`).join("")}</div>
      <div class="nc-field"><label class="st-label" for="elName">Nome do lugar</label><input class="input" id="elName" maxlength="80" value="${esc(f.name)}"></div>
      <div class="nc-field" ${f.kind === "casa" ? "hidden" : ""}><label class="st-label" for="elAddr">Endereço do lugar (opcional)</label><input class="input" id="elAddr" maxlength="160" value="${esc(f.address)}" autocomplete="off"></div>
      <div class="nc-field"><span class="st-label" id="elTimeLbl">Horário (opcional)</span>${pickHtml("time", "elTime", hhmm(f.at_time), "elTimeLbl")}</div>
      <div class="nc-field"><label class="st-label" for="elNote">Observação (opcional)</label><textarea class="input nc-ta" id="elNote" maxlength="200" rows="2">${esc(f.note)}</textarea></div>
      <p class="nc-err" id="elErr" role="alert" hidden></p>
      <button type="submit" class="btn btn--primary btn--lg btn--block" id="elSave">Salvar parada</button>
      <button type="button" class="btn btn--ghost btn--lg btn--block" id="elCancel">Cancelar</button></form>`);
  }
  function readL() { const f = sEdit; f.name = $("#elName").value; f.address = $("#elAddr").value; f.at_time = $("#elTime").value; f.note = $("#elNote").value; }
  function bindShared() {
    const root = $("#elView");
    root.addEventListener("click", async (e) => {
      const t = e.target.closest("button"); if (!t) return;
      if (t.id === "elHome") { try { history.replaceState(null, "", location.pathname); } catch { /* ignore */ } app().navigate ? app().navigate("home") : app().goTo("home"); return; }
      if (t.id === "elAdd") { sEdit = { kind: "restaurante", name: "", address: "", at_time: "", note: "" }; renderSharedStop(); return; }
      if (t.dataset.lsedit) { const s = shared.stops.find((x) => x.id === t.dataset.lsedit); sEdit = Object.assign({}, s, { address: s.address || "", note: s.note || "", at_time: s.at_time || "" }); renderSharedStop(); return; }
      if (t.dataset.lsdel) { sAskDel = t.dataset.lsdel; renderShared(); return; }
      if (t.hasAttribute("data-lsdel-no")) { sAskDel = null; renderShared(); return; }
      if (t.dataset.lsdelYes) { const r = await auth().sharedDeleteStop(token, t.dataset.lsdelYes); sAskDel = null; if (!r.ok) toast("Não foi possível tirar a parada."); loadShared(); return; }
      if (t.dataset.lkind) { readL(); sEdit.kind = t.dataset.lkind; renderSharedStop(); return; }
      if (t.id === "elCancel") { renderShared(); return; }
    });
    root.addEventListener("submit", async (e) => {
      if (e.target.id !== "elForm") return;
      e.preventDefault(); readL();
      const f = sEdit, err = $("#elErr");
      if (!f.name.trim()) { err.textContent = "Escreva o nome do lugar."; err.hidden = false; return; }
      $("#elSave").disabled = true;
      const r = await auth().sharedSaveStop(token, { id: f.id || "", kind: f.kind, name: f.name.trim(), address: f.kind === "casa" ? "" : f.address.trim(), at_time: f.at_time || "", note: f.note.trim() });
      if (!r.ok) { $("#elSave").disabled = false; err.textContent = r.reason === "sem_permissao" ? "Este link não permite mais editar." : "Não foi possível salvar. Confira os campos e tente de novo."; err.hidden = false; return; }
      loadShared();
    });
  }
  function openShared() {
    if (!token) { app().goTo("home"); return; }
    paintL('<p class="nc-loading">Abrindo o encontro…</p>');
    loadShared();
  }

  document.addEventListener("DOMContentLoaded", () => {
    bindPickers($("#edView")); bindPickers($("#elView"));
    bindMain(); bindShared();
    const ob = $("#edOpen"); if (ob) ob.addEventListener("click", () => app().navigate ? app().navigate("encontro") : app().goTo("encontro"));
    $("#edBack").addEventListener("click", back);
    $("#elBack").addEventListener("click", () => { try { history.replaceState(null, "", location.pathname); } catch { /* ignore */ } app().goTo("home"); });
    window.EntreNosHooks = window.EntreNosHooks || {};
    window.EntreNosHooks.encontro = open;
    window.EntreNosHooks["encontro-link"] = openShared;
    if (token) setTimeout(() => app().goTo("encontro-link"), 0);
  });
})();
