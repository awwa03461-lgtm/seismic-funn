/* ============================================================
   character.js — کلاس Fighter + رندر رویه‌ای گولم سنگی
   شخصیت کاملاً با کد رسم می‌شود (الهام از تصویر مرجع: بدن بلوکی
   سنگی، چشم‌های درخشان، خزه و گلِ کوچک روی سر، پرچم سبز مارپیچ).
   برای جایگزینی با اسپرایت/مدل واقعی فقط کافی است متد render()
   را عوض کنید — منطق مبارزه دست‌نخورده می‌ماند.
   ============================================================ */
window.GA = window.GA || {};

/* ------------ جدول حرکات (فریم بر پایهٔ 60fps) ------------ */
/* cancel: فشردن حرکت مجاز در پنجرهٔ فعال/ریکاوری، انیمیشن را قطع و حملهٔ بعدی را
   شروع می‌کند (زنجیرهٔ کمبو). فقط وقتی ضربه خورده باشد (hitLanded) کار می‌کند،
   پس اسپم بی‌هدف جواب نمی‌دهد — این چیزی است که کمبو را «مهارت» می‌کند. */
GA.MOVES = {
  light:  { name:'مشت سریع',   startup: 5, active: 4, recovery: 9,  dmg: 5,  kb: 2.4, hitstun: 15, hitstop: 3, shake: 2, energy: 8,  high: true, cancelInto:['light','heavy','kick','special','ultimate','surge'] },
  heavy:  { name:'مشت سنگین',  startup:13, active: 5, recovery:17,  dmg:11,  kb: 5.5, hitstun: 24, hitstop: 8, shake: 8, energy: 14, high: true, crackFloor: true, cancelInto:['kick','slam','special','ultimate','surge'] },
  kick:   { name:'لگد سنگی',   startup: 8, active: 5, recovery:13,  dmg: 8,  kb: 4.5, hitstun: 18, hitstop: 5, shake: 4, energy: 10, cancelInto:['heavy','special','boulder','ultimate','surge'] },
  boulder:{ name:'یورش تخته‌سنگ',startup: 6, active:10, recovery:14, dmg: 9,  kb: 7.5, hitstun: 22, hitstop: 6, shake: 6, energy: 12, launch:.4, rush: 10, cancelInto:['special','ultimate','surge'] },
  slam:   { name:'کوبش زمین',  startup:18, active: 4, recovery:24,  dmg: 6,  kb: 4,   hitstun: 20, hitstop: 6, shake:10, energy: 10, wave: true, cancelInto:['special','ultimate','surge'] },
  burst:  { name:'انفجار کریستالی', startup:14, active: 6, recovery:22, dmg:14, kb: 8, hitstun: 30, hitstop:10, shake:10, energy: 0, cost: 50, launch: 1, cancelInto:['ultimate','surge'] },
  throw_: { name:'گرفتن',      startup: 6, active: 3, recovery:16,  dmg:12,  kb: 9,   hitstun: 40, hitstop: 6, shake: 9, energy: 12, grab: true },
  ult:    { name:'Mountain Wrath', startup:34, active: 8, recovery:34, dmg:25, kb:12, hitstun: 50, hitstop:14, shake:16, energy: 0, cost:100, ult: true },
  surge:  { name:'Radiant Surge', startup:28, active: 6, recovery:26,  dmg:18,  kb:15,  hitstun: 40, hitstop:12, shake:12, energy: 0, costSurge:100, launch: 1 }
};

/* روستر: هر شخصیت ۵ وریانت رنگ دارد (وریانت‌های ۰..۴ = مراحل آرکید) */
GA.CHARACTERS = {
  rocky: {
    name: 'ROCKY', style: 'golem',
    variants: [
      { base:'#d9c7a2', dark:'#8f7c5c', light:'#f2e8d2', moss:'#7fa03a', mossD:'#4e6b22',
        eye:'#8ff4ea', cloth:'#7a9440', clothD:'#55702a', gold:'#c9a24b', rune:'#a8b878', flower:'#ffd24a' },
      { base:'#83808c', dark:'#4d4a56', light:'#b3b0be', moss:'#6f9a7d', mossD:'#486950',
        eye:'#ffb347', cloth:'#9a4f3a', clothD:'#6d3526', gold:'#b58a3e', rune:'#d8b48a', flower:'#ff8a5c' },
      { base:'#6f8a72', dark:'#3f5443', light:'#a3c2a6', moss:'#a8b845', mossD:'#6d7a28',
        eye:'#ffd76b', cloth:'#4f7a8a', clothD:'#345561', gold:'#c9a24b', rune:'#d5e0b0', flower:'#ff8ad0' },
      { base:'#5c4f66', dark:'#332a3b', light:'#8f7f9c', moss:'#7a5f9a', mossD:'#4e3a6b',
        eye:'#ff5c5c', cloth:'#3a3050', clothD:'#241d33', gold:'#8f78c9', rune:'#c9b8e8', flower:'#c86bff' },
      { base:'#b09045', dark:'#6d5620', light:'#e6cf8a', moss:'#c9a24b', mossD:'#8a6a2e',
        eye:'#ffffff', cloth:'#8a2e2e', clothD:'#5c1d1d', gold:'#ffe9a0', rune:'#fff3d0', flower:'#ff4a4a' }
    ]
  },
  rivet: {
    name: 'RIVET', style: 'mecha',
    /* وریانت‌های ۰..۴ = رنگ حریف در مراحل ۱..۵ آرکید */
    variants: [
      { armor:'#ded2ba', armorD:'#a89778', armorL:'#f2ead8', plate:'#7a4a30', plateD:'#4f2e1c', plateL:'#9a6242',
        hood:'#6d4230', hoodD:'#472a1e', hair:'#5c3a22', hairD:'#3d2615', face:'#f0e0c8', faceD:'#c9ae8a',
        glow:'#ff9ec4', metal:'#3a2f28', eye:'#ff9ec4', gold:'#c9a24b' },
      { armor:'#9aa2ac', armorD:'#5f6670', armorL:'#c6ccd4', plate:'#3d4a5a', plateD:'#26303d', plateL:'#54687e',
        hood:'#324050', hoodD:'#1f2a36', hair:'#2e2620', hairD:'#1c1712', face:'#e6dcc8', faceD:'#b8a888',
        glow:'#8ff4ea', metal:'#20262c', eye:'#8ff4ea', gold:'#8fa8b8' },
      { armor:'#b8c49a', armorD:'#7c8a5c', armorL:'#dde6c4', plate:'#3f6b45', plateD:'#2a4a2f', plateL:'#578a5e',
        hood:'#35563a', hoodD:'#223a26', hair:'#8a6240', hairD:'#5c3f27', face:'#f0e0c8', faceD:'#c9ae8a',
        glow:'#ffd76b', metal:'#2a3324', eye:'#ffd76b', gold:'#c9a24b' },
      { armor:'#5a5560', armorD:'#38343f', armorL:'#847e8c', plate:'#7a2e2e', plateD:'#541d1d', plateL:'#9a4444',
        hood:'#4a1f1f', hoodD:'#2e1212', hair:'#1c1712', hairD:'#0d0a08', face:'#d8c8b0', faceD:'#a8987e',
        glow:'#ff5c5c', metal:'#1c1820', eye:'#ff5c5c', gold:'#8a5c5c' },
      { armor:'#e6cf8a', armorD:'#b09045', armorL:'#fff3d0', plate:'#4a3070', plateD:'#31204c', plateL:'#6a4a9a',
        hood:'#3a2656', hoodD:'#241738', hair:'#efe4cd', hairD:'#b8a888', face:'#f2e8d2', faceD:'#c9b895',
        glow:'#ffffff', metal:'#2c2338', eye:'#ffffff', gold:'#ffe9a0' }
    ]
  },
  jasper: {
    name: 'JASPER', style: 'scrapper',
    variants: [
      { hood:'#6d4a2e', hoodD:'#4a3120', hoodL:'#8a6240', pants:'#3a2d22', pantsD:'#241b13',
        hair:'#5c3a22', hairD:'#3d2615', skin:'#e8b98a', skinD:'#c98f5f',
        sash:'#7a3b28', sashD:'#54281b', rune:'#e6d2a8', metal:'#c4c4cc', boot:'#7a5636', wrap:'#cbb9a0',
        eye:'#ffd76b', cloth:'#7a3b28', gold:'#c9a24b' },
      { hood:'#3f6b45', hoodD:'#2a4a2f', hoodL:'#5a8a60', pants:'#26332a', pantsD:'#161f19',
        hair:'#2e2620', hairD:'#1c1712', skin:'#e8b98a', skinD:'#c98f5f',
        sash:'#8a6a2e', sashD:'#5d451d', rune:'#e6d2a8', metal:'#c4c4cc', boot:'#4a3a26', wrap:'#c2c9b0',
        eye:'#a4e86b', cloth:'#8a6a2e', gold:'#c9a24b' },
      { hood:'#3d5a7a', hoodD:'#293e56', hoodL:'#5878a0', pants:'#26303d', pantsD:'#161d26',
        hair:'#8a6240', hairD:'#5c3f27', skin:'#e8b98a', skinD:'#c98f5f',
        sash:'#2e6b6b', sashD:'#1d4a4a', rune:'#d0e6e6', metal:'#c4c4cc', boot:'#3d4a5a', wrap:'#b0c2cb',
        eye:'#8ff4ea', cloth:'#2e6b6b', gold:'#b58a3e' },
      { hood:'#7a2e2e', hoodD:'#541d1d', hoodL:'#a04545', pants:'#2e2020', pantsD:'#1a1010',
        hair:'#1c1712', hairD:'#0d0a08', skin:'#e8b98a', skinD:'#c98f5f',
        sash:'#3a3050', sashD:'#241d33', rune:'#e8c9c9', metal:'#c4c4cc', boot:'#4a2626', wrap:'#cbb0b0',
        eye:'#ff5c5c', cloth:'#3a3050', gold:'#c9a24b' },
      { hood:'#4a3070', hoodD:'#31204c', hoodL:'#6a4a9a', pants:'#26203a', pantsD:'#151122',
        hair:'#e6cf8a', hairD:'#b09045', skin:'#e8b98a', skinD:'#c98f5f',
        sash:'#8a6a2e', sashD:'#5d451d', rune:'#ffe9a0', metal:'#ffe9a0', boot:'#3a3050', wrap:'#d8cce8',
        eye:'#ffffff', cloth:'#8a6a2e', gold:'#ffe9a0' }
    ]
  }
};

