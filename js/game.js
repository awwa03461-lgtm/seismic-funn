/* ============================================================
   game.js — حلقهٔ بازی، دوربین سینمایی، آرِنای معبد، ذرات،
   سیستم راند/تایمر، hitstop و اسلوموشن
   ============================================================ */
window.GA = window.GA || {};

/* ============================================================
   آرِناها — هر مرحلهٔ آرکید یک محیط متفاوت. رنگ‌ها و «نوع» پس‌زمینه
   (columns=معبد، cave=غار کریستالی، peak=قلهٔ طوفانی، factory=کارخانه،
   throne=تالار باس) رندر را عوض می‌کنند. طراحی‌ها اورجینال هستند.
   ============================================================ */
GA.ARENAS = [
  { name: 'Sunstone Temple', type: 'columns',
    sky: ['#0d0a08', '#241a10', '#4a3318', '#1c130a'], sun: '243,201,107',
    ground: ['#5a4a33', '#3d3122', '#15100a'], mountain: '#171009',
    accent: '#f3c96b', mote: '243,201,107', beam: 0.06 },
  { name: 'Crystal Hollow', type: 'cave',
    sky: ['#05080c', '#0a1420', '#123043', '#081018'], sun: '120,220,230',
    ground: ['#1e3540', '#122530', '#060d12'], mountain: '#0a1a24',
    accent: '#8ff4ea', mote: '143,244,234', beam: 0.03 },
  { name: 'Storm Peak', type: 'peak',
    sky: ['#141824', '#232a3d', '#3d4560', '#0e111a'], sun: '180,200,255',
    ground: ['#3a4152', '#252b38', '#0e1118'], mountain: '#181c28',
    accent: '#b9c8ff', mote: '200,215,255', beam: 0.04, storm: true },
  { name: 'Rust Foundry', type: 'factory',
    sky: ['#160c08', '#2a1410', '#4a1e14', '#140a06'], sun: '255,140,70',
    ground: ['#3a2318', '#26160e', '#100805'], mountain: '#1a0e08',
    accent: '#ff8c46', mote: '255,150,90', beam: 0.05, embers: true },
  { name: 'Aurum Throne', type: 'throne',
    sky: ['#0c0810', '#1c1226', '#3a2450', '#0a0610'], sun: '255,225,150',
    ground: ['#4a3a5a', '#2e2340', '#120c1a'], mountain: '#160e20',
    accent: '#ffe9a0', mote: '255,220,180', beam: 0.07, gilded: true }
];

