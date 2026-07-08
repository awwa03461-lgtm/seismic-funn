/* ============================================================
   audio.js — موتور صدای رویه‌ای (WebAudio)
   همهٔ صداها به‌صورت سینتز ساخته می‌شوند تا فایل خارجی لازم نباشد.
   برای جایگزینی با فایل واقعی: صدا را در assets/sounds بگذارید و
   در GA.Audio.play از buffer استفاده کنید.
   ============================================================ */
window.GA = window.GA || {};

GA.Audio = (function () {
  let ctx = null, master = null, unlocked = false;

  function init() {
    if (ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.55;
    master.connect(ctx.destination);
  }
  function unlock() { // باید بعد از اولین تعامل کاربر صدا فعال شود
    init();
    if (ctx && ctx.state === 'suspended') ctx.resume();
    unlocked = true;
  }

  function noiseBuffer(dur) {
    const len = Math.max(1, (ctx.sampleRate * dur) | 0);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }

  // ضربهٔ سنگی: نویز کوتاه + بیس سینوسی
  function thud(power = 1) {
    if (!ctx) return;
    const t = ctx.currentTime;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(120 * power > 160 ? 90 : 110, t);
    o.frequency.exponentialRampToValueAtTime(38, t + 0.16);
    g.gain.setValueAtTime(0.9 * Math.min(power, 1.6), t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
    o.connect(g).connect(master); o.start(t); o.stop(t + 0.25);

    const n = ctx.createBufferSource(); n.buffer = noiseBuffer(0.12);
    const nf = ctx.createBiquadFilter(); nf.type = 'lowpass'; nf.frequency.value = 900 * power;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.5 * power, t);
    ng.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    n.connect(nf).connect(ng).connect(master); n.start(t);
  }

  // ترک‌خوردن سنگ (کریسپ)
  function crack(power = 1) {
    if (!ctx) return;
    const t = ctx.currentTime;
    const n = ctx.createBufferSource(); n.buffer = noiseBuffer(0.2);
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2400; f.Q.value = 1.2;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.55 * power, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
    n.connect(f).connect(g).connect(master); n.start(t);
    thud(power * 0.9);
  }

  function whoosh() {
    if (!ctx) return;
    const t = ctx.currentTime;
    const n = ctx.createBufferSource(); n.buffer = noiseBuffer(0.25);
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 2;
    f.frequency.setValueAtTime(400, t); f.frequency.exponentialRampToValueAtTime(2000, t + 0.18);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.3, t + 0.06);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
    n.connect(f).connect(g).connect(master); n.start(t);
  }

  function block() {
    if (!ctx) return;
    const t = ctx.currentTime;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'triangle'; o.frequency.setValueAtTime(320, t);
    o.frequency.exponentialRampToValueAtTime(140, t + 0.1);
    g.gain.setValueAtTime(0.35, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
    o.connect(g).connect(master); o.start(t); o.stop(t + 0.16);
  }

  // زنگ کریستالی (انرژی / ویژه)
  function chime(freq = 880) {
    if (!ctx) return;
    const t = ctx.currentTime;
    [freq, freq * 1.5, freq * 2.02].forEach((f, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0.16 / (i + 1), t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.7 + i * 0.15);
      o.connect(g).connect(master); o.start(t); o.stop(t + 1);
    });
  }

  // گونگ شروع راند
  function gong() {
    if (!ctx) return;
    const t = ctx.currentTime;
    [72, 108, 145, 217].forEach((f, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = i ? 'sine' : 'triangle'; o.frequency.value = f;
      g.gain.setValueAtTime(0.3 / (i + 1), t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 2.2);
      o.connect(g).connect(master); o.start(t); o.stop(t + 2.3);
    });
  }

  function rumble(dur = 0.8) {
    if (!ctx) return;
    const t = ctx.currentTime;
    const n = ctx.createBufferSource(); n.buffer = noiseBuffer(dur);
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 120;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.9, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    n.connect(f).connect(g).connect(master); n.start(t);
  }

  function heal() { chime(520); chime(660); }

  const api = { unlock, thud, crack, whoosh, block, chime, gong, rumble, heal };
  api.play = (name, p) => { if (unlocked && api[name]) api[name](p); };
  return api;
})();