/* =========================== FIGHTER =========================== */
GA.Fighter = class Fighter {
  constructor(idx, charKey, variant, x, facing) {
    this.idx = idx;
    this.charKey = charKey;
    this.char = GA.CHARACTERS[charKey];
    this.style = this.char.style;
    this.name = this.char.name;
    this.pal = this.char.variants[variant % this.char.variants.length];
    this.reset(x, facing);
    this.roundsWon = 0;
    this.isAI = false;
    this.seed = idx * 137 + 17 + (charKey === 'jasper' ? 51 : 0);
  }

  setVariant(v) { this.pal = this.char.variants[v % this.char.variants.length]; }

  reset(x, facing) {
    this.x = x; this.y = 0;               // y=0 سطح زمین، بالا منفی
    this.vx = 0; this.vy = 0;
    this.facing = facing;
    this.hp = 100; this.maxHp = 100;
    this.energy = 0; this.maxEnergy = 100;
    if (this.surge === undefined) this.surge = 0;   // متر سرج بین راندها حفظ می‌شود
    this.maxSurge = 100;
    this.state = 'idle'; this.t = 0;      // شمارندهٔ فریم در وضعیت فعلی
    this.move = null;                     // حرکت فعال
    this.hitLanded = false;
    this.blocking = false; this.crouching = false;
    this.hitstun = 0; this.blockstun = 0;
    this.invuln = 0;
    this.comboOn = 0;                     // کمبوی خوردهٔ روی این مبارز
    this.scale = 1; this.targetScale = 1; // برای Ultimate
    this.flash = 0; this.healT = 0;
    this.grabbed = null;
    this.airborne = false;
    this.dead = false;
    this.walkPhase = 0;
  }

  get busy() { return ['attack','hitstun','launched','knockdown','getup','throwing','thrown','heal','dead','victory','defeat'].includes(this.state); }
  get onGround() { return this.y >= -0.5; }

  hurtbox() {
    const s = this.scale, h = this.crouching ? 150 * s : 215 * s, w = 74 * s;
    return { x: this.x - w / 2, y: this.y - h, w, h };
  }

  // هیت‌باکس حملهٔ فعال
  hitbox() {
    if (this.state !== 'attack' || !this.move) return null;
    const m = this.move, ph = this.t - m.startup;
    if (this.moveKey === 'ult') { // فقط پنجرهٔ کوتاه بعد از فرود
      if (!this._ultSlammed || this.t - this._ultT >= m.active) return null;
    } else if (ph < 0 || ph >= m.active) return null;
    const s = this.scale, f = this.facing;
    // ox = فاصلهٔ مرکز جعبه از مبارز در جهت نگاه، oy = مرکز عمودی (منفی = بالا)
    let ox, oy, bw, bh;
    switch (this.moveKey) {
      case 'kick':    ox =  78; oy =  -60; bw = 100; bh =  62; break;
      case 'slam':    ox =  75; oy =  -40; bw = 130; bh =  82; break;
      case 'boulder': ox =  65; oy = -105; bw = 105; bh = 155; break;
      case 'burst':   ox =  85; oy = -105; bw = 155; bh = 195; break;
      case 'ult':     ox =   0; oy = -110; bw = 360; bh = 225; break;
      case 'throw_':  ox =  62; oy = -100; bw =  75; bh = 145; break;
      case 'surge':   ox = 210; oy = -130; bw = 340; bh = 110; break;
      case 'heavy':   ox =  90; oy = -140; bw = 110; bh =  60; break;
      default:        ox =  85; oy = -150; bw = 100; bh =  52; break; // light
    }
    ox *= s; oy *= s; bw *= s; bh *= s;
    return { x: this.x + f * ox - bw / 2, y: this.y + oy - bh / 2, w: bw, h: bh, move: m, key: this.moveKey };
  }

  startAttack(key) {
    const m = GA.MOVES[key];
    if (!m) return false;
    if (m.cost && this.energy < m.cost) return false;
    if (m.costSurge && this.surge < m.costSurge) return false;
    if (m.cost) this.energy -= m.cost;
    if (m.costSurge) this.surge = 0;
    // اگر این حمله از دل حملهٔ قبلی «کنسل» شده، شمارندهٔ زنجیره را نگه دار
    const chained = this.state === 'attack';
    this.state = 'attack'; this.moveKey = key; this.move = m;
    this.t = 0; this.hitLanded = false; this._connected = false;
    this.chainCount = chained ? (this.chainCount || 1) + 1 : 1;
    this.vx = m.rush ? this.facing * m.rush : this.vx * 0.3;
    if (key === 'ult') { this.targetScale = 1.55; this.invuln = m.startup; GA.Audio.play('rumble', 1.2); }
    else GA.Audio.play('whoosh');
    return true;
  }

  // آیا اکنون می‌توان حملهٔ فعلی را کنسل کرد؟ (ضربه خورده + وارد پنجرهٔ فعال شده)
  canCancelNow() {
    if (this.state !== 'attack' || !this.move) return false;
    if (!this._connected) return false;             // فقط بعد از برخورد موفق
    return this.t >= this.move.startup;             // از شروع پنجرهٔ فعال به بعد
  }

  // تلاش برای کنسل به یک حرکت مجاز بر اساس ورودی؛ true اگر انجام شد
  tryCancel(inp) {
    if (!inp || !this.canCancelNow()) return false;
    const allow = this.move.cancelInto || [];
    // اولویت: قوی‌ترین گزینهٔ ممکن
    if (inp.pressed.ultimate && allow.includes('ultimate') && this.startAttack('ult')) return true;
    if (inp.pressed.surge && allow.includes('surge') && this.startAttack('surge')) { GA.Audio.play('chime', 1400); return true; }
    if (inp.pressed.special && allow.includes('special')) {
      if (this.startAttack('burst')) { GA.Audio.play('chime', 980); return true; }
    }
    if ((inp.pressed.heavy && inp.held.down) && allow.includes('slam') && this.startAttack('slam')) return true;
    if (inp.pressed.heavy && allow.includes('heavy') && this.startAttack('heavy')) return true;
    if (inp.pressed.kick && allow.includes('kick') && this.startAttack('kick')) return true;
    if (inp.pressed.light && allow.includes('light') && this.startAttack('light')) return true;
    if (inp.pressed.kick && allow.includes('boulder') && this.startAttack('boulder')) return true;
    return false;
  }

  /* ---------------- به‌روزرسانی هر فریم ---------------- */
  update(input, foe, game) {
    this.t++;
    if (this.flash > 0) this.flash--;
    if (this.invuln > 0) this.invuln--;
    // سرج به‌آهستگی خودش پر می‌شود (~۴۵ ثانیه)
    if (!this.dead) this.surge = Math.min(this.maxSurge, this.surge + 0.037);
    this.scale += (this.targetScale - this.scale) * 0.12;

    // فیزیک
    const grav = 0.72;
    if (!this.onGround || this.vy < 0) { this.vy += grav; this.y += this.vy; }
    if (this.y > 0) { // فرود
      this.y = 0; 
      if (this.state === 'launched') { this.setState('knockdown'); game.fx.dust(this.x, 0, 10); GA.Audio.play('thud', 1.1); }
      else if (this.state === 'jump') this.setState('idle');
      this.vy = 0;
    }
    this.x += this.vx;
    this.vx *= this.onGround ? 0.82 : 0.985;
    this.x = Math.max(game.arena.left + 40, Math.min(game.arena.right - 40, this.x));

    // چرخش خودکار به سمت حریف
    if (['idle','walk','crouch','block'].includes(this.state) && foe)
      this.facing = foe.x >= this.x ? 1 : -1;

    switch (this.state) {
      case 'hitstun':
        if (--this.hitstun <= 0) { this.comboOn = 0; this.setState('idle'); }
        break;
      case 'blockstun':
        if (--this.blockstun <= 0) this.setState('idle');
        break;
      case 'launched': break; // تا فرود
      case 'knockdown':
        if (this.t > 42) { this.setState('getup'); this.invuln = 30; }
        break;
      case 'getup':
        if (this.t > 26) this.setState('idle');
        break;
      case 'attack': this.updateAttack(foe, game); break;
      case 'heal':
        if (this.t % 12 === 0 && this.hp < this.maxHp) {
          this.hp = Math.min(this.maxHp, this.hp + 2);
          game.fx.healMotes(this.x, this.y - 120 * this.scale);
        }
        if (this.t > 66) this.setState('idle');
        break;
      case 'thrown': break; // کنترل توسط پرتاب‌کننده
      case 'throwing': if (this.t > 60) this.setState('idle'); break;
      case 'dead': case 'victory': case 'defeat': return;
      default: this.updateNeutral(input, foe, game);
    }
  }

  updateNeutral(inp, foe, game) {
    if (!inp) { this.setIdleish(); return; }
    const fwd = this.facing;
    this.crouching = inp.held.down && this.onGround;
    // دفاع: پایین یا عقب‌نگه‌داشتن هنگام حملهٔ حریف
    const backHeld = (fwd === 1 && inp.held.left) || (fwd === -1 && inp.held.right);
    this.blocking = this.onGround && (this.crouching || backHeld) && foe && foe.state === 'attack' ? true
                  : this.crouching && !inp.held.left && !inp.held.right;

    // دَش
    if (inp.dash && this.onGround && !this.crouching) {
      this.vx = inp.dash * 13; this.setState('dash');
      game.fx.dust(this.x, 0, 5); GA.Audio.play('whoosh');
      return;
    }
    if (this.state === 'dash') {
      if (Math.abs(this.vx) < 3) this.setState('idle');
      // دَش + حمله = یورش تخته‌سنگ
      if (inp.pressed.light || inp.pressed.heavy || inp.pressed.kick) { this.startAttack('boulder'); return; }
      return;
    }

    // پرش
    if (inp.pressed.up && this.onGround) {
      this.vy = -14.2; this.y = -0.6; this.setState('jump');
      game.fx.dust(this.x, 0, 6); return;
    }

    // ==== حمله‌ها ====
    if (this.onGround) {
      if (inp.pressed.ultimate) { if (this.startAttack('ult')) return; }
      if (inp.pressed.surge) { if (this.startAttack('surge')) { GA.Audio.play('chime', 1400); return; } }
      if (inp.pressed.special) {
        if (inp.held.down) { if (this.energy >= 30) { this.energy -= 30; this.setState('heal'); GA.Audio.play('heal'); } return; }
        if (this.startAttack('burst')) { GA.Audio.play('chime', 980); return; }
        return;
      }
      if (inp.pressed.light && inp.held.heavy || inp.pressed.heavy && inp.held.light) { this.startAttack('throw_'); return; }
      if (inp.pressed.heavy) { this.startAttack(inp.held.down ? 'slam' : 'heavy'); return; }
      if (inp.pressed.light) { this.startAttack('light'); return; }
      if (inp.pressed.kick)  { this.startAttack('kick'); return; }
    }

    // حرکت
    if (this.onGround && !this.crouching) {
      let mv = 0;
      if (inp.held.left) mv -= 1;
      if (inp.held.right) mv += 1;
      if (mv !== 0) {
        const speed = (mv === fwd ? 3.4 : 2.7) * (this.scale > 1.2 ? 1.3 : 1);
        this.x += mv * speed;
        this.setState('walk'); this.walkPhase += 0.16 * mv * fwd;
      } else this.setIdleish();
    } else if (this.onGround) this.setState('crouch');
  }

  setIdleish() { if (!['jump'].includes(this.state)) this.setState(this.crouching ? 'crouch' : 'idle'); }

  updateAttack(foe, game) {
    const m = this.move, total = m.startup + m.active + m.recovery;
    // کنسل کمبو: اگر ضربه خورده و بازیکن حرکت مجاز فشرد، انیمیشن را قطع کن
    if (this.tryCancel(this._inp)) { game.fx.cancelPop(this.x, this.y - 150 * this.scale); return; }
    // افکت‌های لحظهٔ فعال‌شدن
    if (this.t === m.startup) {
      if (m.wave) { // موج ضربهٔ زمین
        game.spawnWave(this); GA.Audio.play('crack', 1.2); game.shake(m.shake);
        game.fx.groundCrack(this.x + this.facing * 40, 0);
      }
      if (this.moveKey === 'burst') { game.fx.crystalBurst(this.x + this.facing * 60 * this.scale, this.y - 130 * this.scale, this.pal.eye); GA.Audio.play('chime', 1200); }
      if (this.moveKey === 'ult') {
        this.vy = -17; this.y = -1; GA.Audio.play('rumble', 1);
      }
      if (this.moveKey === 'surge') {
        game.fx.beam(this.x + this.facing * 40 * this.scale, this.y - 130 * this.scale, this.facing, this.pal.eye);
        game.shake(9); game.slowmo(0.4, 260);
        GA.Audio.play('chime', 1600); GA.Audio.play('rumble', 0.8);
      }
      if (m.crackFloor) GA.Audio.play('whoosh');
    }
    // فرود Ultimate: شوک بزرگ
    if (this.moveKey === 'ult' && this.t > m.startup && this.onGround && !this._ultSlammed) {
      this._ultSlammed = true; this._ultT = this.t;
      game.ultimateImpact(this);
    }
    // اولتیمیت تا فرود تمام نمی‌شود
    if (this.moveKey === 'ult' && !this._ultSlammed) { if (this.t >= total) this.t = total - 1; return; }
    if (this.t >= total) {
      this._ultSlammed = false;
      if (this.moveKey === 'ult') this.targetScale = 1;
      this.setState('idle'); this.move = null;
    }
  }

  /* ---------------- دریافت ضربه ---------------- */
  takeHit(m, attacker, game, blocked) {
    if (this.invuln > 0 || this.state === 'knockdown' || this.state === 'getup') return false;
    const dir = attacker.x <= this.x ? 1 : -1;
    if (blocked) {
      const chip = Math.max(1, Math.round(m.dmg * 0.12));
      this.hp = Math.max(0, this.hp - chip);
      this.energy = Math.min(this.maxEnergy, this.energy + 4);
      this.state = 'blockstun'; this.blockstun = Math.round(m.hitstun * 0.55); this.t = 0;
      this.vx = dir * m.kb * 0.6;
      GA.Audio.play('block'); game.fx.blockSpark(this.x + -dir * 30, this.y - 140 * this.scale);
      game.shake(2);
      return false;
    }
    // مقیاس کمبو: کاهش تدریجی خسارت، شیب تندتر بعد از ۵ ضربه، کف ۳۰٪
    this.comboOn++;
    const decay = this.comboOn <= 5 ? 0.9 : 0.8;
    const scale = Math.max(0.3, Math.pow(decay, this.comboOn - 1));
    const dmg = Math.max(1, Math.round(m.dmg * scale));
    this.hp = Math.max(0, this.hp - dmg);
    this.flash = 6;
    attacker.energy = Math.min(attacker.maxEnergy, attacker.energy + (m.energy || 8));
    this.energy = Math.min(this.maxEnergy, this.energy + 3);

    if (m.grab) { // پرتاب سینمایی
      this.state = 'thrown'; this.t = 0; this.vx = 0; this.vy = 0;
      attacker.grabbed = this;
    } else if (m.launch || (!this.onGround)) {
      this.state = 'launched'; this.t = 0;
      this.vy = -8 - m.kb * 0.6; this.vx = dir * m.kb; this.y -= 1;
    } else {
      this.state = 'hitstun'; this.t = 0; this.hitstun = m.hitstun;
      this.vx = dir * m.kb;
    }
    if (this.hp <= 0 && this.state !== 'launched') {
      this.state = 'launched'; this.vy = -9; this.vx = dir * (m.kb + 3); this.y -= 1;
    }
    return true;
  }

  setState(s) { this.state = s; this.t = 0; }

  /* ============================================================
     رندر گولم — تمام قطعات با کد رسم می‌شوند
     ============================================================ */
  render(ctx, time) {
    const p = this.pal, s = this.scale;
    ctx.save();
    ctx.translate(this.x, this.y);

    // سایهٔ نرم روی زمین
    const airH = Math.max(0, -this.y);
    ctx.save();
    ctx.translate(0, -this.y);
    ctx.scale(1, 0.28);
    const shR = 80 * s * (1 - Math.min(0.5, airH / 500));
    const g = ctx.createRadialGradient(0, 0, 8, 0, 0, shR);
    g.addColorStop(0, 'rgba(0,0,0,.45)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, shR, 0, 7); ctx.fill();
    ctx.restore();

    ctx.scale(this.facing * s, s);

    const pose = this.computePose(time);
    ctx.translate(0, pose.bob - pose.crouch * 42);
    ctx.rotate(pose.lean);

    if (this.style === 'mecha') {
      this.mArm(ctx, pose.armB, true, pose);
      this.mLeg(ctx, -1, pose);
      this.mTorso(ctx, pose, time);
      this.mLeg(ctx, 1, pose);
      this.mHead(ctx, pose, time);
      this.mArm(ctx, pose.armF, false, pose);
    } else if (this.style === 'scrapper') {
      this.sArm(ctx, pose.armB, true, pose);
      this.sLeg(ctx, -1, pose);
      this.sTorso(ctx, pose, time);
      this.sLeg(ctx, 1, pose);
      this.sHead(ctx, pose, time);
      this.sArm(ctx, pose.armF, false, pose);
    } else {
      this.drawArm(ctx, pose.armB, true, pose);   // بازوی عقب
      this.drawLeg(ctx, -1, pose);                // پای عقب
      this.drawTorso(ctx, pose, time);
      this.drawLeg(ctx, 1, pose);                 // پای جلو
      this.drawHead(ctx, pose, time);
      this.drawArm(ctx, pose.armF, false, pose);  // بازوی جلو
    }

    // فلاش سفید هنگام ضربه‌خوردن
    if (this.flash > 0) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = this.flash / 6 * 0.55;
      ctx.fillStyle = '#fff';
      ctx.fillRect(-90, -240, 180, 240);
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    }
    ctx.restore();
  }

  /* ---------- محاسبهٔ ژست بر اساس وضعیت ---------- */
  computePose(time) {
    const T = this.t;
    const pose = {
      bob: Math.sin(time * 0.003 + this.idx * 2) * 2.2,
      lean: 0, crouch: 0,
      armF: { ang: 0.9, reach: 0.32 },  // زاویه بر حسب رادیان از افق (مثبت=پایین)
      armB: { ang: 1.05, reach: 0.3 },
      stepF: 6, stepB: -6, feetY: 0,
      guard: 0, fistGlow: 0, eyesBoost: 0, headTilt: 0
    };
    const ease = x => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);

    switch (this.state) {
      case 'walk': {
        const ph = this.walkPhase;
        pose.stepF = Math.sin(ph) * 20 + 4;
        pose.stepB = -Math.sin(ph) * 20 - 4;
        pose.bob += Math.abs(Math.cos(ph)) * -4;
        pose.armF.ang = 0.9 + Math.sin(ph) * 0.15;
        pose.armB.ang = 1.0 - Math.sin(ph) * 0.15;
        break;
      }
      case 'dash':
        pose.lean = -0.22; pose.stepF = 26; pose.stepB = -22;
        pose.armF = { ang: 0.4, reach: 0.5 }; pose.armB = { ang: 1.5, reach: 0.4 };
        break;
      case 'jump':
        pose.feetY = -34; pose.stepF = 10; pose.stepB = -14;
        pose.armF = { ang: -0.4, reach: 0.5 }; pose.armB = { ang: 1.9, reach: 0.4 };
        break;
      case 'crouch': pose.crouch = 1; pose.armF.ang = 0.6; break;
      case 'block': case 'blockstun':
        pose.guard = 1; pose.crouch = this.crouching ? 1 : 0.15;
        pose.armF = { ang: -0.5, reach: 0.18 }; pose.armB = { ang: -0.2, reach: 0.22 };
        pose.lean = 0.06;
        break;
      case 'hitstun':
        pose.lean = 0.28; pose.headTilt = 0.3;
        pose.armF = { ang: 1.4, reach: 0.2 }; pose.armB = { ang: 1.6, reach: 0.2 };
        break;
      case 'launched':
        pose.lean = -0.7 - Math.min(0.6, T * 0.02); pose.feetY = -20;
        pose.armF = { ang: -1.2, reach: 0.5 }; pose.armB = { ang: 2.2, reach: 0.5 };
        break;
      case 'knockdown':
        pose.crouch = 1.9; pose.lean = -1.35; pose.bob = 26;
        pose.armF = { ang: 0.3, reach: 0.5 }; pose.armB = { ang: 0.5, reach: 0.4 };
        break;
      case 'getup': {
        const k = ease(T / 26);
        pose.crouch = 1.9 - k * 1.9; pose.lean = -1.35 + k * 1.35; pose.bob = 26 - k * 26;
        break;
      }
      case 'thrown':
        pose.lean = -1.1; pose.feetY = -26;
        break;
      case 'heal':
        pose.crouch = 0.65; pose.guard = 0.4; pose.eyesBoost = 1;
        pose.armF = { ang: 0.2, reach: 0.15 }; pose.armB = { ang: 0.35, reach: 0.15 };
        break;
      case 'victory':
        pose.armF = { ang: -1.35, reach: 0.85 }; pose.armB = { ang: 1.2, reach: 0.3 };
        pose.bob += Math.sin(time * 0.008) * 3; pose.eyesBoost = 1;
        break;
      case 'defeat': case 'dead':
        pose.crouch = 1.6; pose.lean = -0.5; pose.bob = 18; pose.headTilt = 0.5;
        pose.armF = { ang: 0.9, reach: 0.4 }; pose.armB = { ang: 1, reach: 0.4 };
        break;
      case 'attack': this.attackPose(pose, ease); break;
    }
    return pose;
  }

  attackPose(pose, ease) {
    const m = this.move; if (!m) return;
    const T = this.t;
    const wind = Math.min(1, T / m.startup);                       // آماده‌سازی
    const act = T < m.startup ? 0 : Math.min(1, (T - m.startup) / m.active); // اجرا
    const rec = T < m.startup + m.active ? 0 : (T - m.startup - m.active) / m.recovery;
    const ext = T < m.startup ? -wind * 0.4                         // عقب‌کشیدن
              : rec > 0 ? 1 - ease(rec) : 1;                        // اکستنشن مشت

    switch (this.moveKey) {
      case 'light':
        pose.armF = { ang: 0.05, reach: 0.3 + ext * 0.75 };
        pose.lean = -0.06 * ext; pose.fistGlow = act ? 0.5 : 0;
        break;
      case 'heavy':
        pose.armB = { ang: 0.02, reach: 0.25 + ext * 0.95 };
        pose.armF = { ang: 1.1 - ext * 0.4, reach: 0.3 };
        pose.lean = -0.16 * ext; pose.stepF = 20; pose.fistGlow = act;
        pose.bob += ext * 2;
        break;
      case 'kick':
        pose.stepF = 10 + ext * 55; pose.feetKick = ext;
        pose.lean = -0.22 * ext; pose.armF = { ang: 1.3, reach: 0.3 };
        break;
      case 'boulder':
        pose.lean = -0.42 * (wind + act) / 1.2;
        pose.armF = { ang: 0.25, reach: 0.35 }; pose.armB = { ang: 0.4, reach: 0.35 };
        pose.stepF = 30; pose.stepB = -26; pose.fistGlow = 0.4;
        break;
      case 'slam':
        if (T < m.startup) { pose.armF = { ang: -1.5 * wind, reach: 0.8 * wind }; pose.armB = { ang: -1.4 * wind, reach: 0.8 * wind }; pose.bob -= wind * 10; }
        else { pose.armF = { ang: 1.15, reach: 0.85 }; pose.armB = { ang: 1.2, reach: 0.85 }; pose.crouch = 0.7; pose.lean = 0.18; }
        break;
      case 'burst':
        pose.guard = 1 - act; pose.eyesBoost = 1;
        pose.armF = { ang: 0.1 + (1 - ext) * -0.6, reach: 0.2 + ext * 0.7 };
        pose.armB = { ang: 0.3 + (1 - ext) * -0.7, reach: 0.2 + ext * 0.7 };
        pose.fistGlow = 1;
        break;
      case 'throw_':
        pose.armF = { ang: 0.15, reach: 0.3 + ext * 0.6 };
        pose.armB = { ang: 0.35, reach: 0.3 + ext * 0.6 };
        break;
      case 'surge': {
        pose.eyesBoost = 1;
        if (T < m.startup) { // جمع‌کردن نور در دست
          pose.armF = { ang: 0.35 - wind * 0.35, reach: 0.2 + wind * 0.5 };
          pose.armB = { ang: 1.2, reach: 0.25 };
          pose.fistGlow = wind * 1.6;            // درخشش فزاینده
          pose.surgeCharge = wind;                // گوی نور در مشت
          pose.lean = -0.05 * wind;
        } else {
          pose.armF = { ang: 0, reach: 1 };
          pose.armB = { ang: 1.6, reach: 0.3 };
          pose.fistGlow = 1.6; pose.lean = -0.14;
        }
        break;
      }
      case 'ult': {
        pose.eyesBoost = 1; pose.fistGlow = 1;
        if (T < m.startup) { pose.armF = { ang: -1.6 * wind, reach: 0.9 }; pose.armB = { ang: -1.5 * wind, reach: 0.9 }; }
        else { pose.armF = { ang: 1.2, reach: 0.95 }; pose.armB = { ang: 1.25, reach: 0.95 }; pose.crouch = 0.5; }
        break;
      }
    }
  }

  /* ---------- ابزار رسم سنگ ---------- */
  rock(ctx, x, y, w, h, seed, opts = {}) {
    const p = this.pal;
    const rnd = n => { const v = Math.sin(seed * 127.1 + n * 311.7) * 43758.5; return v - Math.floor(v); };
    ctx.save(); ctx.translate(x, y);
    ctx.beginPath();
    const N = 9;
    for (let i = 0; i <= N; i++) {
      const a = (i / N) * Math.PI * 2;
      const jit = 1 + (rnd(i) - 0.5) * 0.22;
      const px = Math.cos(a) * (w / 2) * jit, py = Math.sin(a) * (h / 2) * jit;
      i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    }
    ctx.closePath();
    const gr = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
    gr.addColorStop(0, opts.light || p.light);
    gr.addColorStop(0.55, opts.base || p.base);
    gr.addColorStop(1, opts.dark || p.dark);
    ctx.fillStyle = gr; ctx.fill();
    ctx.lineWidth = 2.4; ctx.strokeStyle = p.dark; ctx.stroke();
    // ترک‌ها
    if (!opts.noCrack && w > 26) {
      ctx.strokeStyle = 'rgba(0,0,0,.28)'; ctx.lineWidth = 1.6;
      for (let c = 0; c < 2; c++) {
        ctx.beginPath();
        let cx = (rnd(20 + c) - 0.5) * w * 0.6, cy = (rnd(30 + c) - 0.5) * h * 0.6;
        ctx.moveTo(cx, cy);
        for (let k = 0; k < 3; k++) { cx += (rnd(40 + c * 3 + k) - 0.5) * w * 0.3; cy += (rnd(50 + c * 3 + k) - 0.3) * h * 0.25; ctx.lineTo(cx, cy); }
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  moss(ctx, x, y, r, seed) {
    const p = this.pal;
    for (let i = 0; i < 4; i++) {
      const a = seed * 7 + i * 1.9;
      ctx.fillStyle = i % 2 ? p.moss : p.mossD;
      ctx.beginPath();
      ctx.arc(x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.28, r * (0.55 - i * 0.07), 0, 7);
      ctx.fill();
    }
  }

  drawTorso(ctx, pose, time) {
    const p = this.pal;
    // لگن + کمربند طناب
    this.rock(ctx, 0, -108, 62, 42, this.seed + 4);
    ctx.fillStyle = p.mossD;
    ctx.fillRect(-32, -122, 64, 9);
    ctx.fillStyle = p.moss; ctx.fillRect(-32, -120, 64, 4);
    // سگک شش‌ضلعی طلایی
    ctx.fillStyle = p.gold; ctx.strokeStyle = p.dark; ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + 0.5; const px = Math.cos(a) * 11, py = -117 + Math.sin(a) * 11; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
    ctx.closePath(); ctx.fill(); ctx.stroke();

    // پرچم پارچه‌ای سبز با مارپیچ (تاب‌خوردن با حرکت)
    const sway = Math.sin(time * 0.004 + this.idx) * 4 - this.vx * this.facing * 1.2;
    ctx.beginPath();
    ctx.moveTo(-16, -112);
    ctx.lineTo(16, -112);
    ctx.quadraticCurveTo(14 + sway, -70, 10 + sway, -34);
    ctx.lineTo(sway, -26);
    ctx.lineTo(-10 + sway, -34);
    ctx.quadraticCurveTo(-14 + sway, -70, -16, -112);
    ctx.fillStyle = p.cloth; ctx.fill();
    ctx.strokeStyle = p.clothD; ctx.lineWidth = 2; ctx.stroke();
    // مارپیچ روی پرچم
    ctx.strokeStyle = p.rune; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath();
    for (let a = 0; a < 4.6; a += 0.25) {
      const r = 2.5 + a * 2.6;
      const px = sway * (a / 5) + Math.cos(a + 1) * r, py = -72 + Math.sin(a + 1) * r;
      a ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    }
    ctx.stroke();

    // سینهٔ حجیم (ذوزنقهٔ معکوس)
    this.rock(ctx, 0, -158, 96, 74, this.seed + 1);
    this.rock(ctx, -30, -150, 34, 30, this.seed + 11, { noCrack: true });
    this.rock(ctx, 30, -150, 34, 30, this.seed + 12, { noCrack: true });
    // مارپیچ حکاکی‌شده روی سینه
    ctx.strokeStyle = pose.eyesBoost ? p.eye : p.rune;
    ctx.lineWidth = 4; ctx.lineCap = 'round';
    if (pose.eyesBoost) { ctx.shadowColor = p.eye; ctx.shadowBlur = 14; }
    ctx.beginPath();
    for (let a = 0; a < 4.8; a += 0.22) {
      const r = 2.5 + a * 3.1;
      const px = Math.cos(a) * r, py = -162 + Math.sin(a) * r;
      a ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    }
    ctx.stroke(); ctx.shadowBlur = 0;

    // شانه‌های خزه‌ای
    this.moss(ctx, -46, -190, 26, this.seed + 2);
    this.moss(ctx, 46, -190, 26, this.seed + 3);
  }

  drawHead(ctx, pose, time) {
    const p = this.pal;
    ctx.save();
    ctx.translate(6, -206 + pose.bob * 0.3);
    ctx.rotate(pose.headTilt * this.facing >= 0 ? pose.headTilt : pose.headTilt);
    this.rock(ctx, 0, -18, 44, 52, this.seed + 5, { noCrack: true });
    // فک
    this.rock(ctx, 0, 2, 40, 18, this.seed + 6, { noCrack: true, base: p.dark, light: p.base, dark: '#000' });
    // چشم‌های درخشان خشمگین
    const glow = 0.75 + Math.sin(time * 0.006) * 0.2 + pose.eyesBoost * 0.6;
    ctx.shadowColor = p.eye; ctx.shadowBlur = 16 * glow;
    ctx.fillStyle = p.eye;
    ctx.save(); ctx.translate(11, -22); ctx.rotate(-0.22); ctx.fillRect(-8, -3, 16, 6); ctx.restore();
    ctx.save(); ctx.translate(-11, -22); ctx.rotate(0.22); ctx.fillRect(-8, -3, 16, 6); ctx.restore();
    ctx.shadowBlur = 0;
    // خزهٔ روی سر + گلِ کوچک
    this.moss(ctx, -2, -42, 22, this.seed + 7);
    const fx2 = Math.sin(time * 0.005 + 1) * 3 - this.vx * this.facing;
    ctx.strokeStyle = p.mossD; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(0, -48); ctx.quadraticCurveTo(fx2 * 0.5, -58, fx2, -66); ctx.stroke();
    ctx.fillStyle = p.flower;
    for (let i = 0; i < 5; i++) {
      const a = i / 5 * Math.PI * 2 + time * 0.001;
      ctx.beginPath(); ctx.arc(fx2 + Math.cos(a) * 4.5, -66 + Math.sin(a) * 4.5, 3.4, 0, 7); ctx.fill();
    }
    ctx.fillStyle = '#c96f2e'; ctx.beginPath(); ctx.arc(fx2, -66, 2.6, 0, 7); ctx.fill();
    ctx.restore();
  }

  drawArm(ctx, arm, isBack, pose) {
    const p = this.pal;
    const sx = isBack ? -44 : 44, sy = -184;
    const len = 34 + arm.reach * 62;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(arm.ang * (isBack ? 1 : 1));
    if (isBack) ctx.globalAlpha = 0.92;
    // بازو
    this.rock(ctx, len * 0.32, 0, len * 0.7, 30, this.seed + (isBack ? 8 : 9), isBack ? { base: p.dark, light: p.base, dark: '#2e2620' } : {});
    // دست‌بند طلایی
    ctx.fillStyle = p.gold; ctx.strokeStyle = p.dark; ctx.lineWidth = 2;
    ctx.save(); ctx.translate(len * 0.66, 0); ctx.rotate(0.1);
    ctx.fillRect(-6, -19, 12, 38); ctx.strokeRect(-6, -19, 12, 38);
    ctx.restore();
    // مشت غول‌پیکر
    this.rock(ctx, len, 0, 42, 40, this.seed + (isBack ? 18 : 19), isBack ? { base: p.dark, light: p.base } : {});
    // خطوط انگشت
    ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 2;
    for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(len + 6, i * 9 - 2); ctx.lineTo(len + 19, i * 9); ctx.stroke(); }
    if (pose.fistGlow) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = p.eye; ctx.globalAlpha = 0.35 * pose.fistGlow;
      ctx.beginPath(); ctx.arc(len, 0, 30, 0, 7); ctx.fill();
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    }
    this.moss(ctx, len * 0.35, -12, 10, this.seed + (isBack ? 28 : 29));
    if (!isBack && pose.surgeCharge) this.surgeOrb(ctx, len, 0, pose.surgeCharge);
    ctx.restore();
  }

  // گوی نور فزایندهٔ Radiant Surge روی مشت
  surgeOrb(ctx, x, y, k) {
    const p = this.pal;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const r = 8 + k * 26;
    const g = ctx.createRadialGradient(x, y, 1, x, y, r * 2);
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, p.eye); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * 2, 0, 7); ctx.fill();
    // جرقه‌های چرخان
    ctx.strokeStyle = p.eye; ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      const a = performance.now() * 0.012 + i * 1.57;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * r * 1.6, y + Math.sin(a) * r * 1.6);
      ctx.lineTo(x + Math.cos(a) * (r * 1.6 + 7), y + Math.sin(a) * (r * 1.6 + 7));
      ctx.stroke();
    }
    ctx.restore();
  }

  drawLeg(ctx, side, pose) {
    const p = this.pal;
    const hipX = side * 17, hipY = -100;
    const step = side === 1 ? pose.stepF : pose.stepB;
    let footX = hipX + step, footY = pose.feetY || 0;
    if (pose.feetKick && side === 1) { footX = hipX + 20 + pose.feetKick * 60; footY = -70 * pose.feetKick; }
    const dark = side === -1;
    ctx.save();
    if (dark) ctx.globalAlpha = 0.92;
    // ران
    const midX = (hipX + footX) / 2, midY = (hipY + footY) / 2 - 6;
    const ang = Math.atan2(footY - hipY, footX - hipX);
    ctx.save(); ctx.translate((hipX + midX) / 2, (hipY + midY) / 2); ctx.rotate(ang);
    this.rock(ctx, 0, 0, 52, 36, this.seed + 40 + side, dark ? { base: p.dark, light: p.base } : {});
    ctx.restore();
    // ساق
    ctx.save(); ctx.translate((midX + footX) / 2, (midY + footY - 14) / 2); ctx.rotate(ang * 0.6);
    this.rock(ctx, 0, 0, 40, 44, this.seed + 44 + side, dark ? { base: p.dark, light: p.base } : {});
    ctx.restore();
    // خلخال طلایی + پای بزرگ
    ctx.fillStyle = p.gold; ctx.strokeStyle = p.dark; ctx.lineWidth = 2;
    ctx.fillRect(footX - 17, footY - 34, 34, 9); ctx.strokeRect(footX - 17, footY - 34, 34, 9);
    this.rock(ctx, footX + 4, footY - 13, 46, 26, this.seed + 48 + side, dark ? { base: p.dark, light: p.base, noCrack: true } : { noCrack: true });
    ctx.restore();
  }
};


