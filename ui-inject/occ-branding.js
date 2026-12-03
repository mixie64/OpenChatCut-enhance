/* OpenChatCut branding: Frieren icon at top-left of home + editor.
   Pure CSS injection, no main bundle changes. */
(function () {
  'use strict';
  var ICON = '/frieren.png';
  var style = document.createElement('style');
  style.textContent = `
    .occ-frieren {
      width: 34px; height: 34px; flex: 0 0 34px;
      background-image: url('${ICON}');
      background-size: contain; background-repeat: no-repeat; background-position: center bottom;
      filter: drop-shadow(0 2px 4px rgba(0,0,0,.35));
      border-radius: 8px;
      pointer-events: none;
      z-index: 5;
    }
    /* Home screen titlebar */
    .cc-window-titlebar { gap: 8px !important; }
    .cc-window-titlebar::before {
      content: ''; display: block;
      width: 34px; height: 34px; flex: 0 0 34px;
      background-image: url('${ICON}');
      background-size: contain; background-repeat: no-repeat; background-position: center bottom;
      filter: drop-shadow(0 2px 4px rgba(0,0,0,.35));
      margin-left: -6px;
    }
    /* Editor topbar: place before the home button */
    .cc-topbar::before {
      content: ''; display: block;
      width: 30px; height: 30px; flex: 0 0 30px;
      background-image: url('${ICON}');
      background-size: contain; background-repeat: no-repeat; background-position: center bottom;
      filter: drop-shadow(0 2px 4px rgba(0,0,0,.35));
      margin-left: 4px;
    }
    .cc-topbar-title { margin-left: 2px; }
  `;
  document.head.appendChild(style);
})();
