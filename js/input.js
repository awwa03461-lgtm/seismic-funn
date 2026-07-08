/* ============================================================
   input.js — ورودی کیبورد (دو بازیکن) و کنترل لمسی موبایل
   خروجی هر بازیکن یک شیء state است:
   { left, right, up, down, light, heavy, kick, special, ultimate,
     pressed:{...فقط فریم اول...}, dash:-1|0|1 }
   ============================================================ */
window.GA = window.GA || {};

GA.Input = (function () {
  const MAPS = [
    { // Player 1
      left: 'KeyA', right: 'KeyD', up: 'KeyW', down: 'KeyS',
      light: 'KeyJ', heavy: 'KeyK', kick: 'KeyL',
      special: 'KeyU', ultimate: 'KeyI', surge: 'KeyO'
    },
    { // Player 2
      left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown',
      light: 'Numpad1', heavy: 'Numpad2', kick: 'Numpad3',
      special: 'Numpad4', ultimate: 'Numpad5', surge: 'Numpad6'
    }
  ];
  const ACTIONS = ['left','right','up','down','light','heavy','kick','special','ultimate','surge'];

  const keys = {};             // وضعیت خام کدهای کیبورد
  const touch = { left:false, right:false, up:false, down:false,
                  light:false, heavy:false, kick:false, special:false, ultimate:false, surge:false };

  const players = [null, null].map(() => ({
    held: {}, prev: {}, pressed: {}, dash: 0,
    _tapTime: { left: -999, right: -999 }
  }));

  window.addEventListener('keydown', e => {
    if (e.code === 'Escape') { GA.game && GA.game.togglePause(); }
    keys[e.code] = true;
    if (['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space'].includes(e.code)) e.preventDefault();
  });
  window.addEventListener('keyup', e => { keys[e.code] = false; });
  window.addEventListener('blur', () => { for (const k in keys) keys[k] = false; });

  // هر فریم صدا زده می‌شود؛ لبهٔ فشردن و دَش (دوبار ضربهٔ جهت) را حساب می‌کند
  function poll(idx, now) {
    const p = players[idx], map = MAPS[idx];
    p.dash = 0;
    for (const a of ACTIONS) {
      let v = !!keys[map[a]];
      if (idx === 0 && GA.Input.touchEnabled) v = v || touch[a]; // لمس فقط بازیکن ۱
      p.pressed[a] = v && !p.prev[a];
      p.held[a] = v;
      p.prev[a] = v;
    }
    for (const dir of ['left', 'right']) {
      if (p.pressed[dir]) {
        if (now - p._tapTime[dir] < 260) p.dash = dir === 'left' ? -1 : 1;
        p._tapTime[dir] = now;
      }
    }
    if (idx === 0 && touch._dash) { p.dash = touch._dash; touch._dash = 0; }
    return p;
  }

  /* ---------------- لمس ---------------- */
  function bindTouch() {
    const joy = document.getElementById('joystick');
    const knob = document.getElementById('joy-knob');
    if (!joy) return;
    let jid = null, cx = 0, cy = 0, lastMag = 0, lastDir = 0, lastRelease = -999;

    const setKnob = (dx, dy) => { knob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`; };

    joy.addEventListener('pointerdown', e => {
      jid = e.pointerId; joy.setPointerCapture(jid);
      const r = joy.getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2;
      handleJoy(e);
    });
    const handleJoy = e => {
      if (e.pointerId !== jid) return;
      let dx = e.clientX - cx, dy = e.clientY - cy;
      const m = Math.hypot(dx, dy), R = 46;
      if (m > R) { dx = dx / m * R; dy = dy / m * R; }
      setKnob(dx, dy);
      touch.left = dx < -14; touch.right = dx > 14;
      touch.up = dy < -22; touch.down = dy > 22;
      // فلیک سریع = دَش
      const dir = touch.left ? -1 : touch.right ? 1 : 0;
      if (dir && lastMag < 10 && m > 38 && performance.now() - lastRelease < 240) touch._dash = dir;
      lastMag = m; lastDir = dir;
    };
    joy.addEventListener('pointermove', handleJoy);
    const endJoy = e => {
      if (e.pointerId !== jid) return;
      jid = null; setKnob(0, 0); lastRelease = performance.now(); lastMag = 0;
      touch.left = touch.right = touch.up = touch.down = false;
    };
    joy.addEventListener('pointerup', endJoy);
    joy.addEventListener('pointercancel', endJoy);

    document.querySelectorAll('.tbtn').forEach(btn => {
      const k = btn.dataset.k;
      const on = e => { e.preventDefault(); GA.Audio.unlock(); if (k === 'block') touch.down = true; else touch[k] = true; };
      const off = e => { e.preventDefault(); if (k === 'block') touch.down = false; else touch[k] = false; };
      btn.addEventListener('pointerdown', on);
      btn.addEventListener('pointerup', off);
      btn.addEventListener('pointerleave', off);
      btn.addEventListener('pointercancel', off);
    });
    const pb = document.getElementById('tbtn-pause');
    pb && pb.addEventListener('pointerdown', () => GA.game && GA.game.togglePause());
  }

  const isTouchDevice = 'ontouchstart' in window || navigator.maxTouchPoints > 0;

  return { poll, bindTouch, touchEnabled: isTouchDevice, isTouchDevice };
})();