/* ============================================================
   JASPER — رندر «ولگرد چشم‌درشت» (الهام از شیت مرجع: هودی چرمی
   قهوه‌ای، موی سیخ‌سیخی، چشم‌های گرد بزرگ، شال کمر با نقش مارپیچ،
   دستکش بی‌انگشت، چکمه با قرص فلزی). طراحی کاملاً رویه‌ای/اورجینال.
   ============================================================ */
GA.Fighter.prototype.softRect = function (ctx, x, y, w, h, r, fillTop, fillBot, stroke) {
  ctx.save(); ctx.translate(x, y);
  ctx.beginPath();
  ctx.moveTo(-w/2 + r, -h/2);
  ctx.arcTo(w/2, -h/2, w/2, h/2, r);
  ctx.arcTo(w/2, h/2, -w/2, h/2, r);
  ctx.arcTo(-w/2, h/2, -w/2, -h/2, r);
  ctx.arcTo(-w/2, -h/2, w/2, -h/2, r);
  ctx.closePath();
  const g = ctx.createLinearGradient(0, -h/2, 0, h/2);
  g.addColorStop(0, fillTop); g.addColorStop(1, fillBot);
  ctx.fillStyle = g; ctx.fill();
  if (stroke) { ctx.lineWidth = 2; ctx.strokeStyle = stroke; ctx.stroke(); }
  ctx.restore();
};

