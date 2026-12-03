/* ============================================================
   PONTO A DOIS — PREFERÊNCIAS (neste aparelho)
   Tema (escuro/claro), tamanho do texto, modo conforto e
   categorias escondidas. Ficam salvas no próprio aparelho.
   ============================================================ */
(function () {
  const KEY = "pad-prefs";
  const D = window.EntreNosData;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const APP_SCREENS = ["inicio", "streak", "plano", "planos", "perfil", "profile", "prefs", "roleta"];
  const SND_IDS = ["carta", "roleta", "bau", "conexao", "bloqueio"];
  const defaults = { theme: "dark", fs: "md", comfort: false, hidden: [], sound: true, vol: 100, vols: {} };

  let prefs = (function () {
    try { return Object.assign({}, defaults, JSON.parse(localStorage.getItem(KEY) || "{}")); } catch { return Object.assign({}, defaults); }
  })();
  if (!Array.isArray(prefs.hidden)) prefs.hidden = [];
  if (!prefs.vols || typeof prefs.vols !== "object") prefs.vols = {};
  const clamp = (n) => Math.max(0, Math.min(100, Math.round(Number(n)))) || 0;
  // volume de um som (0 a 1) = geral x o do próprio som
  const vol = (id) => (clamp(prefs.vol == null ? 100 : prefs.vol) / 100) * (clamp(prefs.vols[id] == null ? 100 : prefs.vols[id]) / 100);

  function save() { try { localStorage.setItem(KEY, JSON.stringify(prefs)); } catch { /* ignore */ } }

  function apply() {
    const r = document.documentElement;
    // O tema claro vale só nas telas do app; abertura, login e jogo ficam escuros
    const scr = document.body ? document.body.dataset.screen : "";
    if (prefs.theme === "light" && APP_SCREENS.includes(scr)) r.dataset.theme = "light"; else delete r.dataset.theme;
    if (prefs.fs === "lg" || prefs.fs === "xl") r.dataset.fs = prefs.fs; else delete r.dataset.fs;
    const meta = $('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", prefs.theme === "light" ? "#fff7ff" : "#160713");
  }

  function set(patch) {
    Object.assign(prefs, patch);
    save(); apply(); render();
    document.dispatchEvent(new CustomEvent("pad-prefs-change", { detail: prefs }));
  }

  const hidden = (id) => prefs.hidden.includes(id);

  function render() {
    $$("#segTheme button").forEach((b) => b.setAttribute("aria-checked", String(b.dataset.v === prefs.theme)));
    $$("#segSize button").forEach((b) => b.setAttribute("aria-checked", String(b.dataset.v === prefs.fs)));
    const sw = $("#swComfort"); if (sw) sw.checked = !!prefs.comfort;
    const snd = $("#swSound"); if (snd) snd.checked = prefs.sound !== false;
    const volBox = $("#volBox"); if (volBox) volBox.classList.toggle("is-off", prefs.sound === false);
    const setR = (el, v) => { if (!el) return; el.value = v; el.style.setProperty("--p", v + "%"); el.disabled = prefs.sound === false; const o = el.parentElement.querySelector("output"); if (o) o.textContent = v + "%"; };
    setR($("#volMaster"), clamp(prefs.vol == null ? 100 : prefs.vol));
    SND_IDS.forEach((id) => setR($('[data-vol="' + id + '"]'), clamp(prefs.vols[id] == null ? 100 : prefs.vols[id])));
    const box = $("#prefCats");
    if (box) {
      box.innerHTML = "";
      D.categories.forEach((c) => {
        const lab = document.createElement("label");
        lab.className = "sw-row sw-row--cat";
        lab.innerHTML = `<span class="sw-ico">${c.icon}</span><span class="sw-txt"><b>${c.name}</b></span><input type="checkbox" class="sw" role="switch" ${hidden(c.id) ? "" : "checked"} aria-label="Mostrar ${c.name}">`;
        $("input", lab).addEventListener("change", (e) => {
          const list = prefs.hidden.filter((x) => x !== c.id);
          if (!e.target.checked) list.push(c.id);
          // sempre fica ao menos uma categoria visível
          if (D.categories.every((x) => list.includes(x.id))) { e.target.checked = true; toast("Deixe ao menos uma categoria visível."); return; }
          set({ hidden: list });
        });
        box.appendChild(lab);
      });
    }
  }

  function toast(msg) { const A = window.EntreNosApp; if (A && A.showToast) A.showToast(msg); }

  document.addEventListener("DOMContentLoaded", () => {
    $$("#segTheme button").forEach((b) => b.addEventListener("click", () => set({ theme: b.dataset.v })));
    $$("#segSize button").forEach((b) => b.addEventListener("click", () => set({ fs: b.dataset.v })));
    const sw = $("#swComfort"); if (sw) sw.addEventListener("change", () => set({ comfort: sw.checked }));
    const snd = $("#swSound"); if (snd) snd.addEventListener("change", () => set({ sound: snd.checked }));
    // Volumes: mexe ao arrastar; ao soltar, toca o som para a pessoa ouvir como ficou
    const preview = (id) => { const S = window.EntreNosSfx; if (S) S.play(id); };
    const live = (el) => { el.style.setProperty("--p", el.value + "%"); const o = el.parentElement.querySelector("output"); if (o) o.textContent = el.value + "%"; };
    const vm = $("#volMaster");
    if (vm) {
      vm.addEventListener("input", () => { live(vm); prefs.vol = clamp(vm.value); save(); });
      vm.addEventListener("change", () => { set({ vol: clamp(vm.value) }); preview("conexao"); });
    }
    $$("[data-vol]").forEach((el) => {
      const id = el.dataset.vol;
      el.addEventListener("input", () => { live(el); prefs.vols[id] = clamp(el.value); save(); });
      el.addEventListener("change", () => { set({ vols: Object.assign({}, prefs.vols, { [id]: clamp(el.value) }) }); preview(id); });
    });
    const rs = $("#volReset"); if (rs) rs.addEventListener("click", () => { set({ vol: 100, vols: {} }); preview("conexao"); });
    new MutationObserver(apply).observe(document.body, { attributes: true, attributeFilter: ["data-screen"] });
    render();
  });

  apply();
  window.EntreNosPrefs = { get: () => prefs, set, hidden, comfort: () => !!prefs.comfort, sound: () => prefs.sound !== false, vol };
})();
