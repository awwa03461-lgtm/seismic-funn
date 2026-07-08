/* ============================================================
   ai.js — هوش مصنوعی حریف
   تصمیم‌گیری وزنی بر اساس فاصله + واکنش دفاعی احتمالاتی.
   خروجی، شیئی هم‌شکل ورودی کیبورد است تا Fighter تفاوتی حس نکند.
   ============================================================ */
window.GA = window.GA || {};

GA.AI = class AI {
  constructor(fighter, target, difficulty = 1) {
    this.f = fighter; this.foe = target;
    this.diff = difficulty;             // 0 آسان … 2 سخت
    fighter.isAI = true;
    this.cool = 0;                      // فاصلهٔ بین تصمیم‌ها
    this.intent = 'idle';
    this.blank();
  }

  blank() {
    this.out = {
      held: { left:false,right:false,up:false,down:false,light:false,heavy:false,kick:false,special:false,ultimate:false,surge:false },
      pressed: { left:false,right:false,up:false,down:false,light:false,heavy:false,kick:false,special:false,ultimate:false,surge:false },
      dash: 0
    };
  }

  press(k) { this.out.pressed[k] = true; this.out.held[k] = true; }

  poll() {
    const f = this.f, foe = this.foe;
    this.blank();

    // زنجیره‌سازی کمبو: اگر وسط حمله‌ای هستیم که خورده، دنبالهٔ منطقی را کنسل کن
    if (f.state === 'attack' && f.canCancelNow && f.canCancelNow()) {
      const allow = f.move.cancelInto || [];
      const chain = f.chainCount || 1;
      const r = Math.random();
      // احتمال ادامهٔ زنجیره با سختی بالا می‌رود و با طول زنجیره کم می‌شود
      if (r < (0.35 + this.diff * 0.3) - chain * 0.12) {
        if (f.surge >= 100 && allow.includes('surge')) { this.press('surge'); return this.out; }
        if (f.energy >= 50 && allow.includes('special') && r < 0.4) { this.press('special'); return this.out; }
        if (allow.includes('heavy')) { this.press('heavy'); return this.out; }
        if (allow.includes('kick')) { this.press('kick'); return this.out; }
        if (allow.includes('light')) { this.press('light'); return this.out; }
      }
      return this.out; // اجازه بده حمله تمام شود
    }

    if (f.busy && f.state !== 'attack') { f._aiBlock = false; return this.out; }

    const dist = Math.abs(foe.x - f.x);
    const dir = foe.x > f.x ? 'right' : 'left';
    const back = dir === 'right' ? 'left' : 'right';
    const react = 0.25 + this.diff * 0.28;      // احتمال دفاع

    // واکنش دفاعی به حملهٔ در جریان حریف
    if (foe.state === 'attack' && foe.move && dist < 210 && Math.random() < react) {
      f._aiBlock = true;
      this.out.held.down = true;
      return this.out;
    }
    f._aiBlock = false;

    if (this.cool-- > 0) {
      // ادامهٔ نیت حرکت فعلی
      if (this.intent === 'approach') this.out.held[dir] = true;
      if (this.intent === 'retreat') this.out.held[back] = true;
      return this.out;
    }
    this.cool = 14 - this.diff * 3 + (Math.random() * 10) | 0;

    const r = Math.random();
    // اولویت: ضربهٔ نهایی و ویژه
    if (f.surge >= 100 && dist < 420 && dist > 120 && r < 0.55) { this.press('surge'); return this.out; }
    if (f.energy >= 100 && dist < 260 && r < 0.5) { this.press('ultimate'); return this.out; }
    if (f.energy >= 50 && dist < 170 && r < 0.35) { this.press('special'); return this.out; }
    if (f.energy >= 30 && f.hp < 30 && dist > 330 && r < 0.4) { this.out.held.down = true; this.press('special'); return this.out; }

    if (dist > 320) {           // دور: نزدیک شو یا موج بفرست
      if (r < 0.18) { this.out.dash = dir === 'right' ? 1 : -1; this.intent = 'approach'; }
      else if (r < 0.34) { this.out.held.down = true; this.press('heavy'); } // کوبش زمین
      else { this.intent = 'approach'; this.out.held[dir] = true; }
    } else if (dist > 170) {    // میان‌برد
      if (r < 0.14) { this.out.dash = dir === 'right' ? 1 : -1; this.press('kick'); } // یورش
      else if (r < 0.3) this.press('kick');
      else if (r < 0.42) this.press('heavy');
      else if (r < 0.5 && foe.onGround) this.press('up');
      else if (r < 0.62) { this.intent = 'retreat'; this.out.held[back] = true; }
      else { this.intent = 'approach'; this.out.held[dir] = true; }
    } else {                    // نزدیک
      if (r < 0.34) this.press('light');
      else if (r < 0.52) this.press('heavy');
      else if (r < 0.64) this.press('kick');
      else if (r < 0.74) { this.out.held.heavy = true; this.press('light'); } // پرتاب
      else if (r < 0.84) { this.out.held.down = true; f._aiBlock = true; }
      else { this.intent = 'retreat'; this.out.held[back] = true; }
    }
    return this.out;
  }
};