GA.Fighter.prototype.sTorso = function (ctx, pose, time) {
  const p = this.pal;
  // شال/پرچم کمر با ریشه و نقش مارپیچ (تاب می‌خورد)
  const sway = Math.sin(time * 0.004 + this.idx) * 4 - this.vx * this.facing * 1.4;
  ctx.beginPath();
  ctx.moveTo(-13, -112); ctx.lineTo(13, -112);
  ctx.quadraticCurveTo(11 + sway, -72, 9 + sway, -40);
  ctx.lineTo(-9 + sway, -40);
  ctx.quadraticCurveTo(-11 + sway, -72, -13, -112);
  ctx.fillStyle = p.sash; ctx.fill();
  ctx.strokeStyle = p.sashD; ctx.lineWidth = 2; ctx.stroke();
  ctx.strokeStyle = p.rune; ctx.lineWidth = 1.5;
  for (let i = -8; i <= 8; i += 3) { ctx.beginPath(); ctx.moveTo(sway + i, -40); ctx.lineTo(sway + i, -33); ctx.stroke(); }
  ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  ctx.beginPath();
  for (let a = 0; a < 4.4; a += 0.25) {
    const r = 1.8 + a * 1.9;
    const px = sway * (a / 5) + Math.cos(a + 1) * r, py = -76 + Math.sin(a + 1) * r;
    a ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
  }
  ctx.stroke();

  // بدنهٔ هودی
  this.softRect(ctx, 0, -150, 62, 84, 14, p.hoodL, p.hoodD, p.hoodD);
  // کلاه هودی پشت گردن
  ctx.fillStyle = p.hoodD;
  ctx.beginPath(); ctx.ellipse(-14, -186, 22, 14, -0.3, 0, 7); ctx.fill();
  ctx.strokeStyle = p.pantsD; ctx.lineWidth = 2; ctx.stroke();
  // بند مورب سینه + سگک
  ctx.strokeStyle = p.pantsD; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(-26, -186); ctx.lineTo(24, -132); ctx.stroke();
  ctx.strokeStyle = p.hoodL; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(-26, -184); ctx.lineTo(24, -130); ctx.stroke();
  ctx.fillStyle = p.metal; ctx.fillRect(-4, -162, 9, 11);
  // بند کلاه آویزان
  ctx.strokeStyle = p.wrap; ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(6, -180); ctx.quadraticCurveTo(7, -168, 5, -158); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(13, -180); ctx.quadraticCurveTo(15, -170, 14, -160); ctx.stroke();
  // نقش مارپیچ روی بازوی هودی (شانه)
  ctx.strokeStyle = p.rune; ctx.lineWidth = 2;
  ctx.beginPath();
  for (let a = 0; a < 3.8; a += 0.3) {
    const r = 1 + a * 1.4;
    const px = -20 + Math.cos(a) * r, py = -166 + Math.sin(a) * r;
    a ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
  }
  ctx.stroke();
  // کمربند با سگک گرد فلزی و طناب
  ctx.fillStyle = p.pantsD; ctx.fillRect(-30, -120, 60, 10);
  ctx.strokeStyle = p.gold; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(-30, -108); ctx.lineTo(30, -108); ctx.stroke();
  ctx.fillStyle = p.metal; ctx.beginPath(); ctx.arc(0, -115, 8, 0, 7); ctx.fill();
  ctx.fillStyle = p.pantsD; ctx.beginPath(); ctx.arc(0, -115, 3.5, 0, 7); ctx.fill();
  // کیف کوچک کنار کمر
  this.softRect(ctx, -24, -103, 16, 14, 3, p.hood, p.hoodD, p.pantsD);
};

