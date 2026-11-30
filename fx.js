/* ============================================================
   PONTO A DOIS — CELEBRAÇÃO (corações subindo + toque suave)
   Respeita "reduzir movimento" (sem corações) e a opção
   "Sons suaves" das Configurações.
   ============================================================ */
(function () {
  const reduce = () => window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const soundOn = () => { const P = window.EntreNosPrefs; return !P || P.sound(); };
  const HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 2.7 5 6 5c2 0 3.4 1.1 4.2 2.5L12 10l1.8-2.5C14.6 6.1 16 5 18 5c3.3 0 5.1 3.4 3.6 6.8C19.5 16.4 12 21 12 21z" fill="currentColor"/></svg>';

  let ctx = null;
  function chime() {
    if (!soundOn()) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = ctx || new AC();
      if (ctx.state === "suspended") ctx.resume();
      const t0 = ctx.currentTime + 0.02;
      // arpejo curto e suave: Dó, Mi, Sol, Dó
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = "sine"; o.frequency.value = f;
        const t = t0 + i * 0.11;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.07, t + 0.03);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.7);
        o.connect(g); g.connect(ctx.destination);
        o.start(t); o.stop(t + 0.75);
      });
    } catch { /* sem áudio: segue sem som */ }
  }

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
