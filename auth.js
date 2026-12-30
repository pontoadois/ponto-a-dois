/* ============================================================
   PONTO A DOIS — LOGIN, CADASTRO E PERFIL (Supabase Auth)
   ============================================================ */
(function () {
  "use strict";

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const cfg = window.EntreNosConfig || {};
  const D = window.EntreNosData;
  const canUse = !!(cfg.supabaseUrl && cfg.supabaseKey && window.supabase);
  const enabled = canUse && cfg.requireLogin !== false;
  const client = canUse ? window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseKey) : null;
  const app = () => window.EntreNosApp;

  let session = null;
  let profile = null;
  let onboard; // formulário inicial: undefined = não sei ainda, null = pendente, objeto = respondido
  let avatarUrl = null; // endereço temporário da foto (a pasta é privada)
  let pending = null; // tela que a pessoa queria abrir antes de entrar

  const redirectUrl = () => location.origin + location.pathname;
  const activeScreen = () => ($(".screen.is-active") || {}).dataset?.screen;

  /* ---------- Utilidades de formulário ---------- */
  function showMsg(el, msg, kind) {
    if (!el) return;
    el.textContent = msg || "";
    el.hidden = !msg;
    el.classList.toggle("is-info", kind === "info");
  }
  function busy(btn, on, label) {
    if (!btn) return;
    btn.disabled = on;
    if (label) btn.dataset.label = btn.dataset.label || btn.textContent;
    btn.textContent = on ? (label || "Aguarde…") : btn.dataset.label || btn.textContent;
  }
  const validEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);

  function parseBirth(str) {
    const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec((str || "").trim());
    if (!m) return { error: "Informe a data no formato DD/MM/AAAA." };
    const d = +m[1], mo = +m[2], y = +m[3];
    const dt = new Date(Date.UTC(y, mo - 1, d));
    if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d || y < 1900)
      return { error: "Essa data não existe." };
    const now = new Date();
    if (dt > now) return { error: "A data de nascimento está no futuro." };
    let age = now.getFullYear() - y;
    const had = now.getMonth() + 1 > mo || (now.getMonth() + 1 === mo && now.getDate() >= d);
    if (!had) age--;
    if (age < 18) return { error: "Este jogo é só para maiores de 18 anos." };
    return { iso: `${m[3]}-${m[2]}-${m[1]}` };
  }

  function maskDate(input) {
    input.addEventListener("input", () => {
      const v = input.value.replace(/\D/g, "").slice(0, 8);
      input.value = v.length > 4 ? `${v.slice(0, 2)}/${v.slice(2, 4)}/${v.slice(4)}` : v.length > 2 ? `${v.slice(0, 2)}/${v.slice(2)}` : v;
    });
  }

  function friendly(err) {
    const m = ((err && err.message) || "").toLowerCase();
    if (m.includes("invalid login")) return "E-mail ou senha incorretos.";
    if (m.includes("not confirmed")) return "Confirme seu e-mail antes de entrar. Verifique sua caixa de entrada.";
    if (m.includes("already registered")) return "Já existe uma conta com esse e-mail.";
    if (m.includes("database error saving")) return "Não foi possível criar a conta. Confira a data de nascimento.";
    if (m.includes("password should be")) return "A senha precisa ter pelo menos 8 caracteres.";
    if (m.includes("rate limit") || m.includes("too many")) return "Muitas tentativas. Aguarde alguns minutos e tente de novo.";
    if (m.includes("same password")) return "Escolha uma senha diferente da atual.";
    if (m.includes("failed to fetch") || m.includes("network")) return "Sem conexão. Verifique a internet e tente de novo.";
    return "Algo deu errado. Tente novamente.";
  }

  /* ---------- Sessão e perfil ---------- */
  async function loadProfile() {
    if (!session) { profile = null; avatarUrl = null; onboard = undefined; return; }
    const { data } = await client
      .from("profiles")
      .select("id, display_name, birth_date, terms_accepted_at, age_verified_at, gender, avatar_path, spouse_name, special_date, special_label, relationship")
      .eq("id", session.user.id)
      .maybeSingle();
    profile = data || null;
    avatarUrl = null;
    onboard = undefined;
    if (profile) {
      // O formulário inicial está pendente enquanto não existir uma resposta salva
      try {
        const o = await client.from("onboarding").select("answers, start_heat, strength, focus, cats, recommend, levels, completed_at").eq("user_id", session.user.id).maybeSingle();
        onboard = o.error ? undefined : o.data || null;
      } catch { onboard = undefined; /* sem conexão: não trava a pessoa */ }
    }
    if (profile && profile.avatar_path) {
      try {
        const r = await client.storage.from("avatars").createSignedUrl(profile.avatar_path, 86400);
        avatarUrl = r.data ? r.data.signedUrl : null;
      } catch { /* sem foto por enquanto */ }
    }
  }

  function needs() {
    if (!enabled) return null;
    if (!session) return "login";
    if (!profile) return null;
    if (!profile.birth_date || !profile.terms_accepted_at) { prefillComplete(); return "complete"; }
    if (onboard === null) return "onboarding";
    return null;
  }

  function renderHomeUser() {
    const el = $("#homeUser");
    if (!el) return;
    el.hidden = !enabled;
    el.textContent = "";
    if (!enabled) return;
    if (session) {
      const hi = document.createElement("span");
      hi.append("Olá, ");
      const b = document.createElement("b");
      b.textContent = (profile && profile.display_name) || session.user.email.split("@")[0];
      hi.appendChild(b);
      const out = document.createElement("button");
      out.type = "button";
      out.className = "au-link";
      out.textContent = "Sair";
      out.addEventListener("click", signOut);
      el.append(hi, out);
    } else {
      el.hidden = true; // quem não está logado entra pelo botão "Começar Jogo"
    }
  }

  async function signOut() {
    await client.auth.signOut();
    session = null; profile = null; avatarUrl = null; onboard = undefined; pending = null;
    clearContent();
    renderHomeUser();
    app().goTo("home");
  }

  // Quem tocou em Continuar nos planos sem conta: depois do cadastro volta ao pagamento
  const INTENT_KEY = "pad-checkout-intent";
  function checkoutIntent() {
    try {
      const v = JSON.parse(localStorage.getItem(INTENT_KEY) || "null");
      if (v && v.plan && Date.now() - v.t < 2 * 24 * 3600 * 1000) return v;
      localStorage.removeItem(INTENT_KEY);
    } catch { /* sem armazenamento */ }
    return null;
  }

  // Depois de entrar: completa o cadastro (se faltar) ou segue para o jogo
  function proceed() {
    const need = needs();
    if (need === "complete") { prefillComplete(); app().goTo("complete"); return; }
    if (need === "onboarding") { app().goTo("onboarding"); return; }
    const target = pending || sessionStorage.getItem("en_next") || (checkoutIntent() ? "planos" : "inicio");
    pending = null;
    sessionStorage.removeItem("en_next");
    app().goTo(target);
  }

  async function refresh(event) {
    await loadProfile();
    renderHomeUser();
    if (needs() === "complete") prefillComplete();
    const screen = activeScreen();
    if (event === "PASSWORD_RECOVERY") { app().goTo("newpass"); return; }
    if (!session) return;
    const returningFromOAuth = !!sessionStorage.getItem("en_next");
    if (["login", "signup"].includes(screen) || (returningFromOAuth && screen === "home")) proceed();
    else if (event === "INITIAL" && screen === "home") {
      const n = needs();
      if (!n) app().goTo(checkoutIntent() ? "planos" : "inicio"); // quem já está logado entra direto no app (ou volta ao pagamento)
      else if (n === "onboarding") app().goTo("onboarding"); // formulário inicial ainda pendente
    }
  }

  /* ---------- Conteúdo do jogo (vem do banco, só para quem tem idade verificada) ---------- */
  let contentLoaded = false;

  function clearContent() {
    contentLoaded = false;
    if (D) { D.cards.length = 0; D.positions.length = 0; }
  }

  // Converte uma linha do banco no formato de carta usado pelo jogo
  function rowToCard(r) {
    const card = { id: r.id, cat: r.cat, int: r.intensity, fmt: r.fmt, text: r.body };
    if (r.options) card.options = r.options;
    if (r.seconds) card.seconds = r.seconds;
    if (r.truth) { card.truth = r.truth; card.dare = r.dare; }
    if (r.dare_seconds) card.dareSeconds = r.dare_seconds;
    if (r.who) card.who = r.who;
    if (r.tags && r.tags.length) card.tags = r.tags;
    if (r.for_gender && r.for_gender !== "ambos") card.forGender = r.for_gender;
    if (r.art) card.art = r.art;
    return card;
  }

  async function loadContent(force) {
    if (!client || !session) return false;
    if (contentLoaded && !force) return true;
    const [c, p] = await Promise.all([
      client.from("cards").select("*").order("id"),
      client.from("positions").select("*").order("sort"),
    ]);
    if (c.error || p.error) throw new Error((c.error || p.error).message);
    D.cards.length = 0;
    (c.data || []).forEach((r) => D.cards.push(rowToCard(r)));
    D.positions.length = 0;
    (p.data || []).forEach((r) => D.positions.push({ name: r.name, int: r.intensity, image: r.image || "", desc: r.description || "" }));
    contentLoaded = true;
    return true;
  }

  /* ---------- Telas ---------- */
  function prefillComplete() {
    const name = $("#completeName");
    if (name && !name.value) {
      const meta = (session && session.user.user_metadata) || {};
      name.value = (profile && profile.display_name) || meta.full_name || meta.name || "";
    }
  }

  function bindPasswordToggles() {
    $$(".au-toggle").forEach((btn) => {
      btn.addEventListener("click", () => {
        const input = $("input", btn.parentElement);
        const show = input.type === "password";
        input.type = show ? "text" : "password";
        btn.textContent = show ? "Ocultar" : "Mostrar";
        btn.setAttribute("aria-pressed", show ? "true" : "false");
      });
    });
  }

  function renderHeroFans() {
    if (!D) return;
    const B = window.CARD_BACKS || {};
    const back = (v, cls) => `<div class="fan-card fan-back ${cls}">${B[v] || ""}</div>`;
    const html = back("eco", "fan-card--l") + back("eco", "fan-card--r") + back("rosa", "fan-card--c");
    const flakes = `<b class="pl-sp" style="left:45%;top:39%;--s:5px;--x:6px;--y:-73px;--t:5.7s;--d:3.8s"></b><b class="pl-sp" style="left:50%;top:27%;--s:6px;--x:-8px;--y:-72px;--t:5.8s;--d:2.9s"></b><b class="pl-sp" style="left:34%;top:31%;--s:6px;--x:-1px;--y:-73px;--t:8.0s;--d:0.9s"></b><b class="pl-sp" style="left:32%;top:27%;--s:6px;--x:4px;--y:-95px;--t:5.6s;--d:1.5s"></b><b class="pl-sp" style="left:75%;top:37%;--s:4px;--x:-1px;--y:-79px;--t:7.1s;--d:4.0s"></b><b class="pl-sp" style="left:75%;top:43%;--s:3px;--x:4px;--y:-106px;--t:7.4s;--d:2.6s"></b><b class="pl-sp" style="left:74%;top:28%;--s:6px;--x:-13px;--y:-109px;--t:6.1s;--d:4.8s"></b><b class="pl-sp" style="left:58%;top:60%;--s:5px;--x:4px;--y:-99px;--t:6.6s;--d:1.7s"></b><b class="pl-sp" style="left:27%;top:51%;--s:3px;--x:4px;--y:-89px;--t:7.1s;--d:6.1s"></b><b class="pl-sp" style="left:61%;top:56%;--s:6px;--x:-12px;--y:-77px;--t:7.0s;--d:1.2s"></b><b class="pl-sp" style="left:47%;top:39%;--s:5px;--x:-1px;--y:-72px;--t:8.4s;--d:0.5s"></b><b class="pl-sp" style="left:75%;top:60%;--s:4px;--x:8px;--y:-92px;--t:7.3s;--d:4.1s"></b><b class="pl-sp" style="left:62%;top:28%;--s:3px;--x:-6px;--y:-100px;--t:7.6s;--d:0.5s"></b><b class="pl-sp" style="left:93%;top:59%;--s:6px;--x:7px;--y:-98px;--t:6.4s;--d:2.7s"></b><b class="pl-sp" style="left:89%;top:64%;--s:3px;--x:0px;--y:-92px;--t:6.0s;--d:0.8s"></b><b class="pl-sp" style="left:11%;top:47%;--s:4px;--x:-10px;--y:-117px;--t:6.2s;--d:2.7s"></b>`;
    $$(".au-fan").forEach((el) => { el.innerHTML = html + (el.classList.contains("plans-fan") ? flakes : ""); });
  }

  async function onLogin(e) {
    e.preventDefault();
    const err = $("#loginError");
    showMsg(err, "");
    const email = $("#loginEmail").value.trim();
    const password = $("#loginPassword").value;
    if (!validEmail(email) || !password) return showMsg(err, "Preencha o e-mail e a senha.");
    const btn = $("#loginSubmit");
    busy(btn, true, "Entrando…");
    const { error } = await client.auth.signInWithPassword({ email, password });
    busy(btn, false);
    if (error) showMsg(err, friendly(error));
  }

  async function onForgot() {
    const err = $("#loginError");
    const email = $("#loginEmail").value.trim();
    if (!validEmail(email)) return showMsg(err, "Digite seu e-mail acima para receber o link de nova senha.");
    const { error } = await client.auth.resetPasswordForEmail(email, { redirectTo: redirectUrl() });
    if (error) showMsg(err, friendly(error));
    else showMsg(err, "Se existir uma conta com esse e-mail, enviamos o link para criar uma nova senha.", "info");
  }

  function readProfileFields(prefix) {
    const err = $(`#${prefix}Error`);
    const name = $(`#${prefix}Name`).value.trim();
    const birth = parseBirth($(`#${prefix}Birth`).value);
    if (name.length < 2) { showMsg(err, "Como quer ser chamado(a)? Escreva pelo menos 2 letras."); return null; }
    if (birth.error) { showMsg(err, birth.error); return null; }
    if (!$(`#${prefix}Age`).checked) { showMsg(err, "Confirme que você tem 18 anos ou mais."); return null; }
    if (!$(`#${prefix}Terms`).checked) { showMsg(err, "Aceite os Termos de Uso e a Política de Privacidade para continuar."); return null; }
    return { name, birth_date: birth.iso };
  }

  async function onSignup(e) {
    e.preventDefault();
    const err = $("#signupError");
    showMsg(err, "");
    const email = $("#signupEmail").value.trim();
    const password = $("#signupPassword").value;
    if (!validEmail(email)) return showMsg(err, "Digite um e-mail válido.");
    if (password.length < 8) return showMsg(err, "A senha precisa ter pelo menos 8 caracteres.");
    const f = readProfileFields("signup");
    if (!f) return;
    const btn = $("#signupSubmit");
    busy(btn, true, "Criando conta…");
    const { data, error } = await client.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: redirectUrl(),
        data: { display_name: f.name, birth_date: f.birth_date, terms_accepted: true },
      },
    });
    busy(btn, false);
    if (error) return showMsg(err, friendly(error));
    if (data.user && data.user.identities && data.user.identities.length === 0)
      return showMsg(err, "Já existe uma conta com esse e-mail. Tente entrar.");
    if (window.PADTrack) window.PADTrack.registration();
    if (!data.session) {
      $("#signupForm").hidden = true;
      $("#signupDoneEmail").textContent = email;
      { const n = $("#signupDoneIntent"); if (n) n.hidden = !checkoutIntent(); }
      $("#signupDone").hidden = false;
    }
  }

  async function onComplete(e) {
    e.preventDefault();
    const err = $("#completeError");
    showMsg(err, "");
    const f = readProfileFields("complete");
    if (!f) return;
    const btn = $("#completeSubmit");
    busy(btn, true, "Salvando…");
    const { error } = await client
      .from("profiles")
      .update({ display_name: f.name, birth_date: f.birth_date, terms_accepted_at: new Date().toISOString() })
      .eq("id", session.user.id);
    busy(btn, false);
    if (error) return showMsg(err, "Não foi possível salvar. Confira a data de nascimento.");
    if (window.PADTrack) window.PADTrack.registration(); // conta nova pelo Google
    await loadProfile();
    renderHomeUser();
    proceed();
  }

  async function onNewPass(e) {
    e.preventDefault();
    const err = $("#newpassError");
    showMsg(err, "");
    const password = $("#newpassPassword").value;
    if (password.length < 8) return showMsg(err, "A senha precisa ter pelo menos 8 caracteres.");
    const btn = $("#newpassSubmit");
    busy(btn, true, "Salvando…");
    const { error } = await client.auth.updateUser({ password });
    busy(btn, false);
    if (error) return showMsg(err, friendly(error));
    app().showToast("Senha atualizada.");
    proceed();
  }

  async function onGoogle() {
    sessionStorage.setItem("en_next", pending || "inicio");
    const { error } = await client.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: redirectUrl() },
    });
    if (error) {
      sessionStorage.removeItem("en_next");
      app().showToast("Não foi possível entrar com o Google agora.");
    }
  }

  /* ---------- Init ---------- */
  async function init() {
    renderHeroFans();
    bindPasswordToggles();
    $$("input[data-mask='date']").forEach(maskDate);
    $$("[data-soon]").forEach((b) => b.addEventListener("click", () => app().showToast(b.dataset.soon)));

    if (!client) { renderHomeUser(); return; }

    $("#loginForm").addEventListener("submit", onLogin);
    $("#signupForm").addEventListener("submit", onSignup);
    $("#completeForm").addEventListener("submit", onComplete);
    $("#newpassForm").addEventListener("submit", onNewPass);
    $("#newpassBack").addEventListener("click", async () => { await client.auth.signOut(); renderHomeUser(); app().goTo("login"); });
    $("#forgotBtn").addEventListener("click", onForgot);
    $$("[data-auth='google']").forEach((b) => b.addEventListener("click", onGoogle));
    $("#completeLogout").addEventListener("click", signOut);


    // Importante: não chamar o Supabase dentro do callback (evita travar). Usa setTimeout.
    client.auth.onAuthStateChange((event, s) => {
      session = s;
      setTimeout(() => refresh(event), 0);
    });
    const { data } = await client.auth.getSession();
    session = data.session;
    await refresh("INITIAL");
  }

  /* ---------- Dia jogado (sequência) e plano ---------- */
  let playedKey = null;
  const spToday = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());

  async function registerPlay() {
    if (!client || !session) return null;
    const day = `${session.user.id}:${spToday()}`; // por conta, para não pular quem entra depois de outra conta
    if (playedKey === day) return null;
    playedKey = day;
    // O servidor dá as moedas do dia por entrar (a ofensiva só conta quando jogam)
    try {
      const { data, error } = await client.rpc("register_day");
      if (error) throw error;
      return data;
    } catch { playedKey = null; /* tenta de novo na próxima vez */ return null; }
  }

  /* ---------- Pontos, moedas, termômetro (tudo calculado no servidor) ---------- */
  async function rpc(name) {
    if (!client || !session) return null;
    try {
      const { data, error } = await client.rpc(name);
      return error ? null : data;
    } catch { return null; }
  }
  const getGame = () => rpc("game_state");
  const completeQuick = () => rpc("complete_quick");
  const completeGame = () => rpc("complete_game");
  const completeSecret = () => rpc("complete_secret");
  const buyFreeze = () => rpc("buy_freeze");
  async function getSecret() {
    const r = await rpc("get_secret_card");
    return r && r.ok ? { card: rowToCard(r.card), done: !!r.done } : r;
  }
  async function peekCard() {
    const r = await rpc("peek_card");
    return r && r.ok ? { ...r, card: rowToCard(r.card) } : r;
  }
  async function getStreak() {
    if (!client || !session) return null;
    const { data, error } = await client.rpc("my_streak");
    return error ? null : data;
  }

  async function getMonth(firstDay) {
    if (!client || !session) return null;
    const { data, error } = await client.rpc("my_month", { p_month: firstDay });
    return error ? null : data;
  }

  async function getPlan() {
    if (!client || !session) return { premium: false };
    const [{ data }, couple] = await Promise.all([
      client.from("subscriptions").select("status, current_period_start, current_period_end, cancel_at_period_end").eq("user_id", session.user.id).maybeSingle(),
      coupleStatus(),
    ]);
    const ok = data && ["active", "trialing"].includes(data.status) && (!data.current_period_end || new Date(data.current_period_end) > new Date());
    // Plano do casal: o Premium do par ligado vale para os dois
    const viaPartner = !ok && !!(couple && couple.status === "ligado" && couple.partner_pays);
    return { premium: !!ok || viaPartner, own: !!ok, viaPartner, couple, status: data ? data.status : null, until: data ? data.current_period_end : null, cancels: !!(data && data.cancel_at_period_end), start: data ? data.current_period_start : null };
  }

  /* ---------- Casal ligado (uma assinatura libera os dois) ---------- */
  const COUPLE_TOKEN = "pad-couple-token";
  async function coupleStatus() {
    if (!client || !session) return { status: "nenhum" };
    const { data, error } = await client.rpc("couple_status");
    return error || !data ? { status: "nenhum" } : data;
  }
  async function coupleInvite() {
    if (!client || !session) return { ok: false, reason: "auth" };
    const { data, error } = await client.rpc("couple_invite");
    return error || !data ? { ok: false, reason: "erro" } : data;
  }
  async function coupleInfo(token) {
    if (!client) return { ok: false, reason: "erro" };
    const { data, error } = await client.rpc("couple_invite_info", { p_token: token });
    return error || !data ? { ok: false, reason: "erro" } : data;
  }
  async function coupleAccept(token) {
    if (!client || !session) return { ok: false, reason: "auth" };
    const { data, error } = await client.rpc("couple_accept", { p_token: token });
    return error || !data ? { ok: false, reason: "erro" } : data;
  }
  async function coupleUnlink() {
    if (!client || !session) return { ok: false, reason: "auth" };
    const { data, error } = await client.rpc("couple_unlink");
    return error || !data ? { ok: false, reason: "erro" } : data;
  }
  const pendingCoupleToken = {
    get() { try { return localStorage.getItem(COUPLE_TOKEN) || ""; } catch { return ""; } },
    set(t) { try { if (t) localStorage.setItem(COUPLE_TOKEN, t); else localStorage.removeItem(COUPLE_TOKEN); } catch { /* ignore */ } },
  };

  // Salva o nome e o gênero ("h", "m" ou "" para não informar)
  async function saveProfile({ name, gender, spouse, specialDate, specialLabel, relationship }) {
    const rel = ["namoro", "noivado", "casamento", "nao"].includes(relationship) ? relationship : null;
    const g = gender === "h" || gender === "m" ? gender : null;
    const sp = String(spouse || "").trim().slice(0, 16) || null;
    // Data especial do casal: precisa vir com o tipo (namoro, noivado, casamento ou outra)
    const okLabel = ["namoro", "noivado", "casamento", "outro"].includes(specialLabel);
    const okDate = /^\d{4}-\d{2}-\d{2}$/.test(specialDate || "");
    const sd = okDate && okLabel ? specialDate : null;
    const sl = sd ? specialLabel : null;
    const { error } = await client.from("profiles").update({ display_name: name, gender: g, spouse_name: sp, special_date: sd, special_label: sl, relationship: rel }).eq("id", session.user.id);
    if (!error) { await loadProfile(); renderHomeUser(); }
    return !error;
  }

  // A conta tem senha própria? (quem entrou só com o Google ainda não tem uma e pode criar)
  function hasPassword() {
    const ids = session && session.user && session.user.identities;
    return Array.isArray(ids) ? ids.some((i) => i.provider === "email") : true;
  }

  // Altera a senha de quem está logado. Antes, confere a senha atual (quando a conta tem uma).
  async function changePassword(current, next) {
    if (!client || !session) return { ok: false, error: "auth" };
    try {
      if (hasPassword()) {
        const chk = await client.auth.signInWithPassword({ email: session.user.email, password: current });
        if (chk.error) {
          const m = String(chk.error.message || "").toLowerCase();
          return { ok: false, error: m.includes("invalid login") ? "wrong_current" : m.includes("rate limit") || m.includes("too many") ? "rate" : m.includes("failed to fetch") || m.includes("network") ? "network" : "unknown" };
        }
      }
      const { error } = await client.auth.updateUser({ password: next });
      if (error) {
        const m = String(error.message || "").toLowerCase();
        if (m.includes("same password")) return { ok: false, error: "same" };
        if (m.includes("password should be") || m.includes("weak") || m.includes("at least")) return { ok: false, error: "weak" };
        if (m.includes("reauth") || m.includes("recent login") || m.includes("nonce")) return { ok: false, error: "reauth" };
        if (m.includes("rate limit") || m.includes("too many")) return { ok: false, error: "rate" };
        if (m.includes("failed to fetch") || m.includes("network")) return { ok: false, error: "network" };
        return { ok: false, error: "unknown" };
      }
      return { ok: true };
    } catch { return { ok: false, error: "network" }; }
  }

  // Recorta no centro, reduz para 512 px e salva em JPEG (isso também apaga dados de localização da foto)
  function toAvatarBlob(file) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = () => {
        URL.revokeObjectURL(url);
        const size = 512;
        const c = document.createElement("canvas");
        c.width = c.height = size;
        const side = Math.min(img.width, img.height);
        c.getContext("2d").drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, size, size);
        c.toBlob((b) => (b ? resolve(b) : reject(new Error("blob"))), "image/jpeg", 0.85);
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("img")); };
      img.src = url;
    });
  }

  // Envia uma foto já recortada (JPEG quadrado) para a pasta privada da pessoa
  async function uploadAvatarBlob(blob) {
    if (!client || !session || !blob || blob.size > 1024 * 1024) return false;
    try {
      const path = `${session.user.id}/avatar.jpg`;
      const up = await client.storage.from("avatars").upload(path, blob, { contentType: "image/jpeg", upsert: true });
      if (up.error) return false;
      const { error } = await client.from("profiles").update({ avatar_path: path }).eq("id", session.user.id);
      if (error) return false;
      await loadProfile();
      return true;
    } catch { return false; }
  }

  async function uploadAvatar(file) {
    if (!file || !/^image\/(jpeg|png|webp)$/.test(file.type) || file.size > 10 * 1024 * 1024) return false;
    try { return await uploadAvatarBlob(await toAvatarBlob(file)); } catch { return false; }
  }

  async function removeAvatar() {
    if (!client || !session || !profile || !profile.avatar_path) return true;
    try {
      const rm = await client.storage.from("avatars").remove([profile.avatar_path]);
      if (rm.error) return false;
      const { error } = await client.from("profiles").update({ avatar_path: null }).eq("id", session.user.id);
      if (error) return false;
      await loadProfile();
      return true;
    } catch { return false; }
  }

  // Envia as respostas do formulário inicial; o servidor valida, calcula o termômetro inicial e salva
  async function submitOnboarding(answers) {
    if (!client || !session) return null;
    try {
      const { data, error } = await client.rpc("submit_onboarding", { a: answers });
      if (error || !data || !data.ok) return data && data.reason ? data : null;
      await loadProfile(); // traz de volta a linha salva (onboard deixa de ser "pendente")
      return data;
    } catch { return null; }
  }

  async function saveName(name) {
    const { error } = await client.from("profiles").update({ display_name: name }).eq("id", session.user.id);
    if (!error) { await loadProfile(); renderHomeUser(); }
    return !error;
  }

  // Pagamento (Stripe): o servidor decide o preço e devolve o endereço da Stripe
  async function callBilling(fn, body) {
    if (!client || !session) return { ok: false, error: "unauthorized" };
    const { data, error } = await client.functions.invoke(fn, body ? { body } : undefined);
    if (error) {
      let code = null;
      try { code = (await error.context.json()).error; } catch { /* ignore */ }
      return { ok: false, error: code || "failed" };
    }
    return data && data.url ? { ok: true, url: data.url } : { ok: false, error: "failed" };
  }
  const startCheckout = (plan) => callBilling("create-checkout", { plan });
  const openPortal = () => callBilling("customer-portal");
  async function cancelSubscription(body) {
    if (!client || !session) return { ok: false, error: "unauthorized" };
    const { data, error } = await client.functions.invoke("cancel-subscription", { body: body || {} });
    return error || !data || !data.ok ? { ok: false, error: "failed" } : { ok: true };
  }
  async function requestRefund(body) {
    if (!client || !session) return { ok: false, error: "unauthorized" };
    const { data, error } = await client.functions.invoke("request-refund", { body: body || {} });
    if (error) {
      let code = null;
      try { code = (await error.context.json()).error; } catch { /* ignore */ }
      return { ok: false, error: code || "failed" };
    }
    return data && data.ok ? { ok: true } : { ok: false, error: "failed" };
  }
  async function getBillingEvents() {
    if (!client || !session) return [];
    const { data, error } = await client.from("billing_events").select("kind, plan, amount_cents, currency, reference, created_at").order("created_at", { ascending: false }).limit(30);
    return error || !data ? [] : data;
  }
  async function foundersLeft() {
    if (!client) return null;
    const { data, error } = await client.rpc("founders_left");
    return error ? null : data;
  }

  async function deleteAccount(body) {
    const { error } = await client.functions.invoke("delete-account", { body: body || {} });
    if (error) return false;
    await client.auth.signOut();
    session = null; profile = null; pending = null;
    clearContent();
    renderHomeUser();
    return true;
  }

  async function sendFeedback({ rating, kind, message }) {
    if (!client || !session) return { ok: false, reason: "auth" };
    try {
      const { data, error } = await client.rpc("send_feedback", { p_rating: rating || null, p_kind: kind, p_message: message || "" });
      if (error) return { ok: false, reason: "error" };
      return data && data.ok ? { ok: true } : { ok: false, reason: (data && data.reason) || "error" };
    } catch (e) { return { ok: false, reason: "error" }; }
  }

  /* ---------- Nossas cartas: cartas criadas pelo casal (ficam na conta) ---------- */
  async function listMyCards() {
    if (!client || !session) return { ok: false, reason: "auth", cards: [] };
    const { data, error } = await client.from("user_cards").select("id, fmt, body, options, seconds, truth, dare, dare_seconds, for_gender, created_at").order("created_at", { ascending: true });
    if (error) return { ok: false, reason: "error", cards: [] };
    return { ok: true, cards: data || [] };
  }
  async function saveMyCard(row, id) {
    if (!client || !session) return { ok: false, reason: "auth" };
    const q = id ? client.from("user_cards").update(row).eq("id", id) : client.from("user_cards").insert(row);
    const { error } = await q;
    if (error) return { ok: false, reason: /limite_gratuito/.test(error.message || "") ? "limit" : "error" };
    return { ok: true };
  }
  async function deleteMyCard(id) {
    if (!client || !session) return { ok: false, reason: "auth" };
    const { error } = await client.from("user_cards").delete().eq("id", id);
    return error ? { ok: false, reason: "error" } : { ok: true };
  }


  /* ---------- Nosso encontro ---------- */
  const DATE_ERR = ["limite_gratuito", "premium_surpresa", "premium_roteiro", "premium_album", "limite_paradas"];
  const dateReason = (error) => DATE_ERR.find((k) => new RegExp(k).test((error && error.message) || "")) || "error";
  async function listDates() {
    if (!client || !session) return { ok: false, reason: "auth", dates: [] };
    const { data, error } = await client.from("couple_dates")
      .select("id, title, day, surprise, share_token, share_mode, suggest_cards, template, status, rating, memory, memory_photos, finished_at, created_at, date_stops(id, pos, kind, name, address, at_time, note, photo_path, revealed, created_at)")
      .order("created_at", { ascending: false });
    if (error) return { ok: false, reason: "error", dates: [] };
    (data || []).forEach((d) => { d.stops = (d.date_stops || []).sort((a, b) => a.pos - b.pos || String(a.created_at).localeCompare(String(b.created_at))); delete d.date_stops; });
    return { ok: true, dates: data || [] };
  }
  async function saveDate(row, id) {
    if (!client || !session) return { ok: false, reason: "auth" };
    const q = id ? client.from("couple_dates").update(row).eq("id", id).select("id").single() : client.from("couple_dates").insert(row).select("id").single();
    const { data, error } = await q;
    if (error) return { ok: false, reason: dateReason(error) };
    return { ok: true, id: data.id };
  }
  async function deleteDate(id) {
    if (!client || !session) return { ok: false, reason: "auth" };
    const { error } = await client.from("couple_dates").delete().eq("id", id);
    return error ? { ok: false, reason: "error" } : { ok: true };
  }
  async function saveStop(row, id) {
    if (!client || !session) return { ok: false, reason: "auth" };
    const q = id ? client.from("date_stops").update(row).eq("id", id) : client.from("date_stops").insert(row);
    const { error } = await q;
    return error ? { ok: false, reason: dateReason(error) } : { ok: true };
  }
  async function deleteStop(id) {
    if (!client || !session) return { ok: false, reason: "auth" };
    const { error } = await client.from("date_stops").delete().eq("id", id);
    return error ? { ok: false, reason: "error" } : { ok: true };
  }
  // Foto do lugar: reduz para no máximo 1200 px em JPEG (isso também apaga a localização da foto)
  function toPhotoBlob(file, max) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = () => {
        URL.revokeObjectURL(url);
        const k = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement("canvas");
        c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        c.toBlob((b) => (b ? resolve(b) : reject(new Error("blob"))), "image/jpeg", 0.82);
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("img")); };
      img.src = url;
    });
  }
  async function uploadDatePhoto(file) {
    if (!client || !session || !file || !/^image\//.test(file.type) || file.size > 15 * 1024 * 1024) return null;
    try {
      let blob = await toPhotoBlob(file, 1200);
      if (blob.size > 1000 * 1024) blob = await toPhotoBlob(file, 900);
      const rid = (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2));
      const path = `${session.user.id}/${rid}.jpg`;
      const up = await client.storage.from("date-photos").upload(path, blob, { contentType: "image/jpeg" });
      return up.error ? null : path;
    } catch { return null; }
  }
  async function removeDatePhotos(paths) {
    const list = (paths || []).filter(Boolean);
    if (!client || !session || !list.length) return true;
    try { const r = await client.storage.from("date-photos").remove(list); return !r.error; } catch { return false; }
  }
  function datePhotoUrl(path) {
    if (!client || !path) return "";
    return client.storage.from("date-photos").getPublicUrl(path).data.publicUrl;
  }
  async function finishDate(id, rating, memory) {
    if (!client || !session) return { ok: false, reason: "auth" };
    const { data, error } = await client.rpc("finish_date", { p_id: id, p_rating: rating || null, p_memory: memory || "" });
    if (error || !data) return { ok: false, reason: "error" };
    return data;
  }
  async function getSharedDate(token) {
    if (!client) return { ok: false, reason: "error" };
    const { data, error } = await client.rpc("get_shared_date", { p_token: token });
    if (error) return { ok: false, reason: "error" };
    if (!data) return { ok: false, reason: "not_found" };
    return { ok: true, date: data };
  }
  async function sharedSaveStop(token, stop) {
    if (!client) return { ok: false, reason: "error" };
    const { data, error } = await client.rpc("shared_save_stop", { p_token: token, p_stop: stop });
    return error || !data ? { ok: false, reason: "error" } : data;
  }
  async function sharedDeleteStop(token, id) {
    if (!client) return { ok: false, reason: "error" };
    const { data, error } = await client.rpc("shared_delete_stop", { p_token: token, p_id: id });
    return error || !data ? { ok: false, reason: "error" } : data;
  }
  window.EntreNosAuth = {
    listMyCards, saveMyCard, deleteMyCard,
    listDates, saveDate, deleteDate, saveStop, deleteStop, uploadDatePhoto, removeDatePhotos, datePhotoUrl, finishDate, getSharedDate, sharedSaveStop, sharedDeleteStop,
    ready: () => !!client,
    sendFeedback, submitOnboarding, getOnboarding: () => onboard, proceed, changePassword, hasPassword, registerPlay, getStreak, getMonth, getPlan, coupleStatus, coupleInvite, coupleInfo, coupleAccept, coupleUnlink, pendingCoupleToken, startCheckout, openPortal, cancelSubscription, requestRefund, getBillingEvents, foundersLeft, getGame, completeQuick, completeGame, getSecret, completeSecret, peekCard, buyFreeze, saveName, saveProfile, uploadAvatar, uploadAvatarBlob, removeAvatar, deleteAccount,
    getAvatarUrl: () => avatarUrl,
    getSession: () => session,
    getProfile: () => profile,
    enabled,
    needs,
    setPending: (t) => { pending = t; },
    checkoutIntent,
    setCheckoutIntent: (plan) => { try { if (plan) localStorage.setItem(INTENT_KEY, JSON.stringify({ plan, t: Date.now() })); else localStorage.removeItem(INTENT_KEY); } catch { /* ignore */ } },
    loadContent,
    signOut,
  };

  document.addEventListener("DOMContentLoaded", init);
})();