GA.Fighter.prototype.sHead = function (ctx, pose, time) {
  const p = this.pal;
  ctx.save();
  ctx.translate(4, -206 + pose.bob * 0.3);
  ctx.rotate(pose.headTilt || 0);
  // گردن + صورت
  ctx.fillStyle = p.skinD; ctx.fillRect(-7, -4, 14, 12);
  this.softRect(ctx, 0, -20, 40, 42, 14, p.skin, p.skinD, p.skinD);
  // موی سیخ‌سیخی — خوشه‌های تیز
  ctx.fillStyle = p.hair;
  ctx.strokeStyle = p.hairD; ctx.lineWidth = 2;
  ctx.beginPath();
  const spikes = [[-24,-24],[-27,-40],[-16,-52],[-4,-60],[10,-58],[22,-48],[28,-34],[24,-22]];
  ctx.moveTo(-20, -14);
  for (let i = 0; i < spikes.length; i++) {
    const [sx, sy] = spikes[i];
    const wob = Math.sin(time * 0.004 + i) * 1.5;
    // فرورفتگی بین خوشه‌ها + نوک تیز
    ctx.quadraticCurveTo(sx * 0.6, sy * 0.55, sx + wob, sy + wob);
    ctx.quadraticCurveTo(sx * 0.75, sy * 0.8, (spikes[i+1] ? (sx + spikes[i+1][0]) / 2 : 20) , (spikes[i+1] ? (sy + spikes[i+1][1]) / 2 : -12));
  }
  ctx.lineTo(22, -12);
  ctx.quadraticCurveTo(0, -30, -20, -14);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  // چند تار موی جلو
  ctx.beginPath(); ctx.moveTo(-16, -26); ctx.quadraticCurveTo(-10, -36, 2, -32);
  ctx.quadraticCurveTo(-4, -28, -8, -24); ctx.closePath(); ctx.fill();

  // چشم‌های گرد خیلی بزرگ (کمی نامساوی — عمداً بامزه)
  const blink = (Math.sin(time * 0.0016 + this.idx * 3) > 0.985) ? 0.15 : 1;
  const drawEye = (ex, er) => {
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = p.skinD; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(ex, -18, er, er * blink, 0, 0, 7); ctx.fill(); ctx.stroke();
    if (blink > 0.5) {
      // مردمک به سمت حریف نگاه می‌کند
      ctx.fillStyle = '#1a1410';
      const off = pose.eyesBoost ? 0 : 3;
      ctx.beginPath(); ctx.arc(ex + off, -17, er * 0.28, 0, 7); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(ex + off + 1.5, -19, er * 0.1, 0, 7); ctx.fill();
    }
  };
  drawEye(12, 12.5);   // چشم جلو بزرگ‌تر
  drawEye(-9, 10);
  // در گیجی: ستاره بالای سر
  if (this.state === 'hitstun' || this.state === 'knockdown') {
    ctx.fillStyle = '#ffe9a0';
    for (let i = 0; i < 3; i++) {
      const a = time * 0.008 + i * 2.1;
      ctx.save(); ctx.translate(Math.cos(a) * 22, -52 + Math.sin(a) * 6); ctx.rotate(a);
      ctx.fillRect(-3, -1, 6, 2); ctx.fillRect(-1, -3, 2, 6); ctx.restore();
    }
  }
  // لبخند + زبان کوچک
  ctx.strokeStyle = p.skinD; ctx.lineWidth = 2; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(4, -4, 8, 0.25, 2.6); ctx.stroke();
  if (this.state !== 'hitstun') { ctx.fillStyle = '#e0503a'; ctx.beginPath(); ctx.ellipse(4, 2, 3.5, 4.2, 0, 0, 7); ctx.fill(); }
  // ته‌ریش نقطه‌ای
  ctx.fillStyle = 'rgba(60,40,25,.4)';
  for (let i = 0; i < 8; i++) ctx.fillRect(-6 + (i % 4) * 5 + (i > 3 ? 2 : 0), -2 + ((i / 4) | 0) * 4, 1.4, 1.4);
  ctx.restore();
};