GA.Game = class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.arena = { left: -560, right: 560 };
    this.arenaTheme = GA.ARENAS[0];
    this.state = 'menu';
    this.mode = 'ai';
    this.fighters = [];
    this.ai = null;
    this.waves = [];        // موج‌های ضربهٔ زمینی
    this.tasks = [];        // schedule()
    this.cracks = [];       // ترک‌های ماندگار زمین
    this.time = 0;          // میلی‌ثانیهٔ نمایشی
    this.timescale = 1; this._slowUntil = 0;
    this._hitstop = 0;
    this._shake = 0; this._shakeT = 0;
    this.cam = { x: 0, y: 0, zoom: 0.9, zx: 0, zy: 0 };
    this.round = 1; this.roundTime = 99;
    this.paused = false;
    this.fx = new GA.FX(this);
    this.motes = Array.from({ length: 40 }, () => ({
      x: Math.random() * 1400 - 700, y: -Math.random() * 500,
      s: Math.random() * 2.4 + 0.6, p: Math.random() * 7
    }));
    this.resize();
    window.addEventListener('resize', () => this.resize());
    this._last = performance.now(); this._acc = 0;
    requestAnimationFrame(t => this.frame(t));
  }

  resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = innerWidth * dpr;
    this.canvas.height = innerHeight * dpr;
    this.dpr = dpr;
  }

  /* ---------------- شروع مسابقه ---------------- */
  // mode: 'arcade' | 'versus' | 'training'  /  charKey: شخصیت بازیکن ۱
  startMatch(mode, charKey, stage) {
    this.mode = mode;
    this.p1Char = charKey || this.p1Char || 'rocky';
    this.stage = mode === 'arcade' ? (stage || 1) : 0;
    // انتخاب آرِنا: در آرکید بر اساس مرحله، در سایر حالت‌ها معبد پیش‌فرض
    this.arenaTheme = GA.ARENAS[mode === 'arcade' ? (this.stage - 1) % GA.ARENAS.length : 0];
    // حریف در همهٔ حالت‌ها RIVET است؛ در آرکید هر مرحله یک رنگ
    const foeChar = 'rivet';
    const foeVariant = mode === 'arcade' ? this.stage - 1 : 0;

    this.fighters = [
      new GA.Fighter(0, this.p1Char, 0, -190, 1),
      new GA.Fighter(1, foeChar, foeVariant, 190, -1)
    ];
    this.fighters.forEach(f => { f.roundsWon = 0; f.surge = 0; });
    const vsAI = mode === 'arcade' || mode === 'training';
    // سختی AI با مرحله بالا می‌رود
    this.ai = mode === 'arcade' ? new GA.AI(this.fighters[1], this.fighters[0], Math.min(2, 0.3 + this.stage * 0.35)) : null;
    if (mode === 'training') this.fighters[1].isAI = false;
    GA.UI.setNames(
      this.fighters[0].name,
      mode === 'arcade' ? this.fighters[1].name + ' (CPU)' : mode === 'training' ? this.fighters[1].name + ' (DUMMY)' : this.fighters[1].name + ' (P2)'
    );
    this.round = 1;
    // معرفی سینمایی قبل از شروع (فقط ابتدای هر مسابقه/مرحله)
    this.showVersus(() => {
      GA.UI.screens(null);
      GA.UI.show('hud');
      if (GA.Input.isTouchDevice) GA.UI.show('touch');
      this.startRound();
    });
  }

  // صفحهٔ VS: پرتره‌های زندهٔ دو مبارز + اسم + دیالوگ + نام آرِنا
  showVersus(done) {
    const [a, b] = this.fighters;
    this.state = 'versus';
    GA.UI.hide('hud'); GA.UI.hide('touch');
    GA.UI.setVersus(a, b, this.arenaTheme, this.mode, this.stage);
    GA.UI.screens('versus');
    GA.Audio.play('gong');
    this._vsFighters = [a, b];
    // بعد از ~۱٫۸ ثانیه وارد مبارزه شو (روی موبایل/دسکتاپ لمس هم ردش می‌کند)
    clearTimeout(this._vsTimer);
    const skip = () => { clearTimeout(this._vsTimer); window.removeEventListener('pointerdown', skip); this._vsFighters = null; done(); };
    this._vsTimer = setTimeout(skip, 1900);
    setTimeout(() => window.addEventListener('pointerdown', skip, { once: true }), 400);
  }

  startRound() {
    const [a, b] = this.fighters;
    a.reset(-190, 1); b.reset(190, -1);
    if (this.mode === 'training') { a.energy = 100; }
    this.waves = []; this.tasks = []; this.cracks = [];
    this.fx.clear();
    this.roundTime = this.mode === 'training' ? Infinity : 99;
    this.state = 'intro';
    GA.Audio.play('gong');
    const label = this.mode === 'training' ? 'TRAINING'
      : this.mode === 'arcade' && this.round === 1 ? 'STAGE ' + this.stage
      : 'ROUND ' + this.round;
    GA.UI.announce(label, 1000, () => {
      GA.UI.announce('FIGHT!', 700, () => { this.state = 'fight'; });
      GA.Audio.play('crack', 1);
    });
  }

  /* ---------------- ابزار سینمایی ---------------- */
  hitstop(frames) { this._hitstop = Math.max(this._hitstop, frames || 0); }
  shake(amount) { this._shake = Math.max(this._shake, amount || 0); }
  slowmo(scale, ms) { this.timescale = scale; this._slowUntil = performance.now() + ms; }
  schedule(frames, fn) { this.tasks.push({ frames, fn }); }
  registerHit() { /* جای گسترش: آمار، لرزش دسته و... */ }

  spawnWave(f) {
    this.waves.push({ x: f.x + f.facing * 70 * f.scale, vx: f.facing * 7.5, owner: f, life: 78 });
  }

  ultimateImpact(f) {
    this.shake(18); this.hitstop(12); this.slowmo(0.22, 550);
    GA.Audio.play('crack', 2); GA.Audio.play('rumble', 1.5);
    this.fx.ring(f.x, 0, f.pal.eye);
    this.fx.dust(f.x, 0, 30);
    this.fx.rocks(f.x, 0, 16);
    this.fx.groundCrack(f.x - 90, 0); this.fx.groundCrack(f.x, 0); this.fx.groundCrack(f.x + 90, 0);
  }

  // رندر پیش‌نمایش زندهٔ شخصیت‌ها در کارت‌های انتخاب
  renderPreviews() {
    if (!this._previews) {
      this._previews = {};
      for (const key of ['rocky', 'jasper']) {
        const cv = document.getElementById('preview-' + key);
        if (!cv) return;
        const f = new GA.Fighter(0, key, 0, 0, 1);
        f.state = 'idle';
        this._previews[key] = { cv, ctx: cv.getContext('2d'), f };
      }
    }
    for (const key in this._previews) {
      const { cv, ctx, f } = this._previews[key];
      ctx.clearRect(0, 0, cv.width, cv.height);
      ctx.save();
      ctx.translate(cv.width / 2, cv.height * 0.94);
      ctx.scale(1.05, 1.05);
      f.walkPhase += 0.0;
      f.render(ctx, this.time);
      ctx.restore();
    }
  }

  togglePause() {
    if (!['fight','intro'].includes(this.state) && !this.paused) return;
    this.paused = !this.paused;
    GA.UI[this.paused ? 'screens' : 'screens'](this.paused ? 'pause' : null);
  }
  quitToMenu() {
    this.paused = false; this.state = 'menu';
    GA.UI.hide('hud'); GA.UI.hide('touch'); GA.UI.screens('menu');
  }

  /* ---------------- حلقهٔ اصلی ---------------- */
  frame(now) {
    requestAnimationFrame(t => this.frame(t));
    let dt = Math.min(50, now - this._last); this._last = now;
    if (now > this._slowUntil) this.timescale += (1 - this.timescale) * 0.1;
    if (!this.paused) {
      this.time += dt * this.timescale;
      this._acc += dt * this.timescale;
      const STEP = 1000 / 60;
      while (this._acc >= STEP) { this._acc -= STEP; this.step(); }
    }
    this.render();
    if (GA.UI.isVisible && GA.UI.isVisible('select')) this.renderPreviews();
    if (this._vsFighters) this.renderVersus();
  }

  // پرترهٔ زندهٔ دو مبارز روی صفحهٔ VS
  renderVersus() {
    const map = [['vs-p1', this._vsFighters[0]], ['vs-p2', this._vsFighters[1]]];
    for (const [id, f] of map) {
      const cv = document.getElementById(id);
      if (!cv) continue;
      const ctx = cv.getContext('2d');
      ctx.clearRect(0, 0, cv.width, cv.height);
      ctx.save();
      ctx.translate(cv.width / 2, cv.height * 0.96);
      ctx.scale(1.15, 1.15);
      const face = f.idx === 0 ? 1 : -1;
      const old = f.facing; f.facing = face; f.state = 'idle';
      f.render(ctx, this.time);
      f.facing = old;
      ctx.restore();
    }
  }

  step() {
    if (this._hitstop > 0) { this._hitstop--; return; }
    this.fx.update();
    for (const c of this.cracks) c.life--;
    this.cracks = this.cracks.filter(c => c.life > 0);

    // وظایف زمان‌بندی‌شده مستقل از وضعیت اجرا می‌شوند (پیشروی مرحله و...)
    for (let i = this.tasks.length - 1; i >= 0; i--) {
      if (--this.tasks[i].frames <= 0) { const t = this.tasks.splice(i, 1)[0]; t.fn(); }
    }

    if (!['fight','intro','roundEnd'].includes(this.state)) return;

    const [a, b] = this.fighters;
    const fighting = this.state === 'fight';

    // ورودی‌ها
    let inA = null, inB = null;
    if (fighting) {
      inA = GA.Input.poll(0, performance.now());
      inB = this.ai ? this.ai.poll() : this.mode === 'versus' ? GA.Input.poll(1, performance.now()) : null;
    }
    a._inp = inA; b._inp = inB;

    a.update(fighting ? inA : null, b, this);
    b.update(fighting ? inB : null, a, this);

    if (fighting) {
      GA.Combat.resolve(this, a, b);
      // تایمر
      if (this.roundTime !== Infinity) {
        this.roundTime -= 1 / 60;
        if (this.roundTime <= 0) this.endRound(a.hp === b.hp ? null : (a.hp > b.hp ? a : b), 'TIME UP');
      }
      // KO
      if (a.hp <= 0 || b.hp <= 0) {
        const winner = a.hp <= 0 ? (b.hp <= 0 ? null : b) : a;
        this.endRound(winner, 'K.O.');
      }
      // ترمیم در حالت تمرین
      if (this.mode === 'training') {
        a.energy = 100; a.surge = 100;
        if (b.hp < b.maxHp && b.state === 'idle' && b.t > 120) b.hp = Math.min(b.maxHp, b.hp + 1);
      }
    }

    GA.UI.updateHUD(this);
  }

  endRound(winner, label) {
    if (this.state !== 'fight') return;
    this.state = 'roundEnd';
    this.slowmo(0.3, 900);
    GA.UI.announce(label, 1200);
    const [a, b] = this.fighters;
    if (winner) {
      winner.roundsWon++;
      const loser = winner === a ? b : a;
      this.schedule(50, () => { if (loser.onGround) loser.setState('defeat'); winner.setState('victory'); GA.Audio.play('chime', 700); });
    }
    this.schedule(140, () => {
      const champ = a.roundsWon >= 2 ? a : b.roundsWon >= 2 ? b : null;
      if (!champ) { this.round++; this.startRound(); return; }
      this.state = 'matchEnd';
      GA.UI.hide('touch');

      if (this.mode === 'arcade') {
        if (champ === a) {
          if (this.stage < 5) { // مرحلهٔ بعد
            GA.UI.announce('STAGE CLEAR', 1400);
            GA.Audio.play('chime', 900);
            this.schedule(110, () => this.startMatch('arcade', this.p1Char, this.stage + 1));
          } else {
            GA.UI.matchEnd('🏆 CHAMPION OF THE PRIVACY WORLD!',
              'All 5 stages conquered. The tournament bows to ' + a.name + '.', 'Play Again');
          }
        } else {
          GA.UI.matchEnd('💀 DEFEATED',
            'Stage ' + this.stage + ' stands unbeaten. Score: ' + a.roundsWon + ' — ' + b.roundsWon, 'Retry Stage ' + this.stage);
        }
        return;
      }
      // Versus / Training
      GA.UI.matchEnd('🏆 ' + champ.name + ' WINS!', 'Final score: ' + a.roundsWon + ' — ' + b.roundsWon, 'Rematch');
    });
  }

  /* ============================================================
     رندر
     ============================================================ */
  render() {
    const ctx = this.ctx, W = this.canvas.width, H = this.canvas.height;
    const t = this.time;

    // ---------- دوربین ----------
    const [a, b] = this.fighters.length ? this.fighters : [{ x: -190 }, { x: 190 }];
    const mid = (a.x + b.x) / 2;
    const dist = Math.abs(a.x - b.x);
    const targetZoom = Math.max(0.62, Math.min(1.0, (W / this.dpr) / (dist + 620)));
    this.cam.zoom += (targetZoom - this.cam.zoom) * 0.06;
    this.cam.x += (mid - this.cam.x) * 0.08;
    // زوم سینمایی هنگام Ultimate
    const ulting = this.fighters.some(f => f.state === 'attack' && f.moveKey === 'ult');
    const zoom = this.cam.zoom * (ulting ? 1.12 : 1) * this.dpr;
    // لرزش
    let shx = 0, shy = 0;
    if (this._shake > 0.2) {
      this._shake *= 0.88;
      shx = (Math.random() - 0.5) * this._shake * 2.2;
      shy = (Math.random() - 0.5) * this._shake * 2.2;
    }

    const A = this.arenaTheme || GA.ARENAS[0];

    // ---------- آسمان ----------
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, A.sky[0]);
    sky.addColorStop(0.55, A.sky[1]);
    sky.addColorStop(0.8, A.sky[2]);
    sky.addColorStop(1, A.sky[3]);
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);

    const groundY = H * 0.8;
    const px = f => (x) => (x - this.cam.x * f) * zoom + W / 2 + shx * f; // پارالاکس

    // هالهٔ نور پس‌زمینه
    const sun = ctx.createRadialGradient(W / 2, H * 0.34, 10, W / 2, H * 0.34, H * 0.55);
    sun.addColorStop(0, 'rgba(' + A.sun + ',.5)'); sun.addColorStop(1, 'rgba(' + A.sun + ',0)');
    ctx.fillStyle = sun; ctx.fillRect(0, 0, W, H);

    // برق طوفان (Storm Peak)
    if (A.storm && Math.random() < 0.012) this._lightning = 6;
    if (this._lightning > 0) { this._lightning--; ctx.fillStyle = 'rgba(200,215,255,.14)'; ctx.fillRect(0, 0, W, H); }

    // ---------- لایهٔ دور: سیلوئت ----------
    ctx.fillStyle = A.mountain;
    const p2 = px(0.25);
    ctx.beginPath();
    ctx.moveTo(0, groundY);
    if (A.type === 'peak') { // قله‌های تیز
      for (let i = -3; i <= 3; i++) {
        const bx = p2(i * 360);
        ctx.lineTo(bx - 150 * zoom, groundY);
        ctx.lineTo(bx, groundY - (360 + (i * i % 3) * 90) * zoom);
        ctx.lineTo(bx + 150 * zoom, groundY);
      }
    } else if (A.type === 'factory') { // خط آسمان صنعتی
      for (let i = -4; i <= 4; i++) {
        const bx = p2(i * 200), bw = 80 * zoom, bh = (140 + (Math.abs(i * 53) % 160)) * zoom;
        ctx.lineTo(bx - bw, groundY); ctx.lineTo(bx - bw, groundY - bh);
        ctx.lineTo(bx + bw, groundY - bh); ctx.lineTo(bx + bw, groundY);
      }
    } else { // معبد/غار/تالار: بلوک‌های ناهموار
      for (let i = -3; i <= 3; i++) {
        const bx = p2(i * 420);
        ctx.lineTo(bx - 130 * zoom, groundY - (200 + (i * i % 3) * 90) * zoom);
        ctx.lineTo(bx, groundY - (330 + (i % 2) * 80) * zoom);
        ctx.lineTo(bx + 130 * zoom, groundY - (190 + ((i + 1) * (i + 1) % 3) * 80) * zoom);
      }
    }
    ctx.lineTo(W, groundY); ctx.closePath(); ctx.fill();

    // ---------- پارالاکس میانه (بر اساس نوع آرِنا) ----------
    const p5 = px(0.55);
    this.drawMidground(ctx, A, p5, groundY, zoom, t);

    // پرتوهای نور
    ctx.save();
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = A.beam + Math.sin(t * 0.0007) * 0.02;
    ctx.fillStyle = A.accent;
    for (let i = 0; i < 3; i++) {
      const rx = px(0.4)(i * 380 - 300);
      ctx.beginPath();
      ctx.moveTo(rx, 0); ctx.lineTo(rx + 140 * zoom, 0);
      ctx.lineTo(rx + 320 * zoom, groundY); ctx.lineTo(rx + 60 * zoom, groundY);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();

    // ذرات معلق هوا (رنگ آرِنا) — در کارخانه به‌جای گردوغبار، جرقهٔ بالارونده
    for (const m of this.motes) {
      const rise = A.embers ? -Math.abs(Math.sin(t * 0.001 + m.p)) * 30 : 0;
      const mx = px(0.7)(m.x), my = groundY + (m.y + Math.sin(t * 0.001 + m.p) * 14) * zoom + rise * zoom;
      if (mx > -20 && mx < W + 20) {
        ctx.globalAlpha = 0.15 + Math.sin(t * 0.002 + m.p) * 0.12;
        ctx.fillStyle = 'rgba(' + A.mote + ',.4)';
        ctx.beginPath(); ctx.arc(mx, my, m.s * zoom, 0, 7); ctx.fill();
      }
    }
    ctx.globalAlpha = 1;

    // ---------- زمین ----------
    const gg = ctx.createLinearGradient(0, groundY, 0, H);
    gg.addColorStop(0, A.ground[0]); gg.addColorStop(0.12, A.ground[1]); gg.addColorStop(1, A.ground[2]);
    ctx.fillStyle = gg; ctx.fillRect(0, groundY, W, H - groundY);
    // خطوط سنگ‌فرش با پرسپکتیو
    ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 1.5 * this.dpr;
    const p1 = px(1);
    for (let i = -8; i <= 8; i++) {
      const gx = p1(i * 130);
      ctx.beginPath(); ctx.moveTo(gx, groundY);
      ctx.lineTo(W / 2 + (gx - W / 2) * 2.1, H); ctx.stroke();
    }
    for (let r = 0; r < 4; r++) {
      const gy = groundY + Math.pow(r / 4, 1.6) * (H - groundY);
      ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(W, gy); ctx.stroke();
    }
    // نور مرکزی زمین (رنگ آرِنا)
    const gl = ctx.createRadialGradient(W / 2, groundY, 20, W / 2, groundY, W * 0.45);
    gl.addColorStop(0, 'rgba(' + A.sun + ',.16)'); gl.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gl; ctx.fillRect(0, groundY - 20, W, H - groundY + 20);

    // ---------- دنیای بازی ----------
    ctx.save();
    ctx.translate(W / 2 + shx, groundY + shy);
    ctx.scale(zoom, zoom);
    ctx.translate(-this.cam.x, 0);

    // ترک‌های زمین
    for (const c of this.cracks) this.fx.drawCrack(ctx, c);
    // موج‌های ضربه
    for (const w of this.waves) this.fx.drawWave(ctx, w, t);
    // مبارزها (اول دورتر از دوربین)
    const order = this.fighters.slice().sort((f, g2) => f.y - g2.y);
    for (const f of this.fighters) f.render(ctx, t);
    // ذرات دنیای بازی
    this.fx.render(ctx);
    ctx.restore();

    // ---------- وینیت + فلاش Ultimate ----------
    const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 0.85);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.55)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
    if (ulting) { ctx.fillStyle = 'rgba(10,6,2,.28)'; ctx.fillRect(0, 0, W, H); }
  }

  // پارالاکس میانه: عوارض مخصوص هر آرِنا
  drawMidground(ctx, A, p5, groundY, zoom, t) {
    switch (A.type) {
      case 'cave': // ستون‌های استالاگمیت + کریستال‌های فراوان
        for (let i = -3; i <= 3; i++) {
          const cx = p5(i * 320 + 150);
          this.stalag(ctx, cx, groundY, 40 * zoom, (200 + Math.abs(i * 61) % 130) * zoom, A);
        }
        for (let i = -3; i <= 3; i++) {
          const cx = p5(i * 220 + 60);
          const cy = groundY - (300 + Math.abs(i * 71) % 160) * zoom + Math.sin(t * 0.0012 + i) * 12 * zoom;
          this.crystal(ctx, cx, cy, (16 + Math.abs(i * 37) % 14) * zoom, t, i, A.accent);
        }
        break;
      case 'peak': // پرچم‌ها/تخته‌سنگ‌های یخی
        for (let i = -3; i <= 3; i++) {
          const cx = p5(i * 300 + 120);
          this.iceSlab(ctx, cx, groundY, (60 + Math.abs(i * 43) % 40) * zoom, (180 + Math.abs(i * 67) % 120) * zoom, A);
        }
        break;
      case 'factory': // لوله‌ها و چرخ‌دنده‌های چرخان
        for (let i = -3; i <= 3; i++) {
          const cx = p5(i * 300 + 120);
          this.gear(ctx, cx, groundY - (120 + Math.abs(i * 53) % 140) * zoom, (34 + Math.abs(i * 29) % 22) * zoom, t * (i % 2 ? 1 : -1), A);
        }
        break;
      case 'throne': // ستون‌های طلایی + مشعل
        for (let i = -3; i <= 3; i++) {
          const cx = p5(i * 300 + 150);
          this.column(ctx, cx, groundY, 50 * zoom, (280 + Math.abs(i * 61) % 90) * zoom, i, A, true);
          if (i % 2 === 0) this.flame(ctx, cx, groundY - (300 + Math.abs(i * 61) % 90) * zoom, 16 * zoom, t, A);
        }
        break;
      default: // معبد: ستون‌های شکسته + کریستال
        for (let i = -3; i <= 3; i++) {
          const cx = p5(i * 340 + 170);
          this.column(ctx, cx, groundY, 46 * zoom, (260 + Math.abs(i * 73) % 110) * zoom, i, A);
        }
        for (let i = -2; i <= 2; i++) {
          const cx = p5(i * 300 + 90);
          const cy = groundY - (330 + Math.abs(i * 57) % 120) * zoom + Math.sin(t * 0.0012 + i) * 12 * zoom;
          this.crystal(ctx, cx, cy, (14 + Math.abs(i * 31) % 12) * zoom, t, i, A.accent);
        }
    }
  }

  stalag(ctx, x, gy, w, h, A) {
    const g = ctx.createLinearGradient(x, gy - h, x, gy);
    g.addColorStop(0, A.mountain); g.addColorStop(1, A.ground[1]);
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(x - w / 2, gy); ctx.lineTo(x, gy - h); ctx.lineTo(x + w / 2, gy); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,.3)'; ctx.lineWidth = 1.5; ctx.stroke();
    // رگهٔ درخشان
    ctx.strokeStyle = A.accent; ctx.globalAlpha = 0.3; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x, gy - h * 0.8); ctx.lineTo(x - w * 0.1, gy - h * 0.2); ctx.stroke();
    ctx.globalAlpha = 1;
  }

  iceSlab(ctx, x, gy, w, h, A) {
    const g = ctx.createLinearGradient(x - w, gy - h, x + w, gy);
    g.addColorStop(0, A.accent); g.addColorStop(0.4, A.mountain); g.addColorStop(1, A.ground[1]);
    ctx.globalAlpha = 0.85; ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x - w / 2, gy); ctx.lineTo(x - w * 0.3, gy - h);
    ctx.lineTo(x + w * 0.35, gy - h * 0.92); ctx.lineTo(x + w / 2, gy);
    ctx.closePath(); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.lineWidth = 1.5; ctx.stroke();
  }

  gear(ctx, x, y, r, ang, A) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang * 0.001);
    ctx.fillStyle = A.mountain; ctx.strokeStyle = A.ground[0]; ctx.lineWidth = 2;
    const teeth = 10;
    ctx.beginPath();
    for (let i = 0; i < teeth * 2; i++) {
      const a = (i / (teeth * 2)) * Math.PI * 2, rr = i % 2 ? r : r * 0.78;
      const px2 = Math.cos(a) * rr, py2 = Math.sin(a) * rr;
      i ? ctx.lineTo(px2, py2) : ctx.moveTo(px2, py2);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = A.ground[2]; ctx.beginPath(); ctx.arc(0, 0, r * 0.3, 0, 7); ctx.fill();
    ctx.restore();
  }

  flame(ctx, x, y, r, t, A) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const flick = 1 + Math.sin(t * 0.02 + x) * 0.2;
    const g = ctx.createRadialGradient(x, y, 1, x, y, r * 2.5 * flick);
    g.addColorStop(0, '#fff'); g.addColorStop(0.3, A.accent); g.addColorStop(1, 'rgba(255,140,60,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(x, y, r * flick, r * 1.8 * flick, 0, 0, 7); ctx.fill();
    ctx.restore();
  }

  column(ctx, x, gy, w, h, seed, A, gilded) {
    const broken = !gilded && seed % 2 === 0;   // ستون‌های تالار سالم و طلایی
    const hh = broken ? h * 0.6 : h;
    const gr = ctx.createLinearGradient(x - w, 0, x + w, 0);
    if (gilded) { gr.addColorStop(0, '#6d5620'); gr.addColorStop(0.5, '#c9a24b'); gr.addColorStop(1, '#5d451d'); }
    else if (A && A.type === 'cave') { gr.addColorStop(0, '#12252e'); gr.addColorStop(0.5, '#1e3f4a'); gr.addColorStop(1, '#0d1a22'); }
    else { gr.addColorStop(0, '#2b2115'); gr.addColorStop(0.5, '#4d3d27'); gr.addColorStop(1, '#241b10'); }
    ctx.fillStyle = gr;
    ctx.fillRect(x - w / 2, gy - hh, w, hh);
    // شیارهای ستون
    ctx.strokeStyle = 'rgba(0,0,0,.4)'; ctx.lineWidth = 1.5;
    for (let i = 1; i < 3; i++) { ctx.beginPath(); ctx.moveTo(x - w / 2 + i * w / 3, gy - hh); ctx.lineTo(x - w / 2 + i * w / 3, gy); ctx.stroke(); }
    // سر ستون یا لبهٔ شکسته
    if (broken) {
      ctx.beginPath();
      ctx.moveTo(x - w / 2, gy - hh);
      ctx.lineTo(x - w * 0.2, gy - hh - w * 0.35);
      ctx.lineTo(x + w * 0.15, gy - hh - w * 0.1);
      ctx.lineTo(x + w / 2, gy - hh - w * 0.3);
      ctx.lineTo(x + w / 2, gy - hh);
      ctx.closePath(); ctx.fill();
    } else {
      ctx.fillRect(x - w * 0.66, gy - hh - w * 0.3, w * 1.32, w * 0.3);
    }
    // خزه پای ستون
    ctx.fillStyle = 'rgba(78,107,34,.5)';
    ctx.beginPath(); ctx.ellipse(x, gy, w * 0.7, w * 0.16, 0, 0, 7); ctx.fill();
  }

  crystal(ctx, x, y, r, t, seed, color) {
    const col = color || '#8ff4ea';
    const rgb = this._hexToRgb(col);
    ctx.save();
    ctx.translate(x, y); ctx.rotate(Math.sin(t * 0.0009 + seed) * 0.2);
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(0, 0, 1, 0, 0, r * 3);
    g.addColorStop(0, 'rgba(' + rgb + ',.55)'); g.addColorStop(1, 'rgba(' + rgb + ',0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r * 3, 0, 7); ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.6); ctx.lineTo(r * 0.8, 0); ctx.lineTo(0, r * 1.6); ctx.lineTo(-r * 0.8, 0);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.restore();
  }

  _hexToRgb(hex) {
    const h = hex.replace('#', '');
    const n = parseInt(h.length === 3 ? h.split('').map(c => c + c).join('') : h, 16);
    return ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255);
  }
};

