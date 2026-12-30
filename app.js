/* ============================================================
   PONTO A DOIS — TELAS DO APLICATIVO
   Início, Sequência, Perfil, Gerenciar perfil e Seja Premium.
   ============================================================ */
(function () {
  "use strict";

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const D = window.EntreNosData;
  const auth = () => window.EntreNosAuth;
  const app = () => window.EntreNosApp;

  const PATHS = {
    flame: "M12 3q1 4 4 6.5t3 5.5a1 1 0 0 1-14 0 5 5 0 0 1 1-3 1 1 0 0 0 5 0c0-2-1.5-3-1.5-5q0-2 2.5-4",
    flameOff: "M12 3q1 4 4 6.5t3 5.5a1 1 0 0 1-14 0 5 5 0 0 1 1-3 1 1 0 0 0 5 0c0-2-1.5-3-1.5-5q0-2 2.5-4 M4 4l16 16",
    crown: "M11.562 3.266a.5.5 0 0 1 .876 0L15.39 8.87a1 1 0 0 0 1.516.294L21.183 5.5a.5.5 0 0 1 .798.519l-2.834 10.246a1 1 0 0 1-.956.734H5.81a1 1 0 0 1-.957-.734L2.02 6.02a.5.5 0 0 1 .798-.519l4.276 3.664a1 1 0 0 0 1.516-.294z M5 21h14",
    shield: "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z",
    heart: "M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78L12 21.23l8.84-8.84a5.5 5.5 0 0 0 0-7.78z",
    calendar: "M8 2v4 M16 2v4 M3 10h18 M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z",
    heartFill: "M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78L12 21.23l8.84-8.84a5.5 5.5 0 0 0 0-7.78z",
    card: "M2 7a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2z M2 10h20",
    check: "M20 6 9 17l-5-5",
    pin: "M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z M12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z",
    x: "M18 6 6 18 M6 6l12 12",
    info: "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z M12 16v-4 M12 8h.01",
    lock: "M7 11V7a5 5 0 0 1 10 0v4 M5 11h14a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-8a1 1 0 0 1 1-1z",
  };
  const COIN = (s = 16) => `<svg class="coin-ico" width="${s}" height="${s}" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="#coinIco"/></svg>`;
  const AXI = (id, s = 30) => `<svg class="ax" width="${s}" height="${s}" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="#${id}"/></svg>`;
  const AXLOCK = (s = 24) => `<svg class="ax" width="${s}" height="${s}" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="#axLock"/></svg>`;
  const ICO = (n, s = 20) => `<svg class="ico" width="${s}" height="${s}" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="#ic${n}"/></svg>`;
  const svg = (k, s = 22, sw = 1.9, fill = "none") =>
    `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="${fill}" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${PATHS[k]}"/></svg>`;

  let streak = null;
  let game = null; // pontos, moedas, termômetro e bloqueios (vêm do servidor)
  let plan = { premium: false };

  const nameOf = () => {
    const p = auth().getProfile && auth().getProfile();
    const s = auth().getSession && auth().getSession();
    return (p && p.display_name) || (s && s.user.email.split("@")[0]) || "você";
  };
  const initialOf = () => nameOf().trim().charAt(0).toUpperCase() || "P";

  // Mostra a foto de perfil (ou a inicial do nome) em todos os avatares
  function paintAvatars() {
    const a = auth();
    const url = (a.getAvatarUrl && a.getAvatarUrl()) || "";
    const letter = initialOf();
    [["#avatarInitial", true], ["#navAvatar", false], ["#profAvatar", false], ["#pfAvatarText", true]].forEach(([sel, inner]) => {
      const el = $(sel);
      if (!el) return;
      const box = inner ? el.parentElement : el;
      box.style.backgroundImage = url ? `url("${url}")` : "";
      el.textContent = url ? "" : letter;
    });
    const nn = $("#navName");
    if (nn) nn.textContent = nameOf();
    const rm = $("#pfPhotoRemove");
    if (rm) rm.hidden = !url;
  }

  async function load() {
    const a = auth();
    if (!a || !a.getSession || !a.getSession()) return;
    try {
      [streak, plan, game] = await Promise.all([a.getStreak(), a.getPlan(), a.getGame ? a.getGame() : null]);
      if (plan && plan.premium && window.PADTrack) window.PADTrack.confirmPurchase();
    } catch { /* sem conexão: mostra o que tiver */ }
  }

  /* ---------- Semana (domingo a sábado) ---------- */
  const DOW = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
  function weekHtml(home) {
    const today = (streak && streak.today) || new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());
    const played = new Set((streak && streak.week) || []);
    const shielded = new Set((streak && streak.shielded_week) || []);
    const base = new Date(today + "T12:00:00");
    const dow = base.getDay();
    // Dias antes de a conta existir não contam como perdidos
    let since = null;
    try {
      const ses = auth() && auth().getSession && auth().getSession();
      const created = ses && ses.user && ses.user.created_at;
      if (created) since = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date(created));
    } catch { /* sem data de criação: todo dia passado conta como perdido */ }
    return DOW.map((name, i) => {
      const d = new Date(base);
      d.setDate(base.getDate() - dow + i);
      const iso = d.toISOString().slice(0, 10);
      let cls = played.has(iso) ? "is-on" : iso === today ? "is-today" : "";
      let icon = played.has(iso) ? ICO("Flame", 26) : iso === today ? ICO("FlameDim", 24) : "";
      // Dias vazios: protegido (escudo), perdido (chama riscada) ou futuro (chama apagada)
      if (!played.has(iso) && iso !== today) {
        if (shielded.has(iso)) { cls = "is-shield"; icon = ICO("Shield", 26); }
        else if (iso > today) { cls = "is-future"; icon = ICO("FlameDim", 22); }
        else if (!since || iso >= since) { cls = "is-missed"; icon = ICO("FlameOff", 22); }
      }
      if (home && played.has(iso) && iso === today) cls = "is-on is-now";
      return `<div class="wk-day ${cls}"><span class="wk-dot">${icon}</span>${name}</div>`;
    }).join("");
  }

  /* ---------- Moedas: saldo na barra de cima e formas de ganhar de graça ---------- */
  const AXMAP = { lock: "axLock", calendar: "axCal", heart: "axHeart", shield: "axShield", flame: "axFlame" };
  function renderCoins() {
    const g = game, c = (g && g.cfg) || {};
    const n = g ? g.coins : 0;
    const now = $("#coinsNow"); if (now) now.textContent = n;
    const bal = $("#coinsBal"); if (bal) bal.textContent = n;
    const earn = $("#coinsEarn"), spend = $("#coinsSpend");
    if (!earn || !spend) return;
    const daily = c.coins_daily != null ? c.coins_daily : 10, quick = c.coins_quick != null ? c.coins_quick : 10;
    const row = (ico, title, sub, tag) => `<li><span class="coins-ico" aria-hidden="true">${AXMAP[ico] ? AXI(AXMAP[ico], 30) : svg(ico, 20, 1.8)}</span><span class="coins-txt"><b>${title}</b><small>${sub}</small></span>${tag}</li>`;
    earn.innerHTML =
      row("calendar", "Entrar no app todo dia", "No primeiro acesso do dia. Se não entrarem, não ganham nada.", `<span class="coins-tag">+${daily}${COIN(14)}</span>`) +
      row("flame", "Conexão Rápida", "Na primeira do dia: três cartas leves, em uns 5 minutos.", g && g.quick_done ? '<span class="coins-tag is-done">Feita hoje</span>' : `<span class="coins-tag">+${quick}${COIN(14)}</span>`) +
      row("pin", "Concluir um encontro", "Uma vez por dia, ao guardar a lembrança de um Nosso encontro.", `<span class="coins-tag">+${c.coins_date != null ? c.coins_date : 20}${COIN(14)}</span>`) +
      row("heart", "Subir de nível", "Um presente a cada novo estágio do casal, quando chegam nos pontos do próximo nível.", `<span class="coins-tag">+${c.levelup_coins_2 != null ? c.levelup_coins_2 : 60} e +${c.levelup_coins_3 != null ? c.levelup_coins_3 : 120}${COIN(14)}</span>`);
    const fc = c.freeze_cost != null ? c.freeze_cost : 50, pc = c.peek_cost != null ? c.peek_cost : 30;
    const need = (cost) => (n >= cost ? '<span class="coins-tag is-done">Já dá</span>' : `<span class="coins-tag is-need">faltam ${cost - n}</span>`);
    spend.innerHTML =
      row("lock", "Espiar uma carta premium", `${pc} moedas. Uma prévia do conteúdo Premium.`, need(pc)) +
      row("shield", "Bloqueio de ofensiva", `${fc} moedas. Protege a sequência num dia em que não der para jogar.`, need(fc));
  }

  { const cp = $("#coinPill"); if (cp) cp.addEventListener("click", renderCoins); }

  /* ---------- Início ---------- */
  function renderInicio() {
    $("#helloName").textContent = "Olá, " + nameOf();
    paintAvatars();
    $("#streakNow").textContent = (streak && streak.current) || 0;
    renderCoins();
    $("#weekHome").innerHTML = weekHtml(true);
    const nDays = ((streak && streak.week) || []).length;
    $("#weekLinkSub").textContent = nDays ? `${nDays} ${nDays === 1 ? "dia" : "dias"} de conexão nesta semana` : "Comece a sua sequência";
    $("#premiumHome").hidden = plan.premium;
    renderCantaIdle();

    // Plano e nomes: a seção "Jogo livre" mostra a coroa nas categorias premium e já traz o nome do perfil
    const p = auth().getProfile && auth().getProfile();
    app().setPremium(plan.premium);
    const onbPrefs = auth().getOnboarding && auth().getOnboarding();
    if (onbPrefs) app().applyPersonalization(onbPrefs, false);
    app().prefillPlayers(p && p.display_name ? p.display_name.split(" ")[0] : "", p && p.gender, p && p.spouse_name);
    renderHeat();

  }

  /* ---------- Termômetro, pontos e moedas ---------- */
  const STAGES = ["Casal Próspero", "Companheiros de Aliança", "Intimidade Fortalecida"];

  // Rótulos usados na avaliação inicial (vêm do formulário)
  const AREA_TXT = {
    conexao: "conexão emocional", comunicacao: "comunicação", tempo: "tempo a dois", fe: "vida de fé",
    diversao: "diversão e leveza", carinho: "carinho e romance", intimidade: "intimidade",
    habito: "hábito de tempo a dois", prep: "preparação para um relacionamento", self: "autoconhecimento",
  };

  function heatMessage(g, onb) {
    // Nos primeiros dias, mostra a avaliação inicial feita a partir do formulário
    if (onb && g.points < 30) {
      const parts = [];
      if (onb.strength && AREA_TXT[onb.strength]) parts.push(`Ponto forte: ${AREA_TXT[onb.strength]}.`);
      const f = (onb.focus || []).find((x) => AREA_TXT[x] && x !== onb.strength);
      if (f) parts.push(`Foco inicial: ${AREA_TXT[f]}.`);
      if (parts.length) return "Avaliação inicial. " + parts.join(" ");
    }
    if (!g.points && !g.heat) return "Comecem a jogar para esquentar o termômetro.";
    if (g.heat >= 70) return "Em chamas! Vocês estão em sintonia.";
    if (g.heat >= 40) return "Quentinho: vocês têm jogado juntos.";
    if (g.heat > 10) return "Esfriando um pouco. Que tal reacender hoje?";
    return "Está frio por aqui, mas uma Conexão Rápida reacende em 5 minutos.";
  }

  const STAGE_INFO = [
    ["Casal Próspero", "O começo da jornada: vocês estão construindo o hábito de se encontrar."],
    ["Companheiros de Aliança", "Constância e cumplicidade: o carinho de cada dia fortalece a aliança."],
    ["Intimidade Fortalecida", "Conexão profunda: a confiança e o desejo crescendo juntos."],
  ];

  function renderHeat() {
    const g = game;
    const onb = auth().getOnboarding && auth().getOnboarding();
    // Atividade recomendada, conforme as respostas do formulário (a Noite de Encontro não depende dos pontos)
    $("#recoQuick").hidden = !(onb && onb.recommend === "quick");
    $("#recoNight").hidden = !(onb && onb.recommend === "night");
    $("#heatCard").hidden = !g;
    $(".exp-card--quick").hidden = !g; // a Noite de Encontro não depende do servidor de pontos e fica sempre visível
    $("#secretCard").hidden = !g;
    if (!g) { $("#peekBtn").hidden = true; return; }
    const p = auth().getProfile && auth().getProfile();
    const first = ((p && p.display_name) || "").split(" ")[0];
    const spouse = p && p.spouse_name;
    $("#heatLbl").textContent = spouse && first ? `Termômetro de ${first} e ${spouse}` : "Termômetro do casal";
    $("#heatStage").textContent = STAGES[g.stage - 1];
    $("#heatMsg").textContent = heatMessage(g, onb);
    $("#heatPct").textContent = g.heat + "%";
    // O coração enche até a porcentagem (a subida só anima depois do primeiro desenho)
    const gauge = $("#heatGauge");
    requestAnimationFrame(() => requestAnimationFrame(() => gauge.style.setProperty("--p", g.heat)));
    gauge.setAttribute("aria-label", `Termômetro em ${g.heat}%`);
    // A barra mostra o caminho até o próximo estágio (os pontos nunca diminuem)
    const span = g.next_at ? g.next_at - g.stage_start : 1;
    const pct = g.next_at ? Math.min(100, Math.round(((g.points - g.stage_start) / span) * 100)) : 100;
    const hf = $("#heatFill");
    hf.style.width = pct + "%";
    // O reflexo passa uma única vez, quando a barra carrega (ou muda de valor)
    if (hf.dataset.pct !== String(pct)) { hf.dataset.pct = String(pct); hf.classList.remove("hb-go"); void hf.offsetWidth; hf.classList.add("hb-go"); }
    $("#heatProgTxt").textContent = g.next_at ? `${Math.max(0, g.points - g.stage_start)} de ${span}` : "Nível máximo";
    $("#heatBar").setAttribute("aria-valuenow", pct);
    $("#stPoints").textContent = g.points;
    $("#stNext").textContent = g.next_at ? g.next_at - g.points : "Máximo";
    $("#stNextLbl").textContent = g.next_at ? "para o próximo nível" : "estágio mais alto";
    $("#stFreezes").textContent = g.freezes;
    $("#stFreezesLbl").textContent = g.freezes === 1 ? "bloqueio de ofensiva" : "bloqueios de ofensiva";
    $("#stCoins").textContent = g.coins;
    renderCoins();
    $("#heatProgMsg").textContent = g.next_at ? "Pontos para o próximo nível" : "Vocês estão no nível mais alto";
    const next = g.next_at ? "" : "Vocês chegaram ao estágio mais alto. Que bonito!";
    $("#heatNext").innerHTML = next + (spouse ? "" : (next ? " " : "") + '<button type="button" class="link-btn" id="addSpouse">Adicionar o nome do cônjuge</button>');
    const add = $("#addSpouse");
    if (add) add.addEventListener("click", () => app().goTo("profile"));
    renderSpecialDate(p, g);
    $("#quickLbl").textContent = g.quick_done ? "Jogar de novo" : "Jogar agora";
    const sc = $("#secretCard");
    sc.classList.toggle("is-done", g.secret_done);
    $("#secretTitle").textContent = g.secret_done ? "Carta secreta do dia: feita" : "Carta secreta do dia";
    $("#secretSub").textContent = g.secret_done ? "Voltem amanhã para uma nova" : "Uma prévia do conteúdo Premium";
    const peek = $("#peekBtn");
    peek.hidden = plan.premium || g.peeks_left <= 0;
    peek.classList.toggle("is-low", g.coins < g.cfg.peek_cost);
    $("#peekLbl").innerHTML = `<span class="peek-t">Espiar outra carta<span class="peek-pm"> premium</span></span><span class="peek-cost">${g.cfg.peek_cost}${COIN(16)}</span>`;
  }

  /* ---------- Campo de data (digitar DD/MM/AAAA + calendário do site) ---------- */
  const MESES = ["Janeiro","Fevereiro","Março","Abril","Maio","Junho","Julho","Agosto","Setembro","Outubro","Novembro","Dezembro"];
  const pad2 = (n) => String(n).padStart(2, "0");
  function brToIso(s) {
    const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec((s || "").trim());
    if (!m) return null;
    const d = +m[1], mo = +m[2], y = +m[3];
    const t = new Date(y, mo - 1, d);
    if (t.getFullYear() !== y || t.getMonth() !== mo - 1 || t.getDate() !== d) return null;
    return `${m[3]}-${m[2]}-${m[1]}`;
  }
  function isoToBr(iso) {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || "");
    return m ? `${m[3]}/${m[2]}/${m[1]}` : "";
  }
  function initCalendar() {
    const input = $("#pfSpecialDate"), btn = $("#pfCalBtn"), pop = $("#calPop");
    if (!input || !btn || !pop) return;
    let vy, vm; // ano e mês exibidos
    const sel = () => { const iso = brToIso(input.value); return iso ? iso : null; };
    function render() {
      const first = new Date(vy, vm, 1).getDay();
      const days = new Date(vy, vm + 1, 0).getDate();
      const s = sel(), now = new Date();
      const todayIso = `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
      let cells = "";
      for (let i = 0; i < first; i++) cells += '<span class="cal-empty"></span>';
      for (let d = 1; d <= days; d++) {
        const iso = `${vy}-${pad2(vm + 1)}-${pad2(d)}`;
        cells += `<button type="button" class="cal-day${iso === s ? " is-sel" : ""}${iso === todayIso ? " is-today" : ""}" data-iso="${iso}">${d}</button>`;
      }
      pop.innerHTML =
        `<div class="cal-head">` +
        `<button type="button" class="cal-nav" data-step="-12" aria-label="Ano anterior">«</button>` +
        `<button type="button" class="cal-nav" data-step="-1" aria-label="Mês anterior">‹</button>` +
        `<b class="cal-title">${MESES[vm]} ${vy}</b>` +
        `<button type="button" class="cal-nav" data-step="1" aria-label="Próximo mês">›</button>` +
        `<button type="button" class="cal-nav" data-step="12" aria-label="Próximo ano">»</button></div>` +
        `<div class="cal-week"><span>D</span><span>S</span><span>T</span><span>Q</span><span>Q</span><span>S</span><span>S</span></div>` +
        `<div class="cal-grid">${cells}</div>` +
        `<div class="cal-foot"><button type="button" class="cal-link" data-act="clear">Limpar</button><button type="button" class="cal-link" data-act="today">Hoje</button></div>`;
    }
    function open() {
      const iso = sel();
      const base = iso ? new Date(iso + "T12:00:00") : new Date();
      vy = base.getFullYear(); vm = base.getMonth();
      render(); pop.hidden = false; btn.setAttribute("aria-expanded", "true");
    }
    function close() { pop.hidden = true; btn.setAttribute("aria-expanded", "false"); }
    btn.addEventListener("click", (e) => { e.stopPropagation(); pop.hidden ? open() : close(); });
    pop.addEventListener("click", (e) => {
      e.stopPropagation();
      const t = e.target.closest("button"); if (!t) return;
      if (t.dataset.step) { const n = vm + (+t.dataset.step); vy += Math.floor(n / 12); vm = ((n % 12) + 12) % 12; render(); }
      else if (t.dataset.iso) { input.value = isoToBr(t.dataset.iso); input.dispatchEvent(new Event("input", { bubbles: true })); close(); }
      else if (t.dataset.act === "clear") { input.value = ""; close(); }
      else if (t.dataset.act === "today") { const n = new Date(); input.value = `${pad2(n.getDate())}/${pad2(n.getMonth() + 1)}/${n.getFullYear()}`; close(); }
    });
    document.addEventListener("click", (e) => { if (!pop.hidden && !pop.contains(e.target) && e.target !== btn) close(); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !pop.hidden) { close(); btn.focus(); } });
  }
  initCalendar();

  /* ---------- Data especial do casal ---------- */
  const DATE_PREFIX = { namoro: "Juntos há", noivado: "Noivos há", casamento: "Casados há", outro: "Juntos há" };
  const DATE_NOUN = { namoro: "de namoro", noivado: "de noivado", casamento: "de casados", outro: "juntos" };
  const DATE_FUTURE = { namoro: "o início do namoro", noivado: "o noivado", casamento: "o casamento", outro: "a data especial de vocês" };
  const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
  const ymd = (iso) => { const [y, m, d] = iso.split("-").map(Number); return { y, m, d }; };
  const utc = (o) => Date.UTC(o.y, o.m - 1, o.d);
  const dayDiff = (from, to) => Math.round((utc(to) - utc(from)) / 86400000);

  // Texto sobre a data especial (puro, para poder ser testado): { text } ou null
  const hl = (s) => `<b class="hl">${s}</b>`;
  function specialDateText(iso, label, todayIso) {
    if (!iso) return null;
    const from = ymd(iso), to = ymd(todayIso), lb = label || "outro";
    const total = dayDiff(from, to);
    if (total < 0) return { text: `Faltam ${plural(-total, "dia", "dias")} para ${DATE_FUTURE[lb]}.`, html: `Faltam ${hl(plural(-total, "dia", "dias"))} para ${DATE_FUTURE[lb]}.` };
    // Meses completos entre as duas datas; o dia do mês é ajustado ao tamanho do mês (31 de jan + 1 mês = 28 de fev)
    let total_m = (to.y - from.y) * 12 + (to.m - from.m);
    if (to.d < from.d) total_m -= 1;
    const am = from.m - 1 + total_m;
    const ay = from.y + Math.floor(am / 12), amo = ((am % 12) + 12) % 12;
    const dim = new Date(Date.UTC(ay, amo + 1, 0)).getUTCDate();
    const days = dayDiff({ y: ay, m: amo + 1, d: Math.min(from.d, dim) }, to);
    const years = Math.floor(total_m / 12), months = total_m % 12;
    const parts = [];
    if (years) parts.push(plural(years, "ano", "anos"));
    if (months) parts.push(plural(months, "mês", "meses"));
    if (days || !parts.length) parts.push(plural(days, "dia", "dias"));
    const span = parts.length > 1 ? parts.slice(0, -1).join(", ") + " e " + parts[parts.length - 1] : parts[0];
    // próximo aniversário
    let ny = to.y;
    if (utc({ y: ny, m: from.m, d: from.d }) < utc(to)) ny += 1;
    const toNext = dayDiff(to, { y: ny, m: from.m, d: from.d });
    const nth = ny - from.y;
    if (toNext === 0 && nth > 0) return { text: `Hoje vocês completam ${plural(nth, "ano", "anos")} ${DATE_NOUN[lb]}!`, html: `Hoje vocês completam ${hl(plural(nth, "ano", "anos"))} ${DATE_NOUN[lb]}!`, today: true };
    return {
      text: `${DATE_PREFIX[lb]} ${span} (${total.toLocaleString("pt-BR")} dias). Faltam ${plural(toNext, "dia", "dias")} para completarem ${plural(nth, "ano", "anos")}.`,
      html: `${DATE_PREFIX[lb]} ${hl(span)} (${total.toLocaleString("pt-BR")} dias). Faltam ${hl(plural(toNext, "dia", "dias"))} para completarem ${plural(nth, "ano", "anos")}.`,
    };
  }

  function renderSpecialDate(p, g) {
    const row = $("#heatDateRow");
    const info = p && p.special_date ? specialDateText(p.special_date, p.special_label, g.today) : null;
    row.hidden = !info;
    if (info) $("#heatDate").innerHTML = info.html || info.text;
    // Convite discreto para cadastrar a data (depois do nome do cônjuge)
    if (!info && p && p.spouse_name) {
      const hn = $("#heatNext");
      hn.innerHTML = hn.innerHTML + (hn.innerHTML ? ' ' : '') + '<button type="button" class="link-btn" id="addDate">Adicionar a data especial do casal</button>';
      $("#addDate").addEventListener("click", () => app().goTo("profile"));
    }
    const hnp = $("#heatNext").parentElement;
    hnp.hidden = !$("#heatNext").textContent.trim();
  }

  function openLevels() {
    if (!game) return;
    const at = [0, game.cfg.stage2_at, game.cfg.stage3_at];
    $("#levelsList").innerHTML = STAGE_INFO.map(([name, desc], i) => {
      const cur = game.stage === i + 1, done = game.stage > i + 1;
      const icon = done ? svg("check", 20, 2.4) : cur ? svg("heartFill", 18, 1.9, "currentColor") : AXLOCK(30);
      return `<div class="lv-row ${cur ? "is-current" : ""} ${done ? "is-done" : ""}"><span class="lv-ico">${icon}</span><span class="lv-txt"><span class="lv-name">${name}</span><span class="lv-sub">${i ? "A partir de " + at[i] + " pontos. " : ""}${desc}</span></span>${cur ? '<span class="lv-tag">Atual</span>' : ""}</div>`;
    }).join("");
    app().openModal("levels");
  }

  const shuffle = (arr) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  async function playQuick() {
    const a = auth();
    try { await a.loadContent(); } catch { app().showToast("Não foi possível carregar as cartas. Verifique a conexão."); return; }
    const pool = shuffle(D.cards.filter((c) => c.int === "leve" && !c.forGender && c.cat !== "desafio" && c.cat !== "cantada" && !(c.tags || []).includes("fim") && c.fmt !== "missao"));
    const onb = a.getOnboarding && a.getOnboarding();
    const picked = [], seen = new Set();
    // Primeiro, uma carta de cada categoria que a pessoa quer trabalhar; depois, as outras categorias
    ((onb && onb.cats) || []).forEach((cat) => {
      const c = pool.find((x) => x.cat === cat && !picked.includes(x));
      if (c && picked.length < 3) { picked.push(c); seen.add(c.cat); }
    });
    pool.forEach((c) => { if (picked.length < 3 && !seen.has(c.cat)) { seen.add(c.cat); picked.push(c); } });
    pool.forEach((c) => { if (picked.length < 3 && !picked.includes(c)) picked.push(c); });
    if (picked.length < 3) { app().showToast("Não há cartas suficientes agora."); return; }
    app().playPreset({
      mode: "rapida", cards: picked, reserve: pool.filter((c) => !picked.includes(c)).slice(0, 12),
      onEnd: () => a.completeQuick(),
      afterEnd: (r) => showDone("quick", r),
    });
  }

  /* ---------- Desafio do casal do dia e Cantada do dia ----------
     1 por dia no plano gratuito (nível Leve). Premium: quantas quiser e todos os níveis.
     As cartas vêm do banco; as de nível Picante e Intenso só chegam a quem assina. */
  const dayKey = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
  const dayCount = (kind) => { try { const v = JSON.parse(localStorage.getItem("pad-day-" + kind) || "null"); return v && v.d === dayKey() ? v.n : 0; } catch { return 0; } };
  const dayBump = (kind) => { try { localStorage.setItem("pad-day-" + kind, JSON.stringify({ d: dayKey(), n: dayCount(kind) + 1 })); } catch { /* ignore */ } };
  const hash = (str) => { let h = 7; for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0; return h; };

  /* Cantada do dia: usa o gênero e a situação do relacionamento do perfil; só pergunta o que faltar */
  const PARTNER = { h: { namoro: "namorada", noivado: "noiva", casamento: "esposa" }, m: { namoro: "namorado", noivado: "noivo", casamento: "marido" } };
  const cant = { gender: "", rel: "", card: null, shown: false };

  function cantKnown() {
    const p = auth().getProfile && auth().getProfile();
    cant.gender = (p && (p.gender === "h" || p.gender === "m") && p.gender) || cant.gender || "";
    const r = (p && p.relationship) || relFromOnboarding();
    cant.rel = (r && r !== "nao" && r) || cant.rel || "";
  }
  const cantEl = (html) => { $("#cantBody").innerHTML = html; };
  const chips = (list, attr) => `<div class="cant-btns">${list.map(([v, t]) => `<button type="button" class="cant-btn" ${attr}="${v}">${t}</button>`).join("")}</div>`;

  const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);

  /* Nível da cantada: quem joga escolhe. Leve é grátis; Picante e Intenso são do Premium. Fica salvo no aparelho. */
  const CANT_LV = [["leve", "Leve"], ["picante", "Picante"], ["intenso", "Intenso"]];
  const CANT_CROWN = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11.562 3.266a.5.5 0 0 1 .876 0L15.39 8.87a1 1 0 0 0 1.516.294L21.183 5.5a.5.5 0 0 1 .798.519l-2.834 10.246a1 1 0 0 1-.956.734H5.81a1 1 0 0 1-.957-.734L2.02 6.02a.5.5 0 0 1 .798-.519l4.276 3.664a1 1 0 0 0 1.516-.294z M5 21h14"/></svg>';
  const cantLevel = () => {
    let v = "leve";
    try { v = localStorage.getItem("pad-cant-level") || "leve"; } catch { /* ignore */ }
    if (!CANT_LV.some(([k]) => k === v)) v = "leve";
    return app().isPremium() ? v : "leve";
  };
  const cantLvHtml = (cur, prem) => `<div class="cant-lv" role="group" aria-label="Nível da cantada">${CANT_LV.map(([k, t]) => {
    const locked = !prem && k !== "leve";
    const n = CANT_LV.findIndex(([x]) => x === k) + 1;
    return `<button type="button" class="cant-lv-btn${k === cur ? " is-on" : ""}${locked ? " is-locked" : ""}" data-lv="${k}" aria-pressed="${k === cur}">${locked ? `<span class="cant-fl">${CANT_CROWN}</span>` : ""}${t}</button>`;
  }).join("")}<i class="cant-lv-ind" style="--i:${Math.max(0, CANT_LV.findIndex(([x]) => x === cur))}" aria-hidden="true"></i></div>`;

  async function cantadaShow(skip) {
    const prem = app().isPremium();
    const a = auth();
    try { await a.loadContent(); } catch { app().showToast("Não foi possível carregar as cartas. Verifique a conexão."); return; }
    const lv = cantLevel();
    const pool = D.cards.filter((c) => c.cat === "cantada" && c.forGender === cant.gender && c.int === lv).sort((x, y) => (x.id < y.id ? -1 : 1));
    if (!pool.length) { app().showToast("Não há cantadas disponíveis agora."); return; }
    const n = dayCount("cantada") + (skip || 0);
    const start = hash(dayKey() + "cantada" + cant.gender + lv) % pool.length;
    cant.card = pool[(start + n * 7) % pool.length];
    const f = PARTNER[cant.gender][cant.rel];
    const art = cant.gender === "h" ? "a sua" : "o seu";
    $("#cantaCard").classList.add("is-open");
    $("#cantTitle").textContent = `Cantada do dia · ${cant.gender === "h" ? "Ele" : "Ela"} fala`;
    $("#cantSub").textContent = `Para dizer ${cant.gender === "h" ? "à sua" : "ao seu"} ${f}`;
    const ICP = (p) => `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
    cantEl(`${cantLvHtml(lv, prem)}<div class="cant-chat"><div class="cant-bub" data-k="${cant.card.id}"><i class="cant-typing" aria-hidden="true"><b></b><b></b><b></b></i><span class="cant-msg">${cant.card.text}</span></div></div><div class="cant-btns cant-btns--3"><button type="button" class="cant-btn cant-btn--ghost cant-btn--ico" id="cantCopy">${ICP('<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/>')}<span>Copiar</span></button><button type="button" class="cant-btn cant-btn--ghost cant-btn--ico" id="cantOther">${ICP('<path d="M21 12a9 9 0 1 1-3-6.7M21 4v5h-5"/>')}<span>Outra</span></button><button type="button" class="cant-btn cant-btn--ico cant-btn--done" id="cantDone">${ICP('<path d="M20 6 9 17l-5-5"/>')}<span>Já disse!</span></button></div>`);
    document.querySelectorAll("#cantBody .cant-lv-btn").forEach((b) => b.addEventListener("click", () => {
      const k = b.dataset.lv;
      if (k === lv) return;
      if (!app().isPremium() && k !== "leve") { app().showToast("As cantadas Picante e Intenso são do Premium."); setTimeout(() => app().goTo("plano"), 900); return; }
      try { localStorage.setItem("pad-cant-level", k); } catch { /* ignore */ }
      cantadaShow(cantExtra);
    }));
    $("#cantCopy").addEventListener("click", async () => {
      try { await navigator.clipboard.writeText(cant.card.text); app().showToast("Cantada copiada."); } catch { app().showToast("Não foi possível copiar. Selecione o texto."); }
    });
    $("#cantOther").addEventListener("click", () => {
      if (!app().isPremium()) { app().showToast("Mais cantadas no mesmo dia são do Premium."); setTimeout(() => app().goTo("plano"), 900); return; }
      cantExtra++; cantadaShow(cantExtra);
    });
    $("#cantDone").addEventListener("click", () => { dayBump("cantada"); cantExtra = 0; app().showToast("Cantada dita! Volte amanhã para outra."); cantaReset(); });
  }
  let cantExtra = 0;

  // A cantada aparece direto no Início. Sem gênero ou sem situação do relacionamento no perfil, fica indisponível.
  function cantaReset() { cantExtra = 0; renderCantaIdle(); }
  function renderCantaIdle() {
    cantKnown();
    const prem = app().isPremium();
    const card = $("#cantaCard");
    if (!cant.gender || !cant.rel) {
      card.classList.remove("is-open");
      $("#cantTitle").textContent = "Cantada do dia";
      $("#cantSub").textContent = "Indisponível por enquanto. Preencha o seu gênero e a situação do relacionamento no perfil.";
      cantEl(`<div class="cant-btns cant-btns--1"><button type="button" class="cant-btn cant-btn--ghost" id="cantProf">Ir para o perfil</button></div>`);
      $("#cantProf").addEventListener("click", () => app().goTo("profile"));
      return;
    }
    if (!prem && dayCount("cantada") >= 1) {
      card.classList.remove("is-open");
      $("#cantTitle").textContent = "Cantada do dia: dita";
      $("#cantSub").textContent = "Volte amanhã para outra. Mais cantadas no mesmo dia são do Premium.";
      cantEl("");
      return;
    }
    cantadaShow(cantExtra);
  }

  async function openSecret() {
    if (game && game.secret_done) { app().showToast("Vocês já fizeram a carta secreta de hoje. Voltem amanhã!"); return; }
    if (!app().namesOk()) return;
    const r = await auth().getSecret();
    if (!r || !r.card) { app().showToast("Não foi possível abrir a carta secreta agora."); return; }
    if (r.done) { app().showToast("Vocês já fizeram a carta secreta de hoje. Voltem amanhã!"); return; }
    app().playPreset({
      mode: "secreta", cards: [r.card], reserve: [], noOther: "A carta secreta é uma só por dia.",
      onEnd: () => auth().completeSecret(),
      afterEnd: (res) => showDone("secret", res),
    });
  }

  // Janela única para "espiar" e para "comprar bloqueio": confirma o gasto ou avisa que faltam moedas
  let peekMode = "confirm";
  function setPeekDialog(mode, title, text, primary, cancel) {
    peekMode = mode;
    $("#pkTitle").textContent = title;
    $("#pkText").textContent = text;
    const go = $("#pkGo");
    go.hidden = !primary;
    if (primary) go.textContent = primary;
    $("#pkCancel").textContent = cancel;
    app().openModal("peek");
  }

  // Avisa que as moedas não bastam e diz quanto falta e como ganhar mais
  function showNeedCoins(cost, what) {
    const falta = Math.max(0, cost - game.coins);
    let text = `Para ${what} você precisa de ${cost} moedas e tem ${game.coins}. Faltam ${falta}.`;
    if (game.quick_done) text += " Hoje vocês já ganharam as moedas da Conexão Rápida. Voltem amanhã: entrar no app todos os dias também rende moedas.";
    else text += ` Ganhem moedas fazendo a Conexão Rápida (+${game.cfg.coins_quick}) e entrando no app todos os dias.`;
    setPeekDialog("coins", "Moedas insuficientes", text, game.quick_done ? "" : "Fazer Conexão Rápida", game.quick_done ? "Entendi" : "Agora não");
  }

  function askPeek() {
    if (!game) return;
    const c = game.cfg;
    if (game.coins < c.peek_cost) { showNeedCoins(c.peek_cost, "espiar uma carta premium"); return; }
    if (!app().namesOk()) return;
    const left = game.coins - c.peek_cost;
    setPeekDialog("confirm", "Espiar uma carta premium?",
      `Você vai gastar ${c.peek_cost} moedas para ver uma carta do conteúdo Premium. Hoje ainda dá para espiar ${game.peeks_left} ${game.peeks_left === 1 ? "carta" : "cartas"}. Você tem ${game.coins} moedas e fica com ${left} depois.`,
      "Espiar", "Agora não");
  }

  async function doPeek() {
    if (peekMode === "coins") { app().closeModal(); playQuick(); return; } // o aviso de moedas leva à Conexão Rápida
    const btn = $("#pkGo");
    btn.disabled = true;
    const r = await auth().peekCard();
    btn.disabled = false;
    app().closeModal();
    if (!r || !r.card) {
      const why = { coins: "Você não tem moedas suficientes.", limit: "Você já espiou as cartas de hoje. Volte amanhã!", premium: "Com o Premium todas as cartas já estão liberadas.", empty: "Não há cartas para espiar agora." };
      app().showToast((r && why[r.reason]) || "Não foi possível espiar agora.");
      return;
    }
    app().playPreset({
      mode: "espiar", cards: [r.card], reserve: [], noOther: "Esta prévia é de uma carta só.",
      onEnd: null,
      afterEnd: async () => { await load(); renderInicio(); app().showToast("Gostaram? Com o Premium todas ficam liberadas."); },
    });
  }

  // Recompensa depois de uma atividade (os números vêm do servidor)
  async function showDone(kind, res) {
    const before = game;
    await load();
    renderInicio();
    const granted = res && res.granted;
    const rows = [];
    let title = kind === "quick" ? "Conexão feita!" : "Carta secreta feita!";
    let sub = "Vocês dedicaram um tempo um ao outro hoje.";
    if (granted) {
      rows.push(["Pontos de conexão", "+" + res.points]);
      if (res.coins) rows.push(["Moedas", "+" + res.coins]);
      if (res.level_coins) rows.push(["Moedas por subir de nível", "+" + res.level_coins]);
      if (res.freezes_used) rows.push(["Bloqueio de ofensiva usado", String(res.freezes_used)]);
    } else {
      title = "Que bom jogar de novo!";
      sub = "Os pontos desta atividade de hoje já foram contados.";
    }
    if (streak) rows.push(["Ofensiva", `${streak.current} ${streak.current === 1 ? "dia seguido" : "dias seguidos"}`]);
    if (granted && before && game && game.stage > before.stage) sub = `Vocês chegaram a um novo estágio: ${STAGES[game.stage - 1]}!` + (res.level_coins ? ` E ganharam ${res.level_coins} moedas de presente.` : "");
    $("#doneTitle").textContent = title;
    $("#doneSub").textContent = sub;
    $("#doneList").innerHTML = rows.map(([k, v]) => `<div class="plan-kv"><span>${k}</span><b>${v}</b></div>`).join("");
    const to = game ? game.heat : 0;
    const from = granted ? res.heat_before : to;
    $("#doneHeatTxt").textContent = granted && from !== to ? `${from}% → ${to}%` : `${to}%`;
    $("#doneHeatFill").style.width = from + "%";
    app().openModal("done");
    if (granted && window.EntreNosFx) window.EntreNosFx.celebrate();
    requestAnimationFrame(() => requestAnimationFrame(() => { $("#doneHeatFill").style.width = to + "%"; }));
  }

  async function buyFreeze() {
    if (!game) return;
    if (game.freezes < game.cfg.freeze_max && game.coins < game.cfg.freeze_cost) { showNeedCoins(game.cfg.freeze_cost, "comprar um bloqueio de ofensiva"); return; }
    const btn = $("#buyFreeze");
    btn.disabled = true;
    const r = await auth().buyFreeze();
    if (r && r.ok) { app().showToast("Bloqueio de ofensiva comprado."); if (window.EntreNosSfx) window.EntreNosSfx.play("bloqueio"); }
    else app().showToast({ coins: `Você precisa de ${game.cfg.freeze_cost} moedas.`, max: "Você já tem o máximo de bloqueios." }[r && r.reason] || "Não foi possível comprar agora.");
    await load();
    renderStreak();
  }

  /* ---------- Calendário de ofensivas ---------- */
  const MONTHS = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
  let calMonth = null; // "AAAA-MM"
  let calToken = 0;
  const calCache = new Map();
  const spDay = () => (streak && streak.today) || new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());
  function calSince() {
    try {
      const ses = auth() && auth().getSession && auth().getSession();
      const created = ses && ses.user && ses.user.created_at;
      if (created) return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date(created));
    } catch { /* sem data de criação */ }
    return null;
  }
  function calReset() {
    calCache.clear();
    calMonth = spDay().slice(0, 7);
    calRender();
  }
  async function calRender() {
    const box = $("#calCard");
    if (!box || !calMonth) return;
    const token = ++calToken;
    const today = spDay();
    const [y, m] = calMonth.split("-").map(Number);
    let data = calCache.get(calMonth);
    if (!data) {
      try { data = await auth().getMonth(`${calMonth}-01`); } catch { data = null; }
      if (token !== calToken) return;
      if (data) calCache.set(calMonth, data);
    }
    const played = new Set((data && data.played) || []);
    const shielded = new Set((data && data.shielded) || []);
    // o dia de hoje já jogado pode ainda não estar no cache do mês atual: usa a semana carregada
    ((streak && streak.week) || []).forEach((d) => { if (d.startsWith(calMonth)) played.add(d); });
    ((streak && streak.shielded_week) || []).forEach((d) => { if (d.startsWith(calMonth)) shielded.add(d); });
    const since = calSince();
    const first = new Date(Date.UTC(y, m - 1, 1));
    const lead = first.getUTCDay();
    const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
    const cur = today.slice(0, 7);
    const minMonth = since ? since.slice(0, 7) : null;
    let cells = "";
    for (let i = 0; i < lead; i++) cells += "<span></span>";
    for (let d = 1; d <= days; d++) {
      const iso = `${calMonth}-${String(d).padStart(2, "0")}`;
      let cls = "", icon = "";
      // Mesmos ícones da semana na tela inicial
      if (played.has(iso)) { cls = "is-on"; icon = ICO("Flame", 22); if (iso === today) cls = "is-on is-now"; }
      else if (shielded.has(iso)) { cls = "is-shield"; icon = ICO("Shield", 22); }
      else if (iso === today) { cls = "is-today"; icon = ICO("FlameDim", 20); }
      else if (iso > today) { cls = "is-future"; icon = ICO("FlameDim", 19); }
      else if (!since || iso >= since) { cls = "is-missed"; icon = ICO("FlameOff", 19); }
      else cls = "is-before";
      cells += `<div class="wk-day oc-day ${cls}" ${shielded.has(iso) ? 'title="Dia protegido por bloqueio de ofensiva"' : ""}><span class="wk-dot">${icon}</span><span class="oc-n">${d}</span></div>`;
    }
    const nPlayed = played.size, nShield = shielded.size;
    const sum = nPlayed || nShield
      ? `${nPlayed} ${nPlayed === 1 ? "dia jogado" : "dias jogados"}${nShield ? ` · ${nShield} ${nShield === 1 ? "protegido" : "protegidos"}` : ""}`
      : "Nenhum dia jogado neste mês";
    const canPrev = !minMonth || calMonth > minMonth;
    const canNext = calMonth < cur;
    const chev = (p) => `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${p}"/></svg>`;
    box.innerHTML = `
      <div class="oc-head">
        <button type="button" class="oc-nav" data-cal="-1" aria-label="Mês anterior" ${canPrev ? "" : "disabled"}>${chev("m15 18-6-6 6-6")}</button>
        <div class="oc-title"><b>${MONTHS[m - 1]} ${y}</b><span>${sum}</span></div>
        <button type="button" class="oc-nav" data-cal="1" aria-label="Próximo mês" ${canNext ? "" : "disabled"}>${chev("m9 18 6-6-6-6")}</button>
      </div>
      <div class="oc-dow">${DOW.map((n) => `<span>${n}</span>`).join("")}</div>
      <div class="oc-grid">${cells}</div>
      <div class="oc-legend"><span><i class="lg lg--on">${ICO("Flame", 14)}</i>Jogado</span><span><i class="lg lg--shield">${ICO("Shield", 14)}</i>Protegido</span><span><i class="lg lg--missed">${ICO("FlameOff", 14)}</i>Perdido</span></div>`;
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest && e.target.closest("[data-cal]");
    if (!b || b.disabled || !calMonth) return;
    const [y, m] = calMonth.split("-").map(Number);
    const d = new Date(Date.UTC(y, m - 1 + Number(b.dataset.cal), 1));
    calMonth = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
    calRender();
  });

  /* ---------- Sequência ---------- */
  function renderStreak() {
    const n = (streak && streak.current) || 0;
    $("#streakBig").textContent = n;
    $("#streakLbl").textContent = n === 1 ? "dia seguido" : "dias seguidos";
    calReset();
    const stats = [
      [(streak && streak.best) || 0, "Sequência mais longa", "flame"],
      [(streak && streak.month_days) || 0, "Dias jogados neste mês", "heart"],
      [(streak && streak.total_days) || 0, "Dias jogados no total", "calendar"],
    ];
    if (game) {
      $("#shieldCount").textContent = `${game.freezes} de ${game.cfg.freeze_max}`;
      const buy = $("#buyFreeze");
      buy.textContent = `Comprar · ${game.cfg.freeze_cost} moedas`;
      buy.disabled = game.freezes >= game.cfg.freeze_max;
    }
    const noPlays = !((streak && streak.total_days) || 0);
    $("#streakEmpty").hidden = !noPlays;
    $("#statHead").hidden = noPlays;
    $("#statList").hidden = noPlays;
    $("#statList").innerHTML = stats.map(([v, l, k]) => `<div class="stat"><span class="stat-ico">${AXMAP[k] ? AXI(AXMAP[k], 34) : svg(k, 24)}</span><span class="stat-lbl">${l}</span><span class="stat-val">${v}</span></div>`).join("");
  }

  /* ---------- Perfil ---------- */
  function renderPerfil() {
    paintAvatars();
    $("#profName").textContent = nameOf();
    $("#profPlan").textContent = plan.premium ? "Premium" : "Plano gratuito";
    $("#profPlan").classList.toggle("is-premium", !!plan.premium);
  }

  function renderProfile() {
    const p = auth().getProfile();
    const s = auth().getSession();
    $("#pfName").value = (p && p.display_name) || "";
    $("#pfSpouse").value = (p && p.spouse_name) || "";
    $("#pfEmail").value = s ? s.user.email : "";
    if (p && p.birth_date) {
      const [y, m, d] = p.birth_date.split("-");
      $("#pfBirth").value = `${d}/${m}/${y}`;
    }
    $("#pfError").hidden = true;
    pfGender = (p && p.gender) || "";
    renderGender();
    pfRel = (p && p.relationship) || relFromOnboarding() || "";
    renderRel();
    $("#pfSpecialDate").value = isoToBr(p && p.special_date);
    pfDateLabel = (p && p.special_label) || defaultDateLabel();
    renderDateLabel();
    paintAvatars();
  }

  // Tipo da data especial: já sugere o mais provável conforme a situação informada no formulário inicial
  let pfDateLabel = "outro";
  function defaultDateLabel() {
    const o = auth().getOnboarding && auth().getOnboarding();
    const st = o && o.answers && o.answers.status;
    return st === "casados" ? "casamento" : st === "noivos" ? "noivado" : st === "namorando" ? "namoro" : "outro";
  }
  function renderDateLabel() {
    const wrap = $("#pfDateLabel");
    wrap.innerHTML = "";
    [["namoro", "Namoro"], ["noivado", "Noivado"], ["casamento", "Casamento"], ["outro", "Outra data"]].forEach(([v, label]) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "pf-opt" + (pfDateLabel === v ? " is-selected" : "");
      b.setAttribute("role", "radio");
      b.setAttribute("aria-checked", pfDateLabel === v ? "true" : "false");
      b.textContent = label;
      b.addEventListener("click", () => { pfDateLabel = v; renderDateLabel(); });
      wrap.appendChild(b);
    });
  }

  // Situação do relacionamento: o que a pessoa informou no perfil; se nunca informou, o que respondeu no formulário inicial
  const REL_ONB = { namorando: "namoro", noivos: "noivado", casados: "casamento" };
  function relFromOnboarding() {
    const o = auth().getOnboarding && auth().getOnboarding();
    return (o && o.answers && REL_ONB[o.answers.status]) || "";
  }
  let pfRel = "";
  function renderRel() {
    const wrap = $("#pfRel");
    wrap.innerHTML = "";
    [["namoro", "Namoro"], ["noivado", "Noivado"], ["casamento", "Casamento"], ["nao", "Prefiro não informar"]].forEach(([v, label]) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "pf-opt" + (pfRel === v ? " is-selected" : "");
      b.setAttribute("role", "radio");
      b.setAttribute("aria-checked", pfRel === v ? "true" : "false");
      b.textContent = label;
      b.addEventListener("click", () => { pfRel = v; renderRel(); });
      wrap.appendChild(b);
    });
  }

  let pfGender = "";
  function renderGender() {
    const wrap = $("#pfGender");
    wrap.innerHTML = "";
    [["h", "Homem"], ["m", "Mulher"], ["", "Prefiro não informar"]].forEach(([v, label]) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "pf-opt" + (pfGender === v ? " is-selected" : "");
      b.setAttribute("role", "radio");
      b.setAttribute("aria-checked", pfGender === v ? "true" : "false");
      b.textContent = label;
      b.addEventListener("click", () => { pfGender = v; renderGender(); });
      wrap.appendChild(b);
    });
  }

  /* ---------- Foto de perfil: posicionar (arrastar e aproximar) ---------- */
  const crop = { w: 0, h: 0, S: 0, base: 1, z: 1, ox: 0, oy: 0, url: "" };
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  function cropApply() {
    const s = crop.base * crop.z;
    const mx = Math.max(0, (crop.w * s - crop.S) / 2);
    const my = Math.max(0, (crop.h * s - crop.S) / 2);
    crop.ox = clamp(crop.ox, -mx, mx);
    crop.oy = clamp(crop.oy, -my, my);
    $("#cropImg").style.transform = `translate(-50%, -50%) translate(${crop.ox}px, ${crop.oy}px) scale(${s})`;
  }

  function cropSetZoom(z) {
    crop.z = clamp(z, 1, 4);
    $("#cropZoom").value = crop.z;
    cropApply();
  }

  async function openCropper(file) {
    if (!file) return;
    if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size > 10 * 1024 * 1024) {
      app().showToast("Use uma foto JPG, PNG ou WebP de até 10 MB.");
      return;
    }
    if (crop.url) URL.revokeObjectURL(crop.url);
    crop.url = URL.createObjectURL(file);
    const img = $("#cropImg");
    try {
      await new Promise((ok, fail) => { img.onload = ok; img.onerror = fail; img.src = crop.url; });
    } catch {
      app().showToast("Não foi possível abrir essa foto. Tente outra.");
      return;
    }
    crop.w = img.naturalWidth;
    crop.h = img.naturalHeight;
    img.style.width = crop.w + "px";
    img.style.height = crop.h + "px";
    $("#peError").hidden = true;
    app().openModal("photoedit");
    crop.S = $("#cropStage").clientWidth;
    crop.base = crop.S / Math.min(crop.w, crop.h); // a foto sempre cobre o círculo
    crop.ox = 0;
    crop.oy = 0;
    cropSetZoom(1);
  }

  function bindCropper() {
    const stage = $("#cropStage");
    const pts = new Map();
    let startDist = 0, startZ = 1;
    const dist = () => { const [a, b] = [...pts.values()]; return Math.hypot(a.x - b.x, a.y - b.y) || 1; };
    stage.addEventListener("pointerdown", (e) => {
      stage.setPointerCapture(e.pointerId);
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.size === 2) { startDist = dist(); startZ = crop.z; }
    });
    stage.addEventListener("pointermove", (e) => {
      const p = pts.get(e.pointerId);
      if (!p) return;
      if (pts.size === 1) { crop.ox += e.clientX - p.x; crop.oy += e.clientY - p.y; }
      p.x = e.clientX; p.y = e.clientY;
      if (pts.size === 2) { cropSetZoom(startZ * dist() / startDist); return; }
      cropApply();
    });
    const up = (e) => pts.delete(e.pointerId);
    stage.addEventListener("pointerup", up);
    stage.addEventListener("pointercancel", up);
    stage.addEventListener("wheel", (e) => { e.preventDefault(); cropSetZoom(crop.z * (e.deltaY < 0 ? 1.07 : 1 / 1.07)); }, { passive: false });
    $("#cropZoom").addEventListener("input", (e) => cropSetZoom(parseFloat(e.target.value)));
    $("#cropSave").addEventListener("click", saveCrop);
  }

  async function saveCrop() {
    const btn = $("#cropSave");
    const err = $("#peError");
    err.hidden = true;
    btn.disabled = true;
    btn.textContent = "Salvando…";
    // Desenha exatamente o que aparece dentro do círculo, em 512 x 512 (isso também apaga dados de localização)
    const c = document.createElement("canvas");
    c.width = c.height = 512;
    const k = 512 / crop.S, s = crop.base * crop.z;
    c.getContext("2d").drawImage($("#cropImg"), (crop.S / 2 + crop.ox - (crop.w * s) / 2) * k, (crop.S / 2 + crop.oy - (crop.h * s) / 2) * k, crop.w * s * k, crop.h * s * k);
    const blob = await new Promise((ok) => c.toBlob(ok, "image/jpeg", 0.88));
    const ok = blob ? await auth().uploadAvatarBlob(blob) : false;
    btn.disabled = false;
    btn.textContent = "Salvar foto";
    if (!ok) { err.textContent = "Não foi possível salvar a foto agora. Tente de novo."; err.hidden = false; return; }
    if (crop.url) { URL.revokeObjectURL(crop.url); crop.url = ""; }
    app().closeModal();
    paintAvatars();
    app().showToast("Foto atualizada.");
  }

  /* ---------- Foto de perfil: ver em tamanho grande (como no WhatsApp) ---------- */
  function onAvatarClick() {
    const url = auth().getAvatarUrl && auth().getAvatarUrl();
    if (!url) { $("#pfPhotoInput").click(); return; }
    $("#pvImg").src = url;
    app().openModal("photoview");
  }

  async function removePhoto() {
    const ok = await auth().removeAvatar();
    if (!ok) { app().showToast("Não foi possível remover a foto agora."); return; }
    paintAvatars();
    if ($("#modalPhotoView").classList.contains("is-open")) app().closeModal();
    app().showToast("Foto removida.");
  }

  async function saveProfile(e) {
    e.preventDefault();
    const err = $("#pfError");
    const name = $("#pfName").value.trim();
    err.hidden = true;
    if (name.length < 2) { err.textContent = "Escreva pelo menos 2 letras."; err.hidden = false; return; }
    const sdText = $("#pfSpecialDate").value.trim();
    const sd = sdText ? brToIso(sdText) : ""; // vazio = sem data especial
    if (sdText && !sd) { err.textContent = "Digite a data especial no formato DD/MM/AAAA."; err.hidden = false; return; }
    if (sd) {
      const t = new Date(sd + "T12:00:00");
      const limit = new Date(); limit.setFullYear(limit.getFullYear() + 5);
      if (isNaN(t) || t.getFullYear() < 1950 || t > limit) { err.textContent = "Confira a data especial: use uma data a partir de 1950 e até 5 anos à frente."; err.hidden = false; return; }
    }
    const btn = $("#pfSave");
    btn.disabled = true;
    const ok = await auth().saveProfile({ name, gender: pfGender, spouse: $("#pfSpouse").value, specialDate: sd || null, specialLabel: sd ? pfDateLabel : null, relationship: pfRel });
    btn.disabled = false;
    if (!ok) { err.textContent = "Não foi possível salvar agora. Tente de novo."; err.hidden = false; return; }
    app().showToast("Perfil atualizado.");
    app().goTo("perfil");
  }

  /* ---------- Alterar senha ---------- */
  function openPassword() {
    const has = auth().hasPassword();
    $("#passwordForm").reset();
    $("#pwError").hidden = true;
    $("#pwCurrentWrap").hidden = !has; // quem entrou só com o Google ainda não tem senha atual
    $("#pwTitle").textContent = has ? "Alterar senha" : "Criar senha";
    $("#pwSubmit").textContent = "Salvar senha";
    $$("#passwordForm .au-input input").forEach((i) => { i.type = "password"; });
    $$("#passwordForm .au-toggle").forEach((t) => { t.textContent = "Mostrar"; t.setAttribute("aria-pressed", "false"); });
    app().openModal("password");
  }

  async function submitPassword(e) {
    e.preventDefault();
    const err = $("#pwError");
    const has = auth().hasPassword();
    const cur = $("#pwCurrent").value, nw = $("#pwNew").value, cf = $("#pwConfirm").value;
    const fail = (m) => { err.textContent = m; err.hidden = false; };
    err.hidden = true;
    if (has && !cur) return fail("Digite a sua senha atual.");
    if (nw.length < 8) return fail("A nova senha precisa ter pelo menos 8 caracteres.");
    if (nw !== cf) return fail("As duas senhas novas não são iguais.");
    if (has && nw === cur) return fail("Escolha uma senha diferente da atual.");
    const btn = $("#pwSubmit");
    btn.disabled = true;
    btn.textContent = "Salvando…";
    const r = await auth().changePassword(cur, nw);
    btn.disabled = false;
    btn.textContent = "Salvar senha";
    if (!r.ok) {
      return fail({
        wrong_current: "A senha atual está incorreta.",
        same: "Escolha uma senha diferente da atual.",
        weak: "Essa senha é muito fraca. Use pelo menos 8 caracteres, misturando letras e números.",
        reauth: "Por segurança, saia da conta, entre de novo e tente outra vez.",
        rate: "Muitas tentativas seguidas. Espere um pouco e tente de novo.",
        network: "Sem conexão agora. Confira a internet e tente de novo.",
      }[r.error] || "Não foi possível alterar a senha agora. Tente de novo.");
    }
    app().closeModal();
    app().showToast(has ? "Senha alterada." : "Senha criada.");
  }

  /* ---------- Excluir conta ---------- */
  async function confirmDelete() {
    const err = $("#delError");
    const btn = $("#delConfirm");
    err.hidden = true;
    btn.disabled = true;
    btn.textContent = "Excluindo…";
    const ok = await auth().deleteAccount(readReason("#modalDelete"));
    btn.disabled = false;
    btn.textContent = "Excluir definitivamente";
    if (!ok) { err.textContent = "Não foi possível excluir agora. Tente de novo ou escreva para o suporte."; err.hidden = false; return; }
    app().closeModal();
    app().goTo("home");
    app().showToast("Conta excluída.");
  }

  /* ---------- Planos ---------- */
  function bindPlans() {
    $$(".plan-opt").forEach((opt) => {
      opt.addEventListener("click", () => {
        $$(".plan-opt").forEach((o) => { o.classList.toggle("is-selected", o === opt); o.setAttribute("aria-checked", o === opt ? "true" : "false"); });
      });
    });
    $("#plansContinue").addEventListener("click", goCheckout);
  }

  const BILLING_ERR = {
    already_subscribed: "Você já tem uma assinatura ativa.",
    partner_subscribed: "Seu par já assina: o Premium já vale para vocês dois.",
    billing_unavailable: "O pagamento ainda não está disponível. Tente mais tarde.",
    unauthorized: "Entre na sua conta para assinar.",
  };

  async function goCheckout() {
    const btn = $("#plansContinue");
    const sel = $(".plan-opt.is-selected");
    const chosen = sel ? sel.dataset.plan : "anual";
    // Sem conta: guarda o plano escolhido, pede o cadastro e depois volta aqui
    if (!(auth().getSession && auth().getSession())) {
      auth().setCheckoutIntent(chosen);
      auth().setPending("planos");
      const note = $("#signupIntent"); if (note) note.hidden = false;
      app().goTo("signup");
      return;
    }
    const label = btn.textContent;
    btn.disabled = true;
    btn.textContent = "Abrindo o pagamento…";
    const r = await auth().startCheckout(chosen);
    if (r.ok) {
      auth().setCheckoutIntent(null);
      if (window.PADTrack) window.PADTrack.initiateCheckout(chosen, foundersOpen);
      window.location.href = r.url;
      return;
    }
    btn.disabled = false;
    btn.textContent = label;
    app().showToast(BILLING_ERR[r.error] || "Não foi possível abrir o pagamento. Tente de novo.");
  }

  async function goPortal(btn) {
    btn.disabled = true;
    const r = await auth().openPortal();
    if (r.ok) { window.location.href = r.url; return; }
    btn.disabled = false;
    app().showToast(BILLING_ERR[r.error] || "Não foi possível abrir a assinatura. Tente de novo.");
  }

  // Volta do pagamento: espera o aviso da Stripe chegar e libera o Premium
  async function afterCheckout() {
    const qs = new URLSearchParams(window.location.search);
    if (qs.get("portal") === "return") {
      try { history.replaceState(null, "", window.location.pathname); } catch { /* ignore */ }
      const t = setInterval(() => { if (auth().getSession && auth().getSession()) { clearInterval(t); app().goTo("plano"); } }, 400);
      setTimeout(() => clearInterval(t), 8000);
      return;
    }
    const q = qs.get("checkout");
    if (!q) return;
    try { history.replaceState(null, "", window.location.pathname); } catch { /* ignore */ }
    if (q !== "success") { app().showToast("O pagamento foi cancelado. Nada foi cobrado."); return; }
    app().showToast("Pagamento recebido! Liberando o Premium…");
    for (let i = 0; i < 8; i++) {
      await new Promise((r) => setTimeout(r, 2500));
      if (!auth().getSession || !auth().getSession()) continue;
      await load();
      if (plan.premium) { renderInicio(); app().showToast("Premium ativado! Convide seu par em Meu plano para liberar para os dois."); return; }
    }
    app().showToast("O pagamento pode levar alguns minutos para aparecer. Atualize a página em instantes.");
  }

  let foundersOpen = true;
  async function renderFounders() {
    const left = await auth().foundersLeft();
    if (left === null || left > 0) return; // sem resposta ou ainda há vagas: mantém o preço Fundadores
    foundersOpen = false;
    renderLandingFounders();
    $("#planBadge").hidden = true;
    $("#planYearPrice").textContent = "R$ 119,90 por ano para os dois";
    $("#planYearNote").textContent = "Equivale a R$ 9,99 por mês";
    $("#planYearOff").textContent = "-50%";
  }

  // Apresentação: sem vagas de Fundadores, mostra o preço anual normal
  function renderLandingFounders() {
    const b = $("#lpzPmBadge"); if (!b) return;
    b.hidden = true;
    $("#lpzPmYear").textContent = "R$ 119,90";
    $("#lpzPmYearSub").textContent = "por ano para os dois · equivale a R$ 9,99 por mês";
    $("#lpzPmAfter").hidden = true;
  }

  function renderPlanos() {
    renderFounders();
    const logged = !!(auth().getSession && auth().getSession());
    const close = $(".plans-close"); if (close) close.dataset.goto = logged ? "inicio" : "home";
    // Voltou do cadastro: o plano escolhido já vem marcado
    const intent = logged && auth().checkoutIntent ? auth().checkoutIntent() : null;
    const ready = $("#plansIntent"); if (ready) ready.hidden = !intent;
    if (intent) $$(".plan-opt").forEach((o) => { const on = o.dataset.plan === intent.plan; o.classList.toggle("is-selected", on); o.setAttribute("aria-checked", on ? "true" : "false"); });
    if (window.PADTrack) window.PADTrack.viewPlans();
    // Quem já tem o Premium pelo par ligado não precisa assinar de novo
    { const btn = $("#plansContinue"); if (btn) { const via = !!(plan && plan.viaPartner); btn.disabled = via; if (via) btn.dataset.label = btn.dataset.label || btn.textContent; btn.textContent = via ? "Seu par já assina: o Premium vale para vocês dois" : (btn.dataset.label || btn.textContent); } }
    const a = $(".plans-fan");
    if (a && !a.innerHTML) {
      const B = window.CARD_BACKS || {};
      const back = (v, cls) => `<div class="fan-card fan-back ${cls}">${B[v] || ""}</div>`;
      a.innerHTML = back("eco", "fan-card--l") + back("eco", "fan-card--r") + back("rosa", "fan-card--c");
    }
  }

  /* ---------- Meu plano ---------- */
  // 1 = incluído, 0 = só no Premium
  const FREE_FEAT = [
    [1, "Mais de 140 cartas no nível Leve"],
    [1, "Todas as categorias abertas no nível Leve"],
    [1, "Roletas prontas para girar (menos a Noite picante)"],
    [1, "Sequência diária, pontos e moedas"],
    [1, "Até 5 cartas criadas por vocês"],
    [1, "Um encontro planejado por vez"],
    [0, "Níveis Picante e Intenso"],
    [0, "Criar suas próprias roletas"],
    [0, "Noite de Encontro completa"],
  ];
  const PAID_FEAT = [
    [1, "Mais de 350 cartas nas categorias do jogo"],
    [1, "Todos os níveis: Leve, Picante e Intenso"],
    [1, "Noite de Encontro completa"],
    [1, "Crie suas próprias roletas"],
    [1, "Crie cartas de vocês sem limite"],
    [1, "Encontros sem limite e modo surpresa"],
    [1, "Posições, assim que forem lançadas"],
    [1, "Uma assinatura libera o Premium para os dois"],
  ];

  // Desistência: até 7 dias corridos depois do último pagamento (o servidor confere de novo)
  const canRefund = () => !!(plan.premium && plan.start && Date.now() - new Date(plan.start).getTime() < 7 * 24 * 3600 * 1000);

  /* ---------- Motivo do cancelamento / reembolso (opcional) ---------- */
  const REASONS = [["preco", "O preço está alto"], ["uso", "Não estou usando o suficiente"], ["pontual", "Assinei só para um uso pontual"], ["melhor", "Encontrei uma opção melhor"], ["recursos", "Faltam cartas ou recursos"], ["tecnico", "O app tem problemas"], ["expectativa", "Não atendeu às expectativas"], ["atendimento", "Suporte ou cobrança sem solução"], ["par", "Meu par não quis usar"], ["outro", "Outro motivo"]];
  const DELETE_REASONS = [["uso", "Não uso mais"], ["pontual", "Já consegui o que queria"], ["melhor", "Encontrei uma opção melhor"], ["recursos", "Faltam cartas ou recursos"], ["tecnico", "O app tem problemas"], ["expectativa", "Não atendeu às expectativas"], ["atendimento", "Suporte ou cobrança sem solução"], ["privacidade", "Privacidade e dados"], ["teste", "Só estava testando"], ["outro", "Outro motivo"]];
  function bindReasons() {
    $$("[data-reasons]").forEach((box) => {
      box.innerHTML = (box.dataset.reasons === "delete" ? DELETE_REASONS : REASONS).map(([k, t]) => `<button type="button" class="sup-chip" role="radio" aria-checked="false" data-reason="${k}">${t}</button>`).join("");
      box.addEventListener("click", (e) => {
        const c = e.target.closest(".sup-chip");
        if (!c) return;
        const on = c.getAttribute("aria-checked") !== "true"; // tocar de novo desmarca
        box.querySelectorAll(".sup-chip").forEach((x) => x.setAttribute("aria-checked", "false"));
        c.setAttribute("aria-checked", on ? "true" : "false");
      });
    });
  }
  function readReason(modalId) {
    const m = $(modalId);
    const c = m.querySelector('.sup-chip[aria-checked="true"]');
    const n = m.querySelector(".rs-note");
    return { reason: c ? c.dataset.reason : null, comment: n ? n.value.trim() : "" };
  }
  function resetReason(modalId) {
    const m = $(modalId);
    m.querySelectorAll(".sup-chip").forEach((x) => x.setAttribute("aria-checked", "false"));
    const n = m.querySelector(".rs-note"); if (n) n.value = "";
  }

  async function confirmCancel() {
    const err = $("#cnError"), btn = $("#cnConfirm");
    err.hidden = true;
    btn.disabled = true;
    btn.textContent = "Cancelando…";
    const r = await auth().cancelSubscription(readReason("#modalCancel"));
    btn.disabled = false;
    btn.textContent = "Cancelar assinatura";
    if (!r.ok) {
      err.textContent = "Não foi possível cancelar agora. Tente de novo ou escreva para o suporte.";
      err.hidden = false;
      return;
    }
    app().closeModal();
    resetReason("#modalCancel");
    await load();
    renderPlano();
    app().showToast("Renovação cancelada. O Premium segue até o fim do período pago.");
  }

  function onPlanCancelRow(e) {
    if (plan.cancels) { goPortal(e.currentTarget); return; } // reativar: a Stripe cuida
    app().openModal("cancel");
  }

  async function confirmRefund() {
    const err = $("#rfError");
    const btn = $("#rfConfirm");
    err.hidden = true;
    btn.disabled = true;
    btn.textContent = "Reembolsando…";
    const r = await auth().requestRefund(readReason("#modalRefund"));
    btn.disabled = false;
    btn.textContent = "Cancelar e reembolsar";
    if (!r.ok) {
      err.textContent = r.error === "not_eligible"
        ? "O prazo de 7 dias já passou. Use \"Cancelar assinatura\" para parar a renovação."
        : "Não foi possível reembolsar agora. Tente de novo ou escreva para o suporte.";
      err.hidden = false;
      return;
    }
    app().closeModal();
    resetReason("#modalRefund");
    await load();
    renderPlano();
    renderInicio();
    app().showToast("Assinatura cancelada e valor reembolsado.");
  }

  /* ---------- Histórico de cobranças (comprovantes) ---------- */
  const BILL_PLAN = { mensal: "Premium mensal", anual: "Premium anual", fundadores: "Premium Fundadores (anual)" };
  const BILL_KIND = {
    purchase: ["Assinatura contratada", ""],
    renewal: ["Assinatura renovada", ""],
    cancel_scheduled: ["Cancelamento solicitado", "A renovação foi interrompida. O Premium continua até o fim do período pago."],
    reactivated: ["Assinatura reativada", "A renovação voltou a valer."],
    refund: ["Reembolso", "Valor devolvido ao cartão. O banco costuma mostrar na fatura em até 10 dias úteis."],
    ended: ["Assinatura encerrada", "O Premium terminou e a conta voltou ao plano gratuito."],
  };
  const money = (c) => (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  const HIST_SHOW = 2;
  async function renderHistory() {
    const box = $("#planHistory");
    if (!box || !auth().getBillingEvents) return;
    const ev = await auth().getBillingEvents();
    box.hidden = !ev.length;
    if (!ev.length) return;
    $("#planHistoryList").innerHTML = ev.map((e, i) => {
      const [title, sub] = BILL_KIND[e.kind] || [e.kind, ""];
      const d = new Date(e.created_at);
      const day = d.toLocaleDateString("pt-BR");
      const when = d.toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
      const refund = e.kind === "refund";
      const amt = e.amount_cents ? `<b class="bill-amt${refund ? " is-refund" : ""}">${refund ? "−" : ""}${money(e.amount_cents)}</b>` : "";
      const ico = refund ? "refund" : e.kind === "cancel_scheduled" || e.kind === "ended" ? "x" : "check";
      const planTxt = e.plan ? (BILL_PLAN[e.plan] || "") : "";
      return `<li class="bill-item${i >= HIST_SHOW ? " is-extra" : ""}"><button type="button" class="bill-head" aria-expanded="false" aria-controls="bill-${i}"><span class="bill-ico bill-ico--${ico}"></span><span class="bill-main"><b>${title}</b><small>${planTxt ? planTxt + " · " : ""}${day}</small></span>${amt}<span class="bill-chev" aria-hidden="true"></span></button>` +
        `<div class="bill-body" id="bill-${i}" hidden>${sub ? `<p>${sub}</p>` : ""}<small>${when}${e.reference ? ` · Protocolo ${esc(e.reference)}` : ""}</small></div></li>`;
    }).join("");
    const more = $("#billMore"), list = $("#planHistoryList");
    if (more) {
      list.classList.add("is-collapsed");
      more.hidden = ev.length <= HIST_SHOW;
      more.setAttribute("aria-expanded", "false");
      more.textContent = `Ver histórico completo (${ev.length})`;
      more.dataset.total = ev.length;
    }
  }

  document.addEventListener("click", (ev) => {
    const mb = ev.target.closest && ev.target.closest("#billMore");
    if (mb) {
      const list = $("#planHistoryList");
      const open = list.classList.toggle("is-collapsed") === false;
      mb.setAttribute("aria-expanded", open ? "true" : "false");
      mb.textContent = open ? "Mostrar menos" : `Ver histórico completo (${mb.dataset.total})`;
      return;
    }
    const hd = ev.target.closest && ev.target.closest(".bill-head");
    if (!hd) return;
    const body = hd.parentElement.querySelector(".bill-body");
    const open = hd.getAttribute("aria-expanded") !== "true";
    hd.setAttribute("aria-expanded", open ? "true" : "false");
    if (body) body.hidden = !open;
  });

  function renderPlano() {
    renderHistory();
    const paid = plan.premium;
    $("#myPlanName").textContent = paid ? "Premium" : "Gratuito";
    { const pc = $("#myPlanCard"); if (pc) pc.classList.toggle("is-paid", paid); }
    const badge = $("#myPlanBadge");
    badge.textContent = paid ? (plan.cancels ? "Cancelada" : "Ativa") : "R$ 0";
    badge.classList.toggle("is-ok", paid && !plan.cancels);
    const feat = paid ? PAID_FEAT : FREE_FEAT;
    const nOn = feat.filter(([on]) => on === 1).length;
    $("#myPlanFeat").innerHTML = feat.map(([on, t]) => on === 1
      ? `<li class="pl-row is-on"><span class="pl-badge">${svg("check", 20, 2.4)}</span><span class="pl-t"><b>${t}</b><small>${paid ? "Incluso no Premium" : "Liberado no plano gratuito"}</small></span><span class="pl-ok">${svg("check", 16, 3)}</span></li>`
      : `<li class="pl-row"><span class="pl-badge pl-badge--lock">${svg("lock", 20, 2)}</span><span class="pl-t"><b>${t}</b><small>Premium</small></span><span class="pl-tag">Premium</span></li>`).join("");
    const pct = Math.round((nOn / feat.length) * 100);
    $("#myPlanProg").style.width = pct + "%";
    $("#myPlanProgTxt").textContent = `${nOn} de ${feat.length} benefícios liberados`;
    $("#myPlanProgPct").textContent = pct + "%";
    $("#myPlanUpgrade").hidden = paid;
    $("#myPlanPromoFeat").innerHTML = PAID_FEAT.map(([, t]) => `<li>${t}</li>`).join("");
    $("#myPlanFree").hidden = paid;
    $("#myPlanActions").hidden = !paid || !plan.own;
    renderCouple();
    const info = $("#myPlanInfo");
    info.hidden = !paid;
    if (paid && !plan.own) {
      badge.textContent = "Pelo seu par";
      info.innerHTML = `<div class="plan-kv"><span>Situação</span><b>Premium pela assinatura de ${esc(coupleName())}</b></div><p class="plan-card-note">Enquanto a assinatura do seu par estiver ativa e as contas estiverem ligadas, você tem tudo liberado sem pagar nada.</p>`;
    } else if (paid) {
      const until = plan.until ? new Date(plan.until).toLocaleDateString("pt-BR") : "";
      info.innerHTML = `<div class="plan-kv"><span>Situação</span><b>${plan.cancels ? "Cancelada, sem renovação" : "Assinatura ativa"}</b></div>` +
        (until ? `<div class="plan-kv"><span>${plan.cancels ? "Seu Premium termina em" : "Próxima renovação"}</span><b>${until}</b></div>` : "") +
        (plan.cancels ? `<p class="plan-card-note">Você continua com todos os benefícios até essa data. Depois, a conta volta para o plano gratuito. Para continuar com o Premium, toque em "Reativar assinatura".</p>` : "");
      const lbl = $("#planCancelLbl");
      if (lbl) lbl.textContent = plan.cancels ? "Reativar assinatura" : "Cancelar assinatura";
      const rf = $("#planRefundRow");
      if (rf) rf.hidden = !canRefund();
      const row = $("#planCancelRow");
      if (row) row.classList.toggle("menu-row--danger", !plan.cancels);
    }
  }

  /* ---------- Plano do casal: convite, aceite e desligar ---------- */
  const coupleName = () => { const c = plan && plan.couple; return (c && c.partner_name ? String(c.partner_name).split(" ")[0] : "") || "seu par"; };
  const inviteUrl = (t) => `${location.origin}/?par=${t}`;
  let unlinkAsk = false;
  function renderCouple() {
    const box = $("#cpBody"); if (!box) return;
    const c = (plan && plan.couple) || { status: "nenhum" };
    if (c.status === "ligado") {
      const who = esc(coupleName());
      const pays = plan.own && c.partner_pays ? `<p class="pl-couple-warn">Vocês dois têm assinatura ativa. Basta uma: cancele uma delas em Meu plano para não pagarem duas vezes.</p>`
        : plan.own ? `<p class="pl-couple-txt">A sua assinatura libera o Premium para ${who} também.</p>`
        : c.partner_pays ? `<p class="pl-couple-txt">A assinatura de ${who} libera o Premium para você.</p>`
        : `<p class="pl-couple-txt">Quando um de vocês assinar o Premium, ele vale para os dois.</p>`;
      box.innerHTML = `<p class="pl-couple-name">Ligado com <b>${who}</b></p>${pays}` + (unlinkAsk
        ? `<p class="pl-couple-txt">Desligar as contas? ${plan.own || c.partner_pays ? "Quem não assina volta para o plano gratuito na hora." : ""}</p><div class="pl-couple-btns"><button type="button" class="pl-btn pl-btn--ghost" data-cp="no">Voltar</button><button type="button" class="pl-btn pl-btn--danger" data-cp="unlink">Desligar</button></div>`
        : `<button type="button" class="pl-link" data-cp="ask">Desligar contas</button>`);
      return;
    }
    if (c.status === "pendente" && c.token) {
      box.innerHTML = `<p class="pl-couple-txt">Convite pronto. Envie o link para o seu par abrir e aceitar com a conta dele.</p><div class="pl-couple-link"><span>${esc(inviteUrl(c.token))}</span></div><div class="pl-couple-btns"><button type="button" class="pl-btn pl-btn--pink" data-cp="share">Enviar link</button><button type="button" class="pl-btn pl-btn--ghost" data-cp="cancel">Cancelar convite</button></div>`;
      return;
    }
    box.innerHTML = `<p class="pl-couple-txt">Ligue a sua conta à do seu par. Com uma assinatura, os dois jogam com tudo liberado.</p><button type="button" class="pl-btn pl-btn--pink" data-cp="invite">Convidar meu par</button>`;
  }
  async function shareInvite(token) {
    const url = inviteUrl(token), text = "Vem jogar comigo no Ponto a Dois! Aceite o convite para ligarmos as nossas contas:";
    try { if (navigator.share) { await navigator.share({ title: "Ponto a Dois", text, url }); return; } } catch (e) { if (e && e.name === "AbortError") return; }
    try { await navigator.clipboard.writeText(url); app().showToast("Link copiado. Envie para o seu par."); } catch { app().showToast("Copie o link do convite e envie para o seu par."); }
  }
  function bindCouple() {
    const box = $("#cpBody"); if (!box) return;
    box.addEventListener("click", async (e) => {
      const b = e.target.closest("[data-cp]"); if (!b) return;
      const act = b.dataset.cp;
      if (act === "ask") { unlinkAsk = true; renderCouple(); return; }
      if (act === "no") { unlinkAsk = false; renderCouple(); return; }
      b.disabled = true;
      if (act === "invite") {
        const r = await auth().coupleInvite();
        if (!r.ok) { b.disabled = false; app().showToast(r.reason === "ja_ligado" ? "Sua conta já está ligada a um par." : "Não foi possível criar o convite. Tente de novo."); return; }
        await load(); renderPlano(); shareInvite(r.token); return;
      }
      if (act === "share") { b.disabled = false; shareInvite(plan.couple.token); return; }
      if (act === "cancel" || act === "unlink") {
        const r = await auth().coupleUnlink();
        unlinkAsk = false;
        if (!r.ok) { b.disabled = false; app().showToast("Não foi possível agora. Tente de novo."); return; }
        app().showToast(act === "cancel" ? "Convite cancelado." : "Contas desligadas.");
        await load(); renderPlano(); renderInicio();
      }
    });
  }
  // Link ?par=TOKEN: guarda o convite e pergunta assim que a pessoa estiver logada
  function readCoupleLink() {
    try {
      const qs = new URLSearchParams(location.search);
      const t = qs.get("par");
      if (!t) return;
      qs.delete("par");
      const rest = qs.toString();
      history.replaceState(null, "", location.pathname + (rest ? "?" + rest : "") + location.hash);
      if (/^[a-f0-9]{32}$/.test(t)) auth().pendingCoupleToken.set(t);
    } catch { /* ignore */ }
  }
  let coupleAsking = false;
  async function maybeAskCouple() {
    const a = auth();
    if (coupleAsking || !a || !a.getSession || !a.getSession() || !a.pendingCoupleToken) return;
    const t = a.pendingCoupleToken.get(); if (!t) return;
    if (a.needs && a.needs()) return; // termina o cadastro primeiro
    coupleAsking = true;
    const info = await a.coupleInfo(t);
    if (!info.ok) {
      a.pendingCoupleToken.set("");
      coupleAsking = false;
      app().showToast(info.reason === "usado" ? "Esse convite já foi usado." : "Esse convite não vale mais. Peça um novo ao seu par.");
      return;
    }
    $("#cpmText").textContent = `${info.name} convidou você para ligar as contas de vocês. Se um de vocês assinar o Premium, ele vale para os dois.`;
    $("#cpmError").hidden = true;
    app().openModal("couple");
    coupleAsking = false;
  }
  function bindCoupleModal() {
    const acc = $("#cpmAccept"), later = $("#cpmLater"); if (!acc) return;
    later.addEventListener("click", () => { auth().pendingCoupleToken.set(""); app().closeModal(); });
    acc.addEventListener("click", async () => {
      acc.disabled = true;
      const r = await auth().coupleAccept(auth().pendingCoupleToken.get());
      acc.disabled = false;
      const err = $("#cpmError");
      if (!r.ok) {
        const msg = { usado: "Esse convite já foi usado.", invalido: "Esse convite não vale mais. Peça um novo ao seu par.", proprio: "Esse é o seu próprio convite. Envie o link para o seu par.", ja_ligado: "Sua conta já está ligada a um par. Desligue em Meu plano para aceitar outro convite." }[r.reason] || "Não foi possível aceitar agora. Tente de novo.";
        err.textContent = msg; err.hidden = false;
        if (r.reason !== "erro") auth().pendingCoupleToken.set("");
        return;
      }
      auth().pendingCoupleToken.set("");
      app().closeModal();
      await load();
      if (window.EntreNosApp.setPremium) window.EntreNosApp.setPremium(!!plan.premium);
      renderInicio();
      app().showToast(r.both_pay ? `Contas ligadas com ${r.name}! Vocês dois têm assinatura: basta uma, cancele a outra em Meu plano.` : `Contas ligadas com ${r.name}!`);
    });
  }

  /* ---------- Parabéns pelo dia (uma vez por dia, ao entrar) ---------- */
  const WELCOME_KEY = "ponto-a-dois-welcome-day";
  let welcomedDay = null;
  const spToday = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());

  async function maybeWelcome() {
    const a = auth();
    if (!a || !a.getSession || !a.getSession()) return;
    const uid = (a.getSession().user || {}).id || "";
    const day = `${uid}:${spToday()}`; // por conta: outra conta no mesmo navegador também recebe o aviso
    let seen = null;
    try { seen = localStorage.getItem(WELCOME_KEY); } catch { /* ignore */ }
    if (seen === day || welcomedDay === day) return;
    welcomedDay = day;
    const reg = await a.registerPlay(); // entrar no app só dá as moedas do dia; a ofensiva conta quando jogam
    let fresh = null;
    try { fresh = await a.getStreak(); } catch { /* ignore */ }
    if (!fresh) return; // sem conexão: não mostra nada e tenta de novo na próxima vez
    streak = fresh;
    try { game = await a.getGame(); } catch { /* ignore */ }
    try { localStorage.setItem(WELCOME_KEY, day); } catch { /* ignore */ }
    renderInicio();
    const n = streak.current || 0;
    const today = streak.today;
    const playedToday = ((streak.week) || []).includes(today);
    const sh = (reg && reg.shield) || 0;
    const left = game && typeof game.freezes === "number" ? game.freezes : null;
    if (sh > 0) {
      $("#welTitle").textContent = "Sua ofensiva foi protegida!";
      const lost = (reg && reg.lost) || 0;
      const resta = left !== null ? ` Restam ${left} ${left === 1 ? "bloqueio" : "bloqueios"}.` : "";
      if (lost > 0) {
        // não deu para cobrir todos os dias: o bloqueio foi gasto mesmo assim e a sequência recomeçou
        $("#welTitle").textContent = "Você usou seus bloqueios";
        $("#welSub").textContent = `Você ficou ${sh + lost} dias sem jogar. ${sh === 1 ? "Um bloqueio foi usado" : `${sh} bloqueios foram usados`}, mas não deu para cobrir todos os dias e a sequência recomeçou.` + resta + " Jogue hoje para começar de novo.";
      } else {
        const quando = sh === 1 ? "ontem" : `em ${sh} dias`;
        $("#welSub").textContent = `Você não jogou ${quando}, então um bloqueio de ofensiva foi usado e a sequência de ${n} ${n === 1 ? "dia" : "dias"} continua.` + resta + " Jogue hoje para mantê-la.";
      }
    } else if (playedToday) {
      $("#welTitle").textContent = n === 1 ? "Sequência iniciada!" : "Parabéns!";
      $("#welSub").textContent = n === 1 ? "Hoje é o primeiro dia. Volte amanhã para continuar." : "Mais um dia com o Ponto a Dois.";
    } else {
      $("#welTitle").textContent = n === 0 ? "Que bom ter você aqui!" : "Que bom ter você de volta!";
      $("#welSub").textContent = n === 0 ? "Jogue hoje para começar a sua ofensiva." : `Jogue hoje para manter a ofensiva de ${n} ${n === 1 ? "dia" : "dias"}.`;
    }
    const showWelcome = () => {
      $("#welNum").textContent = n;
      $("#welLbl").textContent = n === 1 ? "dia seguido" : "dias seguidos";
      $("#welWeek").innerHTML = weekHtml();
      const wc = $("#modalWelcome .welcome-card");
      if (wc) wc.classList.toggle("is-shield", sh > 0);
      app().openModal("welcome");
      if (sh > 0 && window.EntreNosSfx) window.EntreNosSfx.play("bloqueio", { delay: 0.1 });
      const ok = $("#welOk");
      if (ok) ok.focus();
    };
    // Moedas por entrar hoje: o baú vem primeiro, num aviso só dele; depois o aviso da ofensiva
    if (reg && reg.coins) playChest(reg.coins, showWelcome); else showWelcome();
  }

  /* ---------- Baú de moedas (presente por entrar hoje) ---------- */
  let chestState = null;
  function playChest(coins, then) {
    const box = $("#chestBox"), btn = $("#chestBtn");
    if (!box || !btn) { if (then) then(); return; }
    box.classList.remove("is-open", "is-shaking");
    $("#chestNum").textContent = "0";
    $("#chestCount").hidden = true;
    $("#chSub").textContent = "Toque no baú para abrir.";
    btn.textContent = "Abrir baú";
    chestState = { coins, then, opened: false, done: false };
    app().openModal("chest");
    btn.focus();
  }
  function openChest() {
    const s = chestState;
    if (!s || s.opened) return;
    s.opened = true;
    const box = $("#chestBox"), num = $("#chestNum"), btn = $("#chestBtn");
    const reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    const reveal = () => {
      if (chestState !== s) return; // fechou antes de abrir
      box.classList.remove("is-shaking");
      box.classList.add("is-open");
      if (window.EntreNosSfx) window.EntreNosSfx.play("bau");
      $("#chSub").textContent = "Você ganhou moedas por entrar hoje.";
      $("#chestCount").hidden = false;
      if (reduce) num.textContent = s.coins;
      else {
        const t0 = performance.now();
        const tick = (t) => {
          const k = Math.min(1, Math.max(0, (t - t0 - 350) / 900));
          num.textContent = Math.round(s.coins * k);
          if (k < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }
      btn.textContent = "Continuar";
      s.ready = true;
    };
    if (reduce) { reveal(); return; }
    // Primeiro o baú trancado balança (som de tranca), depois a tampa abre
    $("#chSub").textContent = "Abrindo…";
    box.classList.add("is-shaking");
    if (window.EntreNosSfx) window.EntreNosSfx.play("trancado");
    setTimeout(reveal, 1080);
  }
  (function initPeekFan() {
    const B = window.CARD_BACKS;
    if (!B) return;
    const e = $(".pf--eco"), r = $(".pf--rosa");
    if (e) e.innerHTML = B.eco;
    if (r) r.innerHTML = B.rosa;
  })();
  (function initChest() {
    const m = $("#modalChest"), box = $("#chestBox"), btn = $("#chestBtn");
    if (!m || !box || !btn) return;
    box.addEventListener("click", openChest);
    btn.addEventListener("click", () => { if (!chestState || !chestState.opened) openChest(); else if (chestState.ready) app().closeModal(); });
    // Ao fechar o baú (botão, Esc...), segue para o aviso da ofensiva
    new MutationObserver(() => {
      const s = chestState;
      if (!s || s.done || m.classList.contains("is-open")) return;
      s.done = true;
      const next = s.then;
      chestState = null;
      if (next) setTimeout(next, 220);
    }).observe(m, { attributes: true, attributeFilter: ["class"] });
    try { const pre = new Image(); pre.src = "img/bau-aberto.webp"; } catch (e) {}
    window.EntreNosChest = { play: playChest };
  })();

  /* ---------- Barra de navegação: item atual ---------- */
  function markNav(screen) {
    /* no celular não há linha do perfil: o perfil fica dentro de Configurações */
    const u = document.querySelector("#appNav .appnav-user");
    if (screen === "profile" && u && u.offsetParent === null) screen = "perfil";
    $$("#appNav [data-nav]").forEach((b) => {
      if (b.dataset.nav === screen) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current");
    });
  }

  function hook(screen, fn) {
    return async () => {
      markNav(screen);
      await load();
      fn();
    };
  }

  window.EntreNosDates = { specialDateText }; // usado nos testes
  window.EntreNosHooks = {
    inicio: async () => { markNav("inicio"); await load(); renderInicio(); maybeWelcome(); maybeAskCouple(); },
    streak: hook("streak", renderStreak),
    perfil: hook("perfil", renderPerfil),
    profile: hook("profile", renderProfile),
    prefs: async () => { markNav("perfil"); await load(); },
    roleta: async () => { markNav("inicio"); if (window.EntreNosRoleta) window.EntreNosRoleta.open(); },
    plano: hook("plano", renderPlano),
    planos: async () => { markNav("planos"); await load(); renderPlanos(); },
  };

  document.addEventListener("DOMContentLoaded", () => {
    bindPlans();
    $("#profileForm").addEventListener("submit", saveProfile);
    $("#quickPlay").addEventListener("click", playQuick);
    $("#levelsBtn").addEventListener("click", openLevels);
    $("#secretCard").addEventListener("click", openSecret);
    renderCantaIdle();
    $("#peekBtn").addEventListener("click", askPeek);
    $("#pkGo").addEventListener("click", doPeek);
    $("#buyFreeze").addEventListener("click", buyFreeze);
    $("#pfPhotoBtn").addEventListener("click", () => $("#pfPhotoInput").click());
    $("#pfPhotoInput").addEventListener("change", (e) => { openCropper(e.target.files[0]); e.target.value = ""; });
    $("#pfAvatar").addEventListener("click", onAvatarClick);
    $("#pvChange").addEventListener("click", () => { app().closeModal(); $("#pfPhotoInput").click(); });
    $("#pvRemove").addEventListener("click", removePhoto);
    bindCropper();
    $("#pfPhotoRemove").addEventListener("click", removePhoto);
    $("#rowProfile").addEventListener("click", () => app().goTo("profile"));
    $("#rowPrefs").addEventListener("click", () => app().goTo("prefs"));
    $("#rowPlan").addEventListener("click", () => app().goTo("plano"));
    const supSubject = () => "Ponto a Dois: " + $("#supSubject").value;
    const supLinks = () => {
      const su = encodeURIComponent(supSubject());
      $("#supGmail").href = "https://mail.google.com/mail/?view=cm&fs=1&to=suporte@pontoadois.com.br&su=" + su;
      $("#supApp").href = "mailto:suporte@pontoadois.com.br?subject=" + su;
    };
    $$("#supChips .sup-chip").forEach((c) => c.addEventListener("click", () => {
      $$("#supChips .sup-chip").forEach((x) => x.setAttribute("aria-checked", x === c ? "true" : "false"));
      $("#supSubject").value = c.textContent.trim();
      supLinks();
    }));
    // Avaliar e sugerir melhorias
    (function () {
      const LBL = ["Toque em uma estrela", "Precisa melhorar", "Pode melhorar", "Bom", "Muito bom", "Amei!"];
      const stars = $$("#fbStars .fb-star"), txt = $("#fbRateTxt"), msg = $("#fbMsg"), send = $("#fbSend");
      let rating = 0, kind = "sugestao", busy = false;
      const paint = (n, pop) => {
        stars.forEach((b, i) => {
          b.classList.toggle("is-on", i < n); b.setAttribute("aria-checked", i + 1 === rating ? "true" : "false");
          if (pop && i + 1 === n) { b.classList.remove("is-pop"); void b.offsetWidth; b.classList.add("is-pop"); }
        });
        txt.textContent = LBL[n]; txt.classList.toggle("is-set", n > 0);
      };
      const check = () => { send.disabled = busy || !(rating > 0 || msg.value.trim().length >= 5); };
      stars.forEach((b, i) => {
        b.addEventListener("click", () => { rating = i + 1; paint(rating, true); check(); });
        b.addEventListener("mouseenter", () => { if (matchMedia("(hover: hover)").matches) paint(i + 1, false); });
        b.addEventListener("mouseleave", () => paint(rating, false));
      });
      $$("#fbKinds .sup-chip").forEach((c) => c.addEventListener("click", () => {
        $$("#fbKinds .sup-chip").forEach((x) => x.setAttribute("aria-checked", x === c ? "true" : "false"));
        kind = c.dataset.k;
      }));
      msg.addEventListener("input", () => { $("#fbCount").textContent = msg.value.length + "/500"; check(); });
      const reset = () => {
        rating = 0; kind = "sugestao"; busy = false; msg.value = ""; $("#fbCount").textContent = "0/500";
        paint(0, false); send.textContent = "Enviar";
        $$("#fbKinds .sup-chip").forEach((x, i) => x.setAttribute("aria-checked", i === 0 ? "true" : "false"));
        $("#fbForm").hidden = false; $("#fbDone").hidden = true; send.hidden = false; $("#fbClose").hidden = true; check();
      };
      $("#rowFeedback").addEventListener("click", reset);
      send.addEventListener("click", async () => {
        if (send.disabled) return;
        busy = true; send.disabled = true; send.textContent = "Enviando…";
        const r = await (window.EntreNosAuth.sendFeedback ? window.EntreNosAuth.sendFeedback({ rating, kind, message: msg.value.trim() }) : Promise.resolve({ ok: false }));
        if (r && r.ok) {
          $("#fbForm").hidden = true; $("#fbDone").hidden = false; send.hidden = true; $("#fbClose").hidden = false; $("#fbClose").focus();
        } else {
          busy = false; send.textContent = "Enviar"; check();
          app().showToast(r && r.reason === "limit" ? "Você já enviou várias hoje. Tente de novo amanhã." : "Não foi possível enviar agora. Tente de novo.");
        }
      });
      paint(0, false); check();
    })();
    supLinks();
    $("#supCopy").addEventListener("click", async () => {
      const mail = "suporte@pontoadois.com.br";
      try { await navigator.clipboard.writeText(mail + "\nAssunto: " + supSubject()); app().showToast("E-mail e assunto copiados."); }
      catch (e) { app().showToast(mail); }
    });
    $$("[data-portal]").forEach((b) => b.addEventListener("click", () => goPortal(b)));
    afterCheckout();
    readCoupleLink(); bindCouple(); bindCoupleModal();
    { let n = 0; const t = setInterval(() => { maybeAskCouple(); if (++n > 20 || !auth().pendingCoupleToken.get()) clearInterval(t); }, 1500); }
    // Logo do menu do topo: volta ao início da apresentação
    { const top = $("#lpNavTop"); if (top) top.addEventListener("click", () => {
      const smooth = !(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
      const opts = { top: 0, behavior: smooth ? "smooth" : "auto" };
      let el = top.parentElement;
      while (el) { if (el.scrollTop > 0) el.scrollTo(opts); el = el.parentElement; }
      window.scrollTo(opts);
    }); }
    // Botões "Conhecer o Premium" e o link direto ?tela=planos abrem os planos, com ou sem conta
    $$("[data-open-plans]").forEach((b) => b.addEventListener("click", (e) => { e.preventDefault(); app().navigate("planos"); }));
    (async () => { const r = await auth().foundersLeft(); if (r !== null && r <= 0) { foundersOpen = false; renderLandingFounders(); } })();
    try {
      const qs = new URLSearchParams(location.search);
      if (qs.get("tela") === "planos") {
        qs.delete("tela");
        const rest = qs.toString();
        history.replaceState(null, "", location.pathname + (rest ? "?" + rest : "") + location.hash);
        app().goTo("planos");
      }
    } catch { /* ignore */ }
    $$("[data-soon]").forEach((b) => b.addEventListener("click", () => app().showToast("Disponível em breve, junto com o pagamento.")));
    $("#rowLogout").addEventListener("click", () => auth().signOut());
    $("#rowPassword").addEventListener("click", openPassword);
    $("#passwordForm").addEventListener("submit", submitPassword);
    $("#rowDelete").addEventListener("click", () => { resetReason("#modalDelete"); app().openModal("delete"); });
    $("#delConfirm").addEventListener("click", confirmDelete);
    $("#rfConfirm").addEventListener("click", confirmRefund);
    bindReasons();
    $("#cnConfirm").addEventListener("click", confirmCancel);
    $("#planCancelRow").addEventListener("click", onPlanCancelRow);
    $("#recoPlay").addEventListener("click", () => {
      app().play("noite", D.categories.map((c) => c.id));
    });
  });
})();