GA.Fighter.prototype.sArm = function (ctx, arm, isBack, pose) {
  const p = this.pal;
  const sx = isBack ? -28 : 28, sy = -176;
  const len = 30 + arm.reach * 56;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(arm.ang);
  if (isBack) ctx.globalAlpha = 0.92;
  // آستین رول‌شده
  this.softRect(ctx, len * 0.22, 0, len * 0.46, 20, 8, isBack ? p.hoodD : p.hoodL, p.hoodD, p.hoodD);
  this.softRect(ctx, len * 0.44, 0, 12, 22, 5, p.hoodL, p.hood, p.hoodD); // لبهٔ آستین
  // ساعد پوستی + مچ‌بند پارچه‌ای
  this.softRect(ctx, len * 0.68, 0, len * 0.42, 14, 6, p.skin, p.skinD, p.skinD);
  ctx.fillStyle = p.wrap;
  ctx.save(); ctx.translate(len * 0.72, 0);
  ctx.fillRect(-7, -9, 14, 18);
  ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = 1.2;
  for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(-7, i * 5); ctx.lineTo(7, i * 5 + 2); ctx.stroke(); }
  ctx.restore();
  // مشت با دستکش بی‌انگشت + قرص فلزی
  this.softRect(ctx, len, 0, 24, 20, 8, isBack ? p.hoodD : p.hood, p.pantsD, p.pantsD);
  ctx.fillStyle = p.skin;
  for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.arc(len + 11, i * 5.5, 3.4, 0, 7); ctx.fill(); }
  ctx.fillStyle = p.metal; ctx.beginPath(); ctx.arc(len - 2, -3, 4.5, 0, 7); ctx.fill();
  ctx.fillStyle = p.pantsD; ctx.beginPath(); ctx.arc(len - 2, -3, 1.8, 0, 7); ctx.fill();
  if (pose.fistGlow && !isBack) {
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = p.eye; ctx.globalAlpha = 0.3 * Math.min(1.2, pose.fistGlow);
    ctx.beginPath(); ctx.arc(len, 0, 22, 0, 7); ctx.fill();
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  }
  if (!isBack && pose.surgeCharge) this.surgeOrb(ctx, len, 0, pose.surgeCharge);
  ctx.restore();
};

