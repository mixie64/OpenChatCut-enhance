/* OpenChatCut home screen enhancement.
   Tags home elements with stable classes so CSS can unify the look with the
   editor/settings panels. Uses MutationObserver to survive React re-renders. */
(function () {
  'use strict';

  function markCard(ch) {
    if (ch.tagName === 'BUTTON') {
      if (!ch.classList.contains('occ-home-new')) ch.classList.add('occ-home-new');
    } else if (!ch.classList.contains('occ-home-card')) {
      ch.classList.add('occ-home-card');
    }
  }

  function mark() {
    // Only the home screen has .cc-window-titlebar (editor uses .cc-topbar)
    var titlebar = document.querySelector('.cc-window-titlebar');
    if (!titlebar) return;
    var main = document.querySelector('main');
    if (!main) return;

    if (!main.classList.contains('occ-home-main')) main.classList.add('occ-home-main');
    var container = main.firstElementChild;
    if (container && !container.classList.contains('occ-home-container')) {
      container.classList.add('occ-home-container');
    }

    var h1 = container && container.querySelector('h1');
    if (h1) {
      if (!h1.classList.contains('occ-home-title')) h1.classList.add('occ-home-title');
      var bar = h1.parentElement;
      if (bar && !bar.classList.contains('occ-home-bar')) bar.classList.add('occ-home-bar');
      if (bar) {
        Array.prototype.forEach.call(bar.querySelectorAll(':scope > span'), function (sp) {
          if ((sp.querySelector('button') || sp.querySelector('input')) &&
              !sp.classList.contains('occ-home-bar-actions')) {
            sp.classList.add('occ-home-bar-actions');
          }
        });
      }
    }

    // project grid: the div using auto-fill grid-template-columns
    var grid = null;
    if (container) {
      var candidates = container.querySelectorAll('div');
      for (var i = 0; i < candidates.length; i++) {
        var st = candidates[i].getAttribute('style') || '';
        if (st.indexOf('grid-template-columns') >= 0 && st.indexOf('auto-fill') >= 0) {
          grid = candidates[i]; break;
        }
      }
    }
    if (grid) {
      if (!grid.classList.contains('occ-home-grid')) grid.classList.add('occ-home-grid');
      Array.prototype.forEach.call(grid.children, markCard);
    }
  }


  /* ---- editor top bar: ghost icon buttons + one solid primary ---- */
  function tagTopbar() {
    var bar = document.querySelector('.cc-topbar');
    if (!bar) return;
    var nodes = bar.querySelectorAll('button, [role="button"]');
    Array.prototype.forEach.call(nodes, function (b) {
      if (b.classList.contains('occ-settings-gear')) return;
      if (b.closest('.occ-fast-panel') || b.closest('.ocs-overlay')) return;
      var txt = (b.textContent || '').replace(/\s+/g, '');
      if (txt === '导出') {
        if (!b.classList.contains('occ-btn-primary')) b.classList.add('occ-btn-primary');
      } else if (txt === '' && b.querySelector('svg')) {
        if (!b.classList.contains('occ-tb-btn')) b.classList.add('occ-tb-btn');
      }
    });
  }

  /* ---- home: replace stock logo badges with a clean wordmark ---- */
  function wordmark() {
    var bar = document.querySelector('.cc-window-titlebar');
    if (!bar || !bar.querySelector || bar.querySelector('.occ-wordmark')) return;
    var spans = bar.children, anchor = null;
    for (var i = 0; i < spans.length; i++) {
      var t = spans[i].textContent || '';
      if (spans[i].tagName === 'SPAN' && t.charAt(0) === '\u00B7') { anchor = spans[i]; break; }
    }
    if (!anchor) return;
    var w = document.createElement('span');
    w.className = 'occ-wordmark';
    w.innerHTML = 'Open<b>Chat</b>Cut';
    bar.insertBefore(w, anchor);
    bar.classList.add('occ-has-wordmark');
  }

  function run() { mark(); tagTopbar(); wordmark(); }
  run();
  try {
    var obs = new MutationObserver(function () { run(); });
    obs.observe(document.body, { childList: true, subtree: true });
  } catch (e) {}
  setInterval(run, 1500);
})();
