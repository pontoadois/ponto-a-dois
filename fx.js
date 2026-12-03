/* ============================================================
   PONTO A DOIS — CELEBRAÇÃO (corações subindo + toque suave)
   Respeita "reduzir movimento" (sem corações). O som da conexão
   concluída vem do sfx.js e segue as opções de som das Preferências.
   ============================================================ */
(function () {
  const reduce = () => window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 2.7 5 6 5c2 0 3.4 1.1 4.2 2.5L12 10l1.8-2.5C14.6 6.1 16 5 18 5c3.3 0 5.1 3.4 3.6 6.8C19.5 16.4 12 21 12 21z" fill="currentColor"/></svg>';

  function chime() { if (window.EntreNosSfx) window.EntreNosSfx.play("conexao"); }

  function hearts(n) {
    if (reduce()) return;
    const box = document.createElement("div");
    box.className = "fx-burst";
    box.setAttribute("aria-hidden", "true");
    for (let i = 0; i < n; i++) {
      const h = document.createElement("span");
      h.className = "fx-h";
      h.innerHTML = HEART;
      const size = 14 + Math.random() * 22;
      h.style.cssText = `left:${4 + Math.random() * 92}%;width:${size}px;height:${size}px;--dx:${(Math.random() - 0.5) * 90}px;--rot:${(Math.random() - 0.5) * 50}deg;animation-delay:${(Math.random() * 0.7).toFixed(2)}s;animation-duration:${(2.2 + Math.random() * 1.4).toFixed(2)}s;opacity:${0.55 + Math.random() * 0.45}`;
      if (Math.random() < 0.3) h.classList.add("fx-h--soft");
      box.appendChild(h);
    }
    document.body.appendChild(box);
    setTimeout(() => box.remove(), 4200);
  }

  window.EntreNosFx = { celebrate() { hearts(28); chime(); }, chime };
})();