/* ============================================================
   FX — سیستم ذرات: جرقه، گردوخاک، خردهٔ سنگ، حلقهٔ شوک، شفا
   ============================================================ */
GA.FX = class FX {
  constructor(game) { this.g = game; this.parts = []; }
  clear() { this.parts = []; }

  add(p) { if (this.parts.length < 400) this.parts.push({ life: 30, maxLife: 30, grav: 0, ...p }); }

  hitSpark(x, y, power = 1, color = '#ffd76b') {
    for (let i = 0; i < 10 * power; i++) {
      const a = Math.random() * Math.PI * 2, sp = (Math.random() * 7 + 3) * power;
      this.add({ type: 'spark', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 14, maxLife: 14, color, size: 2 + Math.random() * 2 });
    }
    this.add({ type: 'flash', x, y, life: 6, maxLife: 6, size: 34 * power, color: '#fff' });
  }

  blockSpark(x, y) {
    for (let i = 0; i < 6; i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 2;
      this.add({ type: 'spark', x, y, vx: Math.cos(a) * 5, vy: Math.sin(a) * 5, life: 10, maxLife: 10, color: '#9db8ff', size: 2 });
    }
  }

  dust(x, y, n = 6) {
    for (let i = 0; i < n; i++) {
      this.add({ type: 'dust', x: x + (Math.random() - 0.5) * 50, y: y - Math.random() * 8, vx: (Math.random() - 0.5) * 3, vy: -Math.random() * 1.8, life: 40 + Math.random() * 30, maxLife: 70, size: 8 + Math.random() * 16 });
    }
  }

  rocks(x, y, n = 8) {
    for (let i = 0; i < n; i++) {
      this.add({ type: 'rock', x, y: y - 6, vx: (Math.random() - 0.5) * 12, vy: -Math.random() * 12 - 3, grav: 0.55, rot: Math.random() * 7, vr: (Math.random() - 0.5) * 0.4, life: 60, maxLife: 60, size: 3 + Math.random() * 6 });
    }
  }

  crystalBurst(x, y, color) {
    for (let i = 0; i < 16; i++) {
      const a = Math.random() * Math.PI * 2, sp = Math.random() * 9 + 4;
      this.add({ type: 'shard', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 2, grav: 0.2, rot: a, vr: 0.3, life: 30, maxLife: 30, color, size: 4 + Math.random() * 5 });
    }
    this.add({ type: 'flash', x, y, life: 8, maxLife: 8, size: 60, color });
  }

  healMotes(x, y) {
    for (let i = 0; i < 3; i++) {
      this.add({ type: 'heal', x: x + (Math.random() - 0.5) * 70, y: y + Math.random() * 80, vx: 0, vy: -1.6 - Math.random(), life: 45, maxLife: 45, size: 3 + Math.random() * 3 });
    }
  }

  // پرتو نور Radiant Surge: ستون افقی درخشان + جرقه‌های خطی
  beam(x, y, dir, color) {
    this.add({ type: 'beam', x, y, dir, color, life: 18, maxLife: 18, size: 55 });
    this.add({ type: 'flash', x, y, life: 10, maxLife: 10, size: 70, color: '#fff' });
    for (let i = 0; i < 14; i++) {
      this.add({ type: 'spark', x: x + dir * Math.random() * 320, y: y + (Math.random() - 0.5) * 70,
        vx: dir * (4 + Math.random() * 8), vy: (Math.random() - 0.5) * 4,
        life: 16, maxLife: 16, color, size: 2.5 });
    }
  }

  // پالس کوتاه هنگام کنسل موفق — بازخورد بصری «زنجیره وصل شد»
  cancelPop(x, y) {
    this.add({ type: 'flash', x, y, life: 7, maxLife: 7, size: 26, color: '#fff3d0' });
    for (let i = 0; i < 6; i++) {
      const a = Math.random() * Math.PI * 2;
      this.add({ type: 'spark', x, y, vx: Math.cos(a) * 4, vy: Math.sin(a) * 4 - 1, life: 10, maxLife: 10, color: '#ffe9a0', size: 2 });
    }
  }

  ring(x, y, color) {
    this.add({ type: 'ring', x, y, life: 26, maxLife: 26, color, size: 10 });
    this.add({ type: 'ring', x, y, life: 40, maxLife: 40, color: '#fff', size: 4 });
  }

  groundCrack(x, y) {
    const segs = [];
    for (let i = 0; i < 5; i++) {
      const a = Math.random() * Math.PI;
      const pts = [{ x: 0, y: 0 }];
      let cx = 0, cy = 0;
      for (let k = 0; k < 4; k++) { cx += Math.cos(a) * (14 + Math.random() * 18) * (Math.random() < 0.5 ? -1 : 1); cy += (Math.random() - 0.5) * 10; pts.push({ x: cx, y: cy }); }
      segs.push(pts);
    }
    this.g.cracks.push({ x, y, segs, life: 260, maxLife: 260 });
  }

  drawCrack(ctx, c) {
    ctx.save(); ctx.translate(c.x, c.y); ctx.scale(1, 0.35);
    ctx.globalAlpha = Math.min(1, c.life / 80);
    ctx.strokeStyle = '#0c0906'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    for (const pts of c.segs) { ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(255,155,71,.35)'; ctx.lineWidth = 1.6;
    for (const pts of c.segs) { ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.stroke(); }
    ctx.restore();
  }

  drawWave(ctx, w, t) {
    ctx.save(); ctx.translate(w.x, 0);
    ctx.globalCompositeOperation = 'lighter';
    const a = Math.min(1, w.life / 30);
    ctx.fillStyle = `rgba(232,185,85,${0.5 * a})`;
    ctx.beginPath(); ctx.ellipse(0, -8, 34, 26, 0, Math.PI, 0); ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = `rgba(90,74,51,${a})`;
    for (let i = 0; i < 4; i++) {
      const rx = (i - 1.5) * 16, rh = 14 + Math.sin(t * 0.03 + i) * 5;
      ctx.beginPath();
      ctx.moveTo(rx - 8, 0); ctx.lineTo(rx, -rh - 14); ctx.lineTo(rx + 8, 0);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }

  update() {
    for (let i = this.parts.length - 1; i >= 0; i--) {
      const p = this.parts[i];
      p.life--;
      p.vy = (p.vy || 0) + (p.grav || 0);
      p.x += p.vx || 0; p.y += p.vy || 0;
      if (p.rot !== undefined) p.rot += p.vr;
      if (p.type === 'rock' && p.y > 0) { p.y = 0; p.vy *= -0.4; p.vx *= 0.6; }
      if (p.life <= 0) this.parts.splice(i, 1);
    }
  }

  render(ctx) {
    for (const p of this.parts) {
      const k = p.life / p.maxLife;
      ctx.globalAlpha = Math.min(1, k * 1.4);
      switch (p.type) {
        case 'spark':
          ctx.globalCompositeOperation = 'lighter';
          ctx.strokeStyle = p.color; ctx.lineWidth = p.size * k + 0.5;
          ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 2, p.y - p.vy * 2); ctx.stroke();
          ctx.globalCompositeOperation = 'source-over';
          break;
        case 'flash': {
          ctx.globalCompositeOperation = 'lighter';
          const g = ctx.createRadialGradient(p.x, p.y, 1, p.x, p.y, p.size * (1.4 - k * 0.4));
          g.addColorStop(0, p.color); g.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.fillStyle = g;
          ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (1.4 - k * 0.4), 0, 7); ctx.fill();
          ctx.globalCompositeOperation = 'source-over';
          break;
        }
        case 'dust': {
          ctx.fillStyle = `rgba(150,125,92,${0.3 * k})`;
          ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (1.6 - k * 0.6), 0, 7); ctx.fill();
          break;
        }
        case 'rock':
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
          ctx.fillStyle = '#6b5b44';
          ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
          ctx.restore();
          break;
        case 'shard':
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
          ctx.globalCompositeOperation = 'lighter';
          ctx.fillStyle = p.color;
          ctx.beginPath(); ctx.moveTo(0, -p.size); ctx.lineTo(p.size * 0.5, p.size); ctx.lineTo(-p.size * 0.5, p.size);
          ctx.closePath(); ctx.fill();
          ctx.restore(); ctx.globalCompositeOperation = 'source-over';
          break;
        case 'heal':
          ctx.globalCompositeOperation = 'lighter';
          ctx.fillStyle = '#a4e86b';
          ctx.beginPath(); ctx.arc(p.x, p.y, p.size * k + 1, 0, 7); ctx.fill();
          ctx.globalCompositeOperation = 'source-over';
          break;
        case 'beam': {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.translate(p.x, p.y);
          const bl = 400, bh = p.size * (0.4 + k * 0.6);
          const bg = ctx.createLinearGradient(0, 0, p.dir * bl, 0);
          bg.addColorStop(0, '#ffffff'); bg.addColorStop(0.25, p.color); bg.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.fillStyle = bg;
          ctx.beginPath();
          ctx.moveTo(0, -bh / 2);
          ctx.lineTo(p.dir * bl, -bh * 0.12);
          ctx.lineTo(p.dir * bl, bh * 0.12);
          ctx.lineTo(0, bh / 2);
          ctx.closePath(); ctx.fill();
          // هستهٔ سفید
          ctx.fillStyle = 'rgba(255,255,255,' + (0.8 * k) + ')';
          ctx.fillRect(0, -bh * 0.14, p.dir * bl * 0.9, bh * 0.28);
          ctx.restore();
          ctx.globalCompositeOperation = 'source-over';
          break;
        }
        case 'ring': {
          ctx.globalCompositeOperation = 'lighter';
          const r = p.size + (1 - k) * 300;
          ctx.strokeStyle = p.color; ctx.lineWidth = 6 * k + 1;
          ctx.save(); ctx.scale(1, 0.35);
          ctx.beginPath(); ctx.arc(p.x, p.y / 0.35, r, 0, 7); ctx.stroke();
          ctx.restore(); ctx.globalCompositeOperation = 'source-over';
          break;
        }
      }
    }
    ctx.globalAlpha = 1;
  }
};
