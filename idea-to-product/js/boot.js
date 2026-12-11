/* boot.js — plugs the interactive boards into the existing page: replaces the page renderers of the upgraded steps,
   keeps the page's storage / backup functions in step, adds the inspiration gallery button, then re-renders once. */
(function () {
  'use strict';
  const L = window.L2P;
  L.install();
  const map = { 1: 'research', 3: 'spec', 4: 'journey', 5: 'prompt', 2: 'poster', 6: 'pitch', 7: 'rehearse', 8: 'summary' };
  for (const [i, name] of Object.entries(map)) if (L.pages && L.pages[name]) pages[i] = L.pages[name];

  const _ul = window.updateLive;
  window.updateLive = function (k) { _ul(k); L.fieldHooks.forEach((h) => h(k)); };

  // gallery entry in the top bar (work mode only: the welcome screen stays a clean, standalone screen)
  const top = document.querySelector('.top-actions');
  if (top && !document.getElementById('lGalleryBtn')) {
    const b = document.createElement('button'); b.type = 'button'; b.id = 'lGalleryBtn'; b.className = 'btn small l-top-gallery'; b.dataset.l = 'gal:show';
    b.innerHTML = ic('spark') + '<span class="home-label">השראה</span>'; b.title = 'גלריית השראה'; top.insertBefore(b, top.firstChild.nextSibling);
  }
  L.initLang();
  // Keep derived AI fields current before persistence, including when a source changes outside the AI workspace.
  const saveProject = window.save;
  window.save = function () {
    L.syncPrompt();
    return saveProject.apply(this, arguments);
  };
  render();
})();
