/* ============================================================
   PONTO A DOIS — EFEITOS SONOROS (SFX)
   Sons gravados (pasta audio/): carta, baú, conexão, bloqueio.
   A roleta é sintetizada na hora (cliques + sinos), sem arquivo.
   Respeita "Sons" e os volumes (geral e de cada som) em Preferências.
   Uso: EntreNosSfx.play("carta" | "bau" | "conexao" | "bloqueio" | "roleta")
        EntreNosSfx.spinTicks(n, rotInicial, graus, duracao)  // roleta girando
   ============================================================ */
(function () {
  const P = () => window.EntreNosPrefs;
  const soundOn = () => { const p = P(); return !p || p.sound(); };
  const VOL_OF = { trancado: "bau" };
  const vol = (id) => { const p = P(); return p && p.vol ? p.vol(VOL_OF[id] || id) : 1; };

  /* ---------- peças básicas ---------- */
  const noiseBufs = new WeakMap();
  function noiseBuf(c) {
    let b = noiseBufs.get(c);
    if (!b) {
      b = c.createBuffer(1, c.sampleRate, c.sampleRate);
      const d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      noiseBufs.set(c, b);
    }
    return b;
  }
  // Tom com ataque curto e queda exponencial. f2 = frequência final (deslize).
  function tone(c, out, t, o) {
    const osc = c.createOscillator(), g = c.createGain();
    osc.type = o.type || "sine";
    osc.frequency.setValueAtTime(o.f, t);
    if (o.f2) osc.frequency.exponentialRampToValueAtTime(o.f2, t + (o.slide || o.d));
    const a = o.a == null ? 0.006 : o.a, v = Math.max(0.0002, o.v == null ? 0.08 : o.v);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + o.d);
    let node = osc;
    if (o.lp) { const f = c.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = o.lp; osc.connect(f); node = f; }
    node.connect(g); g.connect(out);
    osc.start(t); osc.stop(t + a + o.d + 0.05);
  }
  // Ruído filtrado (sopro, clique, brilho). f2 = frequência final do filtro.
  function noise(c, out, t, o) {
    const src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    src.buffer = noiseBuf(c);
    f.type = o.type || "bandpass"; f.Q.value = o.q == null ? 1 : o.q;
    f.frequency.setValueAtTime(o.f, t);
    if (o.f2) f.frequency.exponentialRampToValueAtTime(o.f2, t + o.d);
    const a = o.a == null ? 0.004 : o.a, v = Math.max(0.0002, o.v == null ? 0.06 : o.v);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + o.d);
    src.connect(f); f.connect(g); g.connect(out);
    src.start(t, Math.random() * 0.5); src.stop(t + a + o.d + 0.05);
  }
  // Sino suave: fundamental + parciais, queda longa.
  function bell(c, out, t, f, v, d) {
    tone(c, out, t, { f, d: d || 1, v });
    tone(c, out, t, { f: f * 2.01, d: (d || 1) * 0.55, v: v * 0.35 });
    tone(c, out, t, { f: f * 3.99, d: (d || 1) * 0.25, v: v * 0.14 });
  }
  const sparkle = (c, out, t, n, span, v) => {
    for (let i = 0; i < n; i++) {
      const f = [3136, 3520, 3951, 4699, 5274][Math.floor(Math.random() * 5)];
      tone(c, out, t + (i / n) * span + Math.random() * 0.03, { f, d: 0.12 + Math.random() * 0.1, v: v * (0.5 + Math.random() * 0.6) });
    }
  };

  const N = { A5: 880, E6: 1318.5, A6: 1760 };
  /* ---------- roleta (sintetizada) ---------- */
  const SYNTH = {
    // pino da roleta: clique curtinho (v varia com a velocidade)
    tick(c, o, t, v) {
      noise(c, o, t, { type: "highpass", f: 2600, q: 0.7, d: 0.018, v: 0.07 * v });
      tone(c, o, t, { f: 1500 + Math.random() * 180, type: "triangle", d: 0.03, v: 0.045 * v });
    },
    // roleta parou: três notas de sino subindo
    win(c, o, t, v) {
      bell(c, o, t, N.A5, 0.11 * v, 1.1);
      bell(c, o, t + 0.13, N.E6, 0.10 * v, 1.1);
      bell(c, o, t + 0.26, N.A6, 0.085 * v, 1.4);
      sparkle(c, o, t + 0.3, 5, 0.5, 0.03 * v);
    },
  };

  /* ---------- sons gravados ---------- */
  const FILES = { carta: "audio/carta.mp3", bau: "audio/bau.mp3", conexao: "audio/conexao.mp3", bloqueio: "audio/bloqueio.mp3", trancado: "audio/trancado.mp3" };
  const NAMES = ["carta", "roleta", "bau", "conexao", "bloqueio", "trancado"];
  const bufs = {}, loading = {};

  let ctx = null, synthBus = null, sampleBus = null;
  function getCtx() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -16; comp.knee.value = 12; comp.ratio.value = 4; comp.attack.value = 0.003; comp.release.value = 0.2;
      comp.connect(ctx.destination);
      synthBus = ctx.createGain(); synthBus.gain.value = 1.6; synthBus.connect(comp);
      sampleBus = ctx.createGain(); sampleBus.gain.value = 1; sampleBus.connect(comp);
      // iOS: um buffer mudo no primeiro toque libera o áudio
      try { const z = ctx.createBufferSource(); z.buffer = ctx.createBuffer(1, 1, 22050); z.connect(ctx.destination); z.start(0); } catch { /* ignore */ }
    } catch { ctx = null; }
    return ctx;
  }
  function decode(c, ab) {
    return new Promise((res, rej) => { try { const p = c.decodeAudioData(ab, res, rej); if (p && p.then) p.then(res, rej); } catch (e) { rej(e); } });
  }
  function load(name) {
    if (bufs[name]) return Promise.resolve(bufs[name]);
    if (loading[name]) return loading[name];
    const c = getCtx();
    if (!c || !FILES[name]) return Promise.resolve(null);
    loading[name] = fetch(FILES[name]).then((r) => r.arrayBuffer()).then((ab) => decode(c, ab)).then((b) => (bufs[name] = b)).catch(() => null);
    return loading[name];
  }
  function whenRunning(c, fn) {
    if (c.state === "running") fn();
    else { try { c.resume().then(fn, () => {}); } catch { /* ignore */ } }
  }
  function play(name, opts) {
    if (!soundOn() || !NAMES.includes(name)) return;
    const c = getCtx();
    if (!c) return;
    const o = opts || {};
    const g = vol(name) * (o.v == null ? 1 : o.v);
    if (g <= 0.001) return;
    if (name === "roleta") { whenRunning(c, () => { try { SYNTH.win(c, synthBus, c.currentTime + 0.02 + (o.delay || 0), g); } catch { /* ignore */ } }); return; }
    load(name).then((buf) => {
      if (!buf) return;
      whenRunning(c, () => {
        try {
          const s = c.createBufferSource(), gn = c.createGain();
          s.buffer = buf; gn.gain.value = g;
          s.connect(gn); gn.connect(sampleBus);
          s.start(c.currentTime + 0.01 + (o.delay || 0));
        } catch { /* ignore */ }
      });
    });
  }
  // Roleta girando: um clique cada vez que uma divisória passa pelo ponteiro,
  // seguindo a mesma curva de frenagem da animação (cubic-bezier).
  function tickPlan(n, startRot, delta, dur, bz) {
    const B = bz || [0.12, 0.6, 0.1, 1];
    const X = (s) => 3 * (1 - s) * (1 - s) * s * B[0] + 3 * (1 - s) * s * s * B[2] + s * s * s;
    const Y = (s) => 3 * (1 - s) * (1 - s) * s * B[1] + 3 * (1 - s) * s * s * B[3] + s * s * s;
    const timeAt = (p) => { let lo = 0, hi = 1; for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (Y(m) < p) lo = m; else hi = m; } return X((lo + hi) / 2) * dur; };
    const seg = 360 / n, mod = ((startRot % seg) + seg) % seg;
    let a = mod < 1e-6 ? seg : seg - mod, last = -1, times = [];
    for (; a <= delta; a += seg) times.push(timeAt(a / delta));
    const plan = [];
    times.forEach((tm, i) => {
      if (tm - last < 0.04) return;
      const gap = i + 1 < times.length ? times[i + 1] - tm : 0.4;
      plan.push({ t: tm, v: 0.7 + 0.3 * Math.min(1, gap / 0.35) });
      last = tm;
    });
    return plan;
  }
  function spinTicks(n, startRot, delta, dur, bz) {
    if (!soundOn()) return;
    const c = getCtx(); if (!c) return;
    const g = vol("roleta"); if (g <= 0.001) return;
    const plan = tickPlan(n, startRot, delta, dur, bz);
    whenRunning(c, () => {
      const t0 = c.currentTime + 0.02;
      plan.forEach((k) => { try { SYNTH.tick(c, synthBus, t0 + k.t, k.v * g); } catch { /* ignore */ } });
    });
  }
  // Prepara o áudio no primeiro toque (navegadores só liberam som depois de um gesto).
  const warm = () => { if (soundOn() && getCtx()) Object.keys(FILES).forEach(load); };
  document.addEventListener("pointerdown", warm, { once: true, passive: true });

  window.EntreNosSfx = { play, spinTicks, tickPlan, names: NAMES, _synth: SYNTH };
})();
