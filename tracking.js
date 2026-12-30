/* ============================================================
   PONTO A DOIS — MEDIÇÃO (Vercel Web Analytics e Pixel da Meta)

   Vercel Web Analytics: contagem de visitas sem cookies. Só manda
   o endereço da página, sem nenhum parâmetro da URL.

   Pixel da Meta: só liga depois que a pessoa aceita no aviso.
   - Sem coleta automática (cliques, textos da página) e sem
     correspondência avançada (nenhum e-mail, nome ou telefone).
   - Nunca manda cartas, categorias, níveis, respostas, nomes do
     casal ou códigos da URL (login, encontro, pagamento).
   - Eventos: PageView, ViewContent (abriu os planos),
     CompleteRegistration (criou a conta), InitiateCheckout (foi
     para a Stripe) e Purchase (pagamento confirmado pelo servidor,
     valor real em BRL, uma vez só por compra).
   ============================================================ */
(() => {
  "use strict";

  const CFG = window.EntreNosConfig || {};
  const PIXEL_ID = String(CFG.metaPixelId || "").replace(/\D/g, "");
  const KEY = "pad-consent-ads"; // "sim" | "nao"
  const MARK = "pad-fb-checkout"; // ida para a Stripe (para confirmar a compra depois)
  const SENT = "pad-fb-sent"; // compras e cadastro já contados neste aparelho
  // Parâmetros de anúncio que a própria Meta usa para atribuir o clique. Todo o resto fica de fora.
  const AD_PARAMS = /^(fbclid|utm_(source|medium|campaign|content|term))$/;

  const ls = {
    get(k) { try { return localStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch { /* ignore */ } },
    del(k) { try { localStorage.removeItem(k); } catch { /* ignore */ } },
  };
  const sentList = () => { try { return JSON.parse(ls.get(SENT) || "[]"); } catch { return []; } };
  const wasSent = (id) => sentList().includes(id);
  const markSent = (id) => { const l = sentList().filter((x) => x !== id); l.push(id); ls.set(SENT, JSON.stringify(l.slice(-30))); };

  // Link de encontro compartilhado: quem abre é outra pessoa. Nada de medição de anúncio nem aviso.
  const isSharedDate = (() => { try { return new URLSearchParams(location.search).has("encontro"); } catch { return false; } })();

  /* ---------- Vercel Web Analytics (sem cookies, sem parâmetros) ---------- */
  window.va = window.va || function () { (window.vaq = window.vaq || []).push(arguments); };
  window.va("beforeSend", (event) => {
    try { const u = new URL(event.url); return { ...event, url: u.origin + u.pathname }; } catch { return null; }
  });
  if (!/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) {
    const s = document.createElement("script");
    s.defer = true;
    s.src = "/_vercel/insights/script.js";
    document.head.appendChild(s);
  }

  /* ---------- Pixel da Meta ---------- */
  let ready = false;
  const queue = [];
  const consent = () => ls.get(KEY);
  const enabled = () => !!PIXEL_ID && consent() === "sim" && !isSharedDate;

  // A URL só pode ter os parâmetros de anúncio quando o pixel liga (nada de login, encontro ou pagamento)
  function urlIsSafe() {
    const qs = new URLSearchParams(location.search);
    for (const k of qs.keys()) if (!AD_PARAMS.test(k)) return false;
    const h = location.hash;
    return !h || /^#[A-Za-z][\w-]*$/.test(h); // âncoras da página, como #lpxHow, podem
  }
  const stripAdParams = () => { try { history.replaceState(history.state, "", location.pathname + location.hash); } catch { /* ignore */ } };

  const undecided = []; // eventos desta visita antes da escolha: vão só se a pessoa aceitar
  function fire(type, name, data, eventId) {
    if (PIXEL_ID && !isSharedDate && !consent()) { undecided.push([type, name, data, eventId]); return; }
    if (!enabled()) return;
    if (!ready) { queue.push([type, name, data, eventId]); return; }
    const opts = eventId ? { eventID: eventId } : undefined;
    if (data) window.fbq(type, name, data, opts); else window.fbq(type, name, {}, opts);
  }

  function boot() {
    if (ready || !enabled()) return;
    // Espera o login e o pagamento limparem a URL; se não limpar, não liga nesta visita
    let tries = 0;
    const wait = () => {
      if (!urlIsSafe()) { if (++tries < 40) setTimeout(wait, 250); return; }
      /* eslint-disable */
      !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version="2.0";n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,"script","https://connect.facebook.net/en_US/fbevents.js");
      /* eslint-enable */
      window.fbq.disablePushState = true; // o app troca de tela sem mudar a URL: nada de PageView extra
      window.fbq("set", "autoConfig", false, PIXEL_ID); // sem coleta automática de cliques e textos da página
      window.fbq("init", PIXEL_ID); // sem dados de correspondência avançada
      window.fbq("track", "PageView");
      ready = true;
      queue.splice(0).forEach((a) => fire(...a));
      // Tira o fbclid e os utm do endereço só depois que o pixel da Meta carregou e leu o clique do anúncio
      let n = 0;
      const later = () => { if (window.fbq && window.fbq.instance) setTimeout(stripAdParams, 800); else if (++n < 40) setTimeout(later, 250); else stripAdParams(); };
      later();
    };
    wait();
  }

  /* ---------- Aviso de consentimento ---------- */
  function banner() {
    let el = document.getElementById("consentBar");
    if (el) return el;
    el = document.createElement("div");
    el.id = "consentBar";
    el.className = "consent-bar";
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-live", "polite");
    el.setAttribute("aria-label", "Cookies de anúncios");
    el.innerHTML = `<p><b>Cookies de anúncios</b> Com a sua permissão, usamos o pixel da Meta para saber se os nossos anúncios trazem visitas e assinaturas. As suas cartas, respostas e nomes nunca são enviados. <a href="privacidade.html#medicao" target="_blank" rel="noopener">Saiba mais</a></p><div class="consent-btns"><button type="button" class="btn btn--ghost" data-consent="nao">Recusar</button><button type="button" class="btn btn--primary" data-consent="sim">Aceitar</button></div>`;
    el.addEventListener("click", (e) => {
      const b = e.target.closest("[data-consent]");
      if (!b) return;
      choose(b.dataset.consent);
    });
    document.body.appendChild(el);
    return el;
  }
  function showBanner() { if (isSharedDate) return; const el = banner(); el.hidden = false; document.body.classList.add("has-consent"); }
  function hideBanner() { const el = document.getElementById("consentBar"); if (el) el.hidden = true; document.body.classList.remove("has-consent"); }
  function choose(v) {
    const before = consent();
    ls.set(KEY, v === "sim" ? "sim" : "nao");
    hideBanner();
    const held = undecided.splice(0);
    if (v === "sim") { boot(); held.forEach((a) => fire(...a)); }
    else if (before === "sim") location.reload(); // tirou a permissão: recarrega sem o pixel
  }

  /* ---------- Eventos que o app chama ---------- */
  const PRICES = { mensal: 19.9, anual: 119.9, fundadores: 69.9 };
  window.PADTrack = {
    reopen: showBanner,
    viewPlans() { fire("track", "ViewContent"); },
    registration() {
      if (wasSent("reg")) return;
      markSent("reg");
      fire("track", "CompleteRegistration");
    },
    initiateCheckout(plan, foundersOpen) {
      const key = plan === "anual" && foundersOpen ? "fundadores" : plan;
      const value = PRICES[key] || PRICES.anual;
      ls.set(MARK, JSON.stringify({ t: Date.now(), value }));
      fire("track", "InitiateCheckout", { value, currency: "BRL" });
    },
    // Só conta a compra confirmada pelo servidor (aviso da Stripe), uma vez por pagamento
    async confirmPurchase() {
      let m = null;
      try { m = JSON.parse(ls.get(MARK) || "null"); } catch { /* ignore */ }
      if (!m || Date.now() - m.t > 2 * 24 * 3600 * 1000) { ls.del(MARK); return; }
      const A = window.EntreNosAuth;
      if (!A || !A.getBillingEvents) return;
      const ev = (await A.getBillingEvents()).find((e) => e.kind === "purchase" && new Date(e.created_at).getTime() >= m.t - 10 * 60 * 1000);
      if (!ev) return; // ainda não chegou: tenta de novo na próxima vez
      const id = "purchase-" + (ev.reference || ev.created_at);
      ls.del(MARK);
      if (wasSent(id)) return;
      markSent(id);
      fire("track", "Purchase", { value: Math.round(ev.amount_cents) / 100, currency: String(ev.currency || "brl").toUpperCase() }, id); // a moeda em que foi pago (BRL)
    },
  };

  document.addEventListener("DOMContentLoaded", () => {
    document.querySelectorAll("[data-consent-open]").forEach((b) => {
      if (!PIXEL_ID) { b.hidden = true; return; } // sem pixel, não há o que escolher
      b.addEventListener("click", (e) => { e.preventDefault(); showBanner(); });
    });
    if (!PIXEL_ID || isSharedDate) return; // sem pixel configurado: nada de aviso
    const c = consent();
    if (c === "sim") boot();
    else if (c !== "nao") showBanner();
  });
})();