GA.Fighter.prototype.sLeg = function (ctx, side, pose) {
  const p = this.pal;
  const hipX = side * 12, hipY = -104;
  const step = side === 1 ? pose.stepF : pose.stepB;
  let footX = hipX + step, footY = pose.feetY || 0;
  if (pose.feetKick && side === 1) { footX = hipX + 18 + pose.feetKick * 62; footY = -74 * pose.feetKick; }
  ctx.save();
  if (side === -1) ctx.globalAlpha = 0.92;
  const midX = (hipX + footX) / 2, midY = (hipY + footY) / 2;
  const ang = Math.atan2(footY - hipY, footX - hipX) - Math.PI / 2;
  // شلوار گشاد (ران + ساق)
  ctx.save(); ctx.translate((hipX + midX) / 2, (hipY + midY) / 2); ctx.rotate(ang * 0.5);
  this.softRect(ctx, 0, 0, 26, 46, 10, side === -1 ? p.pantsD : p.pants, p.pantsD, p.pantsD);
  ctx.restore();
  ctx.save(); ctx.translate((midX + footX) / 2, (midY + footY - 22) / 2); ctx.rotate(ang * 0.8);
  this.softRect(ctx, 0, 0, 24, 40, 10, side === -1 ? p.pantsD : p.pants, p.pantsD, p.pantsD);
  ctx.restore();
  // جیب باری
  if (side === 1) this.softRect(ctx, midX + 8, midY - 4, 12, 12, 3, p.pantsD, p.pantsD, 'rgba(0,0,0,.4)');
  // چکمه: ساق‌بند پارچه‌ای + قرص فلزی + پنجهٔ گرد
  this.softRect(ctx, footX, footY - 26, 26, 22, 6, p.boot, p.pantsD, p.pantsD);
  ctx.fillStyle = p.wrap; ctx.fillRect(footX - 12, footY - 30, 24, 6);
  ctx.fillStyle = p.metal; ctx.beginPath(); ctx.arc(footX, footY - 21, 5, 0, 7); ctx.fill();
  ctx.fillStyle = p.pantsD; ctx.beginPath(); ctx.arc(footX, footY - 21, 2, 0, 7); ctx.fill();
  this.softRect(ctx, footX + 6, footY - 6, 34, 13, 6, p.boot, p.pantsD, p.pantsD);
  ctx.fillStyle = p.skinD; // لبهٔ زیره
  ctx.fillRect(footX - 11, footY - 2, 34, 3);
  ctx.restore();
};

/* ============================================================
   RIVET — رندر «مکا-پسر» (الهام از تصویر مرجع: زرهی کرم/قهوه‌ای،
   صورت وصله‌دوزی‌شدهٔ رنگ‌پریده با چشم‌های گرد بزرگ و حلقهٔ عینکی،
   دیسک گوشی روی سر، سینهٔ فنری با هستهٔ درخشان صورتی، دستکش‌های
   زرهی حجیم، چکمه‌های کتانی‌مانند با دیسک نورانی). کاملاً رویه‌ای.
   ============================================================ */
GA.Fighter.prototype.rivetDot = function (ctx, x, y, r) {
  const p = this.pal;
  ctx.fillStyle = p.metal; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
  ctx.fillStyle = p.armorL; ctx.beginPath(); ctx.arc(x - r * 0.3, y - r * 0.3, r * 0.4, 0, 7); ctx.fill();
};
GA.Fighter.prototype.glowDisc = function (ctx, x, y, r, boost) {
  const p = this.pal;
  ctx.save();
  ctx.strokeStyle = p.plateD; ctx.lineWidth = 2.5;
  ctx.fillStyle = p.metal; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.stroke();
  ctx.shadowColor = p.glow; ctx.shadowBlur = 10 + (boost || 0) * 12;
  ctx.fillStyle = p.glow; ctx.beginPath(); ctx.arc(x, y, r * 0.55, 0, 7); ctx.fill();
  ctx.restore();
};

GA.Fighter.prototype.mTorso = function (ctx, pose, time) {
  const p = this.pal;
  // لگن زره‌ای قهوه‌ای
  this.softRect(ctx, 0, -106, 54, 30, 8, p.plateL, p.plateD, p.plateD);
  this.softRect(ctx, 0, -116, 60, 12, 4, p.plate, p.plateD, p.plateD);
  this.rivetDot(ctx, -22, -116, 3); this.rivetDot(ctx, 22, -116, 3);
  // میان‌تنهٔ مکانیکی نمایان: فنرها + هستهٔ درخشان
  ctx.fillStyle = p.metal;
  ctx.fillRect(-16, -152, 32, 32);
  ctx.strokeStyle = p.armorD; ctx.lineWidth = 2.2;
  for (let i = 0; i < 4; i++) { // سیم‌پیچ فنری
    ctx.beginPath(); ctx.ellipse(0, -146 + i * 7, 13, 3.2, 0, 0, 7); ctx.stroke();
  }
  const corePulse = 0.7 + Math.sin(time * 0.005) * 0.3 + (pose.eyesBoost || 0);
  ctx.save();
  ctx.shadowColor = p.glow; ctx.shadowBlur = 14 * corePulse;
  ctx.strokeStyle = p.armorL; ctx.lineWidth = 2;
  ctx.fillStyle = p.glow;
  ctx.beginPath(); ctx.arc(0, -138, 7, 0, 7); ctx.fill(); ctx.stroke();
  ctx.restore();
  // سینه‌پوش زره‌ای قهوه‌ای با درز وسط
  this.softRect(ctx, 0, -172, 70, 40, 10, p.plateL, p.plateD, p.plateD);
  ctx.strokeStyle = p.plateD; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, -190); ctx.lineTo(0, -154); ctx.stroke();
  ctx.fillStyle = p.armorL; ctx.fillRect(-3, -186, 6, 14); // زیپ/چفت مرکزی
  this.rivetDot(ctx, -26, -180, 3); this.rivetDot(ctx, 26, -180, 3);
  this.glowDisc(ctx, -18, -162, 4.5, pose.eyesBoost);
  // یقهٔ هودی قهوه‌ای پشت گردن
  ctx.fillStyle = p.hood;
  ctx.beginPath();
  ctx.moveTo(-26, -186);
  ctx.quadraticCurveTo(-34, -206, -12, -212);
  ctx.quadraticCurveTo(6, -216, 20, -206);
  ctx.quadraticCurveTo(30, -198, 24, -186);
  ctx.quadraticCurveTo(0, -196, -26, -186);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = p.hoodD; ctx.lineWidth = 2; ctx.stroke();
  // شانه‌های گنبدی کرم
  for (const sx of [-38, 38]) {
    this.softRect(ctx, sx, -180, 26, 24, 10, p.armorL, p.armorD, p.plateD);
    this.rivetDot(ctx, sx, -186, 2.5);
  }
};

