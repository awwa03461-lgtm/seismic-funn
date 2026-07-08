/* ============================================================
   ui.js — نوار سلامتی/انرژی، تایمر، اعلان‌ها و صفحه‌ها
   ============================================================ */
window.GA = window.GA || {};

GA.UI = (function () {
  const $ = id => document.getElementById(id);
  const el = {};
  let comboTimers = [0, 0];

  function init() {
    ['hud','announce','announce-text','menu','help','pause','match-end','touch','select','btn-rematch',
     'versus','vs-stage','vs-name1','vs-name2','vs-quote1','vs-quote2',
     'timer','round-label','winner-title','winner-sub',
     'hp-p1','hp-p2','hpg-p1','hpg-p2','en-p1','en-p2','sg-p1','sg-p2','pips-p1','pips-p2',
     'combo-p1','combo-p2','name-p1','name-p2'].forEach(id => el[id] = $(id));
  }

  const show = id => el[id].classList.remove('hidden');
  const hide = id => el[id].classList.add('hidden');

  function screens(name) {
    ['menu','help','pause','match-end','select','versus'].forEach(s => hide(s));
    if (name) show(name);
  }

  function announce(text, dur = 1100, cb) {
    el['announce-text'].textContent = text;
    show('announce');
    // ری‌استارت انیمیشن
    el['announce-text'].style.animation = 'none';
    void el['announce-text'].offsetWidth;
    el['announce-text'].style.animation = '';
    clearTimeout(announce._t);
    announce._t = setTimeout(() => { hide('announce'); cb && cb(); }, dur);
  }

  function updateHUD(g) {
    const [a, b] = g.fighters;
    setBar('hp-p1', a.hp / a.maxHp); setGhost('hpg-p1', a.hp / a.maxHp);
    setBar('hp-p2', b.hp / b.maxHp); setGhost('hpg-p2', b.hp / b.maxHp);
    setBar('en-p1', a.energy / a.maxEnergy);
    setBar('en-p2', b.energy / b.maxEnergy);
    el['en-p1'].parentElement.classList.toggle('full', a.energy >= a.maxEnergy);
    el['en-p2'].parentElement.classList.toggle('full', b.energy >= b.maxEnergy);
    setBar('sg-p1', a.surge / a.maxSurge);
    setBar('sg-p2', b.surge / b.maxSurge);
    el['sg-p1'].parentElement.classList.toggle('full', a.surge >= a.maxSurge);
    el['sg-p2'].parentElement.classList.toggle('full', b.surge >= b.maxSurge);
    el.timer.textContent = Math.max(0, Math.ceil(g.roundTime));
    el['round-label'].textContent = (g.mode === 'arcade' ? 'STAGE ' + g.stage + ' • ' : '') + 'ROUND ' + g.round;
    pips('pips-p1', a.roundsWon); pips('pips-p2', b.roundsWon);
    // کمبو
    [a, b].forEach((f, i) => {
      const foe = g.fighters[1 - i];
      const c = el['combo-p' + (i + 1)];
      if (foe.comboOn >= 2) {
        c.textContent = foe.comboOn + ' HITS';
        c.classList.add('show');
        comboTimers[i] = 60;
      } else if (comboTimers[i]-- <= 0) c.classList.remove('show');
    });
  }

  function setBar(id, v) { el[id].style.transform = `scaleX(${Math.max(0, Math.min(1, v))})`; }
  function setGhost(id, v) { el[id].style.transform = `scaleX(${Math.max(0, Math.min(1, v))})`; }
  function pips(id, n) {
    [...el[id].children].forEach((i, k) => i.classList.toggle('won', k < n));
  }

  function setNames(n1, n2) { el['name-p1'].textContent = n1; el['name-p2'].textContent = n2; }

  function matchEnd(title, sub, btnLabel) {
    el['winner-title'].textContent = title;
    el['winner-sub'].textContent = sub;
    if (btnLabel) el['btn-rematch'].textContent = btnLabel;
    screens('match-end');
  }

  function isVisible(id) { return el[id] && !el[id].classList.contains('hidden'); }

  // دیالوگ‌های کوتاه شخصیت‌ها برای صفحهٔ VS
  const QUOTES = {
    rocky:  ['The mountain does not move for you.', 'Stone remembers everything.', 'You will break before I do.'],
    jasper: ['Bet you can\'t catch me!', 'Ooh, this is gonna be fun.', 'Watch this—wait, watch THIS!'],
    rivet:  ['Systems online. Target acquired.', 'Recalibrating… for your defeat.', 'Error: your victory not found.']
  };
  function pick(key, stage) { const q = QUOTES[key] || ['']; return q[(stage || 0) % q.length]; }

  function setVersus(a, b, arena, mode, stage) {
    el['vs-name1'].textContent = a.name;
    el['vs-name2'].textContent = b.name;
    el['vs-quote1'].textContent = pick(a.charKey, stage);
    el['vs-quote2'].textContent = pick(b.charKey, stage);
    el['vs-stage'].textContent = mode === 'arcade'
      ? 'STAGE ' + stage + ' — ' + (arena ? arena.name : '')
      : (arena ? arena.name : '');
    // ری‌استارت انیمیشن ورود
    ['versus'].forEach(() => {
      const row = el.versus.querySelector('.vs-row');
      if (row) { row.style.animation = 'none'; void row.offsetWidth; row.style.animation = ''; }
    });
  }

  return { init, show, hide, screens, announce, updateHUD, setNames, matchEnd, isVisible, setVersus };
})();
