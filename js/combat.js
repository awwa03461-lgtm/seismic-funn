/* ============================================================
   combat.js — تشخیص برخورد، دفاع، پرتاب، موج‌های ضربه و کمبو
   ============================================================ */
window.GA = window.GA || {};

GA.Combat = (function () {

  const overlap = (a, b) =>
    a && b && a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

  // آیا مدافع در حال دفاع موفق است؟
  function isBlocking(def, atk) {
    if (!def.onGround) return false;
    const inp = def._inp;
    if (!inp) return def.blocking;
    const backHeld = def.facing === 1 ? inp.held.left : inp.held.right;
    return (inp.held.down || backHeld) && !def.busyNotBlock();
  }

  function resolve(game, a, b) {
    for (const [atk, def] of [[a, b], [b, a]]) {
      const hb = atk.hitbox();
      if (!hb || atk.hitLanded) continue;
      if (!overlap(hb, def.hurtbox())) continue;

      atk.hitLanded = true;

      // پرتاب (Grab): قابل دفاع نیست ولی در هوا نمی‌گیرد
      if (hb.move.grab) {
        if (!def.onGround || def.state === 'launched') continue;
        doThrow(game, atk, def);
        continue;
      }

      const blocked = canBlock(def) && wantsBlock(def, atk);
      const landed = def.takeHit(hb.move, atk, game, blocked);
      atk._connected = true;   // برخورد ثبت شد → کنسل کمبو ممکن می‌شود (حتی روی گارد)

      // افکت‌های برخورد
      const hx = def.x + (atk.x < def.x ? -30 : 30);
      const hy = def.y - 150 * def.scale;
      if (landed) {
        game.hitstop(hb.move.hitstop);
        game.shake(hb.move.shake);
        game.fx.hitSpark(hx, hy, hb.move.dmg >= 10 ? 1.5 : 1, atk.pal.eye);
        game.fx.dust(def.x, def.y, 4);
        GA.Audio.play(hb.move.dmg >= 10 ? 'crack' : 'thud', hb.move.dmg / 8);
        if (hb.move.dmg >= 11) game.slowmo(0.35, 200);
        game.registerHit(atk, def);
        if (hb.move.crackFloor && def.onGround) game.fx.groundCrack(def.x, 0);
      }
    }

    // موج‌های ضربهٔ زمینی
    for (let i = game.waves.length - 1; i >= 0; i--) {
      const w = game.waves[i];
      w.x += w.vx; w.life--;
      if (w.t !== undefined) w.t++;
      game.fx.dust(w.x, 0, 1);
      const box = { x: w.x - 30, y: -70, w: 60, h: 70 };
      const target = w.owner === a ? b : a;
      if (!w.done && overlap(box, target.hurtbox()) && target.onGround) {
        w.done = true;
        const m = { ...GA.MOVES.slam, dmg: 9, launch: 0.6 };
        const blocked = canBlock(target) && wantsBlock(target, w.owner);
        if (target.takeHit(m, w.owner, game, blocked)) {
          game.hitstop(6); game.shake(8);
          game.fx.hitSpark(target.x, target.y - 60, 1.3, w.owner.pal.eye);
          GA.Audio.play('crack', 1.2);
          game.registerHit(w.owner, target);
        }
      }
      if (w.life <= 0 || w.done || w.x < game.arena.left || w.x > game.arena.right) game.waves.splice(i, 1);
    }

    // فاصلهٔ حداقلی بدن‌ها (هل‌دادن)
    const minGap = 62 * (a.scale + b.scale) / 2;
    const dx = b.x - a.x;
    if (Math.abs(dx) < minGap && a.onGround === b.onGround) {
      const push = (minGap - Math.abs(dx)) / 2 * Math.sign(dx || 1);
      a.x -= push; b.x += push;
    }
  }

  function canBlock(def) {
    return def.onGround && !['attack','hitstun','launched','knockdown','getup','thrown','heal','dash'].includes(def.state);
  }
  function wantsBlock(def, atk) {
    const inp = def._inp;
    if (def.isAI) return def._aiBlock === true;
    if (!inp) return false;
    const backHeld = def.facing === 1 ? inp.held.left : inp.held.right;
    return inp.held.down || backHeld;
  }

  // پرتاب سینمایی: بلندکردن و کوبیدن
  function doThrow(game, atk, def) {
    def.state = 'thrown'; def.t = 0; def.invuln = 0;
    atk.state = 'throwing'; atk.t = 0;
    game.hitstop(5); GA.Audio.play('whoosh');
    const dir = atk.facing;
    // توالی زمان‌بندی‌شدهٔ پرتاب
    game.schedule(18, () => { // بلند کردن
      def.y = -110; def.x = atk.x + dir * 30;
      GA.Audio.play('rumble', 0.5);
    });
    game.schedule(34, () => { // کوبیدن به زمین
      def.y = 0; def.x = atk.x + dir * 95;
      def.hp = Math.max(0, def.hp - 12);
      def.comboOn++; def.flash = 8;
      def.setState('knockdown'); def.vx = dir * 3;
      atk.energy = Math.min(atk.maxEnergy, atk.energy + 12);
      atk.setState('idle');
      game.shake(11); game.hitstop(8);
      game.fx.dust(def.x, 0, 14); game.fx.groundCrack(def.x, 0);
      GA.Audio.play('crack', 1.5);
      game.registerHit(atk, def);
    });
  }

  return { resolve, overlap };
})();

// کمکی برای isBlocking در character
GA.Fighter.prototype.busyNotBlock = function () {
  return ['attack','hitstun','launched','knockdown','getup','thrown','heal'].includes(this.state);
};
