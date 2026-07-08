/* ============================================================
   main.js — bootstrap: menus → character select → match
   ============================================================ */
window.GA = window.GA || {};

window.addEventListener('DOMContentLoaded', () => {
  GA.UI.init();
  GA.Input.bindTouch();

  const canvas = document.getElementById('game-canvas');
  GA.game = new GA.Game(canvas);

  // First interaction unlocks WebAudio
  const unlock = () => GA.Audio.unlock();
  window.addEventListener('pointerdown', unlock, { once: true });
  window.addEventListener('keydown', unlock, { once: true });

  let pendingMode = 'arcade';

  // Mode buttons → character select
  document.querySelectorAll('#menu [data-mode]').forEach(btn => {
    btn.addEventListener('click', () => {
      GA.Audio.unlock();
      pendingMode = btn.dataset.mode;
      GA.UI.screens('select');
    });
  });

  // Character cards → start match
  document.querySelectorAll('.char-card').forEach(card => {
    card.addEventListener('click', () => {
      GA.Audio.play('chime', 760);
      GA.game.startMatch(pendingMode, card.dataset.char, 1);
    });
  });
  document.getElementById('btn-select-back').addEventListener('click', () => GA.UI.screens('menu'));

  // Help
  document.getElementById('btn-help').addEventListener('click', () => GA.UI.screens('help'));
  document.getElementById('btn-help-back').addEventListener('click', () => GA.UI.screens('menu'));

  // Pause
  document.getElementById('btn-resume').addEventListener('click', () => GA.game.togglePause());
  document.getElementById('btn-restart').addEventListener('click', () => {
    GA.game.paused = false; GA.UI.screens(null);
    GA.game.startMatch(GA.game.mode, GA.game.p1Char, GA.game.stage || 1);
  });
  document.getElementById('btn-quit').addEventListener('click', () => GA.game.quitToMenu());

  // Match end: in arcade this retries the current stage; elsewhere it's a rematch
  document.getElementById('btn-rematch').addEventListener('click', () => {
    const g = GA.game;
    const stage = g.mode === 'arcade' ? (g.fighters[0].roundsWon >= 2 && g.stage >= 5 ? 1 : g.stage) : 1;
    g.startMatch(g.mode, g.p1Char, stage);
  });
  document.getElementById('btn-end-menu').addEventListener('click', () => GA.game.quitToMenu());
});