GA.Fighter.prototype.mHead = function (ctx, pose, time) {
  const p = this.pal;
  ctx.save();
  ctx.translate(4, -208 + pose.bob * 0.3);
  ctx.rotate(pose.headTilt || 0);
  // گردن مکانیکی
  ctx.fillStyle = p.metal; ctx.fillRect(-6, -2, 12, 10);
  ctx.strokeStyle = p.armorD; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(-6, 2); ctx.lineTo(6, 2); ctx.stroke();
  // صورت رنگ‌پریدهٔ وصله‌دوزی‌شده
  this.softRect(ctx, 0, -20, 40, 42, 13, p.face, p.faceD, p.faceD);
  // بخیه‌های صورت (خطوط کوتاه متقاطع)
  ctx.strokeStyle = 'rgba(90,60,40,.45)'; ctx.lineWidth = 1.3;
  const stitch = (x1, y1, x2, y2, n) => {
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    for (let i = 1; i < n; i++) {
      const t = i / n, mx = x1 + (x2 - x1) * t, my = y1 + (y2 - y1) * t;
      ctx.beginPath(); ctx.moveTo(mx - 2, my - 2.5); ctx.lineTo(mx + 2, my + 2.5); ctx.stroke();
    }
  };
  stitch(6, -36, 17, -33, 4);
  stitch(-16, -6, -6, -2, 3);
  // دیسک گوشی/هدفون کنار سر با هستهٔ درخشان
  this.glowDisc(ctx, -21, -20, 7, pose.eyesBoost);
  // چشم‌های گرد بزرگ — چشم جلو با حلقهٔ عینکی فلزی
  const blink = (Math.sin(time * 0.0017 + this.idx * 3) > 0.985) ? 0.15 : 1;
  const drawEye = (ex, er, ring) => {
    if (ring) { ctx.strokeStyle = p.armorD; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.arc(ex, -18, er + 2.5, 0, 7); ctx.stroke(); }
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = p.faceD; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(ex, -18, er, er * blink, 0, 0, 7); ctx.fill(); ctx.stroke();
    if (blink > 0.5) {
      ctx.fillStyle = '#1a1410';
      const off = pose.eyesBoost ? 0 : 3;
      ctx.beginPath(); ctx.arc(ex + off, -17, er * 0.26, 0, 7); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(ex + off + 1.5, -19, er * 0.09, 0, 7); ctx.fill();
    }
  };
  drawEye(12, 12, true);   // چشم جلو با حلقه
  drawEye(-9, 10, false);
  // لبخند + زبان
  ctx.strokeStyle = p.faceD; ctx.lineWidth = 2; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(4, -4, 8, 0.25, 2.6); ctx.stroke();
  if (this.state !== 'hitstun') { ctx.fillStyle = '#e0708a'; ctx.beginPath(); ctx.ellipse(4, 2, 3.5, 4.2, 0, 0, 7); ctx.fill(); }
  // ستاره‌های گیجی
  if (this.state === 'hitstun' || this.state === 'knockdown') {
    ctx.fillStyle = p.glow;
    for (let i = 0; i < 3; i++) {
      const a = time * 0.008 + i * 2.1;
      ctx.save(); ctx.translate(Math.cos(a) * 22, -52 + Math.sin(a) * 6); ctx.rotate(a);
      ctx.fillRect(-3, -1, 6, 2); ctx.fillRect(-1, -3, 2, 6); ctx.restore();
    }
  }
  // موی سیخ‌سیخی روی سر مکانیکی
  ctx.fillStyle = p.hair; ctx.strokeStyle = p.hairD; ctx.lineWidth = 2;
  ctx.beginPath();
  const spikes = [[-25,-25],[-28,-40],[-17,-53],[-4,-61],[11,-59],[23,-49],[29,-35],[25,-23]];
  ctx.moveTo(-21, -15);
  for (let i = 0; i < spikes.length; i++) {
    const [sx, sy] = spikes[i];
    const wob = Math.sin(time * 0.004 + i) * 1.5;
    ctx.quadraticCurveTo(sx * 0.6, sy * 0.55, sx + wob, sy + wob);
    ctx.quadraticCurveTo(sx * 0.75, sy * 0.8, (spikes[i+1] ? (sx + spikes[i+1][0]) / 2 : 21), (spikes[i+1] ? (sy + spikes[i+1][1]) / 2 : -13));
  }
  ctx.lineTo(23, -13);
  ctx.quadraticCurveTo(0, -31, -21, -15);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
};

GA.Fighter.prototype.mArm = function (ctx, arm, isBack, pose) {
  const p = this.pal;
  const sx = isBack ? -34 : 34, sy = -178;
  const len = 32 + arm.reach * 58;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(arm.ang);
  if (isBack) ctx.globalAlpha = 0.92;
  // مفصل توپی شانه
  ctx.fillStyle = p.metal; ctx.beginPath(); ctx.arc(0, 0, 9, 0, 7); ctx.fill();
  // بازوی زره‌ای کرم
  this.softRect(ctx, len * 0.26, 0, len * 0.48, 18, 7, isBack ? p.armorD : p.armorL, p.armorD, p.plateD);
  // مفصل آرنج نورانی
  this.glowDisc(ctx, len * 0.52, 0, 4, 0);
  // گانتلت حجیم قهوه‌ای با پرچ و چراغ
  this.softRect(ctx, len * 0.76, 0, len * 0.42, 26, 8, isBack ? p.plateD : p.plateL, p.plateD, p.plateD);
  this.rivetDot(ctx, len * 0.68, -8, 2.2);
  this.glowDisc(ctx, len * 0.78, -4, 3.5, pose.fistGlow ? 1 : 0);
  // مشت رباتیک: انگشتان قطعه‌قطعه
  this.softRect(ctx, len, 0, 22, 22, 6, isBack ? p.armorD : p.armor, p.armorD, p.plateD);
  ctx.fillStyle = p.metal;
  for (let i = -1; i <= 1; i++) this.softRect(ctx, len + 11, i * 6.5, 8, 5, 2, p.armorD, p.metal, null);
  if (pose.fistGlow && !isBack) {
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = p.glow; ctx.globalAlpha = 0.3 * Math.min(1.2, pose.fistGlow);
    ctx.beginPath(); ctx.arc(len, 0, 24, 0, 7); ctx.fill();
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  }
  if (!isBack && pose.surgeCharge) this.surgeOrb(ctx, len, 0, pose.surgeCharge);
  ctx.restore();
};

GA.Fighter.prototype.mLeg = function (ctx, side, pose) {
  const p = this.pal;
  const hipX = side * 13, hipY = -102;
  const step = side === 1 ? pose.stepF : pose.stepB;
  let footX = hipX + step, footY = pose.feetY || 0;
  if (pose.feetKick && side === 1) { footX = hipX + 18 + pose.feetKick * 62; footY = -74 * pose.feetKick; }
  ctx.save();
  if (side === -1) ctx.globalAlpha = 0.92;
  const midX = (hipX + footX) / 2, midY = (hipY + footY) / 2;
  const ang = Math.atan2(footY - hipY, footX - hipX) - Math.PI / 2;
  // ران زره‌ای کرم با خط پنل
  ctx.save(); ctx.translate((hipX + midX) / 2, (hipY + midY) / 2); ctx.rotate(ang * 0.5);
  this.softRect(ctx, 0, 0, 26, 44, 9, side === -1 ? p.armorD : p.armorL, p.armorD, p.plateD);
  ctx.strokeStyle = p.armorD; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(-8, -16); ctx.lineTo(-8, 16); ctx.stroke();
  ctx.restore();
  // دیسک زانوی نورانی
  this.glowDisc(ctx, midX, midY - 2, 5, 0);
  // ساق زره‌ای
  ctx.save(); ctx.translate((midX + footX) / 2, (midY + footY - 22) / 2); ctx.rotate(ang * 0.8);
  this.softRect(ctx, 0, 0, 24, 38, 8, side === -1 ? p.armorD : p.armor, p.armorD, p.plateD);
  this.softRect(ctx, 6, -6, 10, 14, 3, side === -1 ? p.plateD : p.plate, p.plateD, p.plateD); // پنل جانبی
  ctx.restore();
  // چکمهٔ کتانی‌مانند: رویهٔ قهوه‌ای + پنجهٔ کرم + دیسک نورانی
  this.softRect(ctx, footX, footY - 22, 28, 18, 6, side === -1 ? p.plateD : p.plateL, p.plateD, p.plateD);
  this.glowDisc(ctx, footX - 3, footY - 21, 4.5, 0);
  this.softRect(ctx, footX + 7, footY - 7, 36, 14, 7, side === -1 ? p.armorD : p.armorL, p.armorD, p.plateD);
  ctx.fillStyle = p.plateD; // زیرهٔ کفش
  ctx.fillRect(footX - 11, footY - 2.5, 36, 3.5);
  ctx.restore();
};
