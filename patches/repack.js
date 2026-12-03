// Repack app.asar with a skin-following native title bar.
// Usage: node repack.js <step>   step = extract | pack | verify
const asar = require('./node_modules/asar');
const fs = require('fs');
const path = require('path');

const PROD = '<APP_DIR>/resources/app.asar';
const SRC = '<APP_DIR>/_work_branch/repack_src';
const OUT = '<APP_DIR>/_work_branch/app.asar.new';
const UNPACK_GLOB = '**/*.{exe,node,dll,wasm,dylib,lib}';
const ENTRY = 'desktop-dist/app-main.mjs';

function unpackedList(archive) {
  const h = asar.getRawHeader(archive); const out = [];
  const walk = (node, prefix) => {
    if (node.files) { for (const k of Object.keys(node.files)) walk(node.files[k], prefix + '/' + k); }
    else if (node.unpacked) out.push(prefix);
  };
  walk(h.header, ''); return out.sort();
}
function countFiles(archive) {
  const h = asar.getRawHeader(archive); let n = 0;
  const walk = (node) => { if (node.files) { for (const k of Object.keys(node.files)) walk(node.files[k]); } else n++; };
  walk(h.header); return n;
}

const step = process.argv[2];

if (step === 'extract') {
  fs.rmSync(SRC, { recursive: true, force: true });
  asar.extractAll(PROD, SRC);
  const s = fs.readFileSync(path.join(SRC, ENTRY), 'utf8');
  const a = s.indexOf('function applyDesktopWindowFrame(');
  const b = s.indexOf('// desktop/window-scale.ts', a);
  if (a < 0 || b < 0 || b - a > 600) throw new Error('anchor not found ' + a + ' ' + b);
  const replacement = `function applyDesktopWindowFrame(win, platform2 = process.platform) {
  if (platform2 === "darwin") { win.setWindowButtonVisibility(false); return; }
  if (platform2 !== "win32" || typeof win.setTitleBarOverlay !== "function") return;
  // BRANCH: follow the in-app skin. Poll the page for the title bar color and
  // repaint the native window controls so they never clash with the skin.
  let last = "";
  const probe = "(function(){function hx(v){v=(v||'').trim();if(v.charAt(0)==='#')return v;var m=v.match(/rgb\\\\((\\\\d+),\\\\s*(\\\\d+),\\\\s*(\\\\d+)/);if(!m)return '';return '#'+[1,2,3].map(function(i){return ('0'+(+m[i]).toString(16)).slice(-2)}).join('')}function mix(a,b,t){var r='#';for(var i=1;i<7;i+=2){var x=parseInt(a.substr(i,2),16),y=parseInt(b.substr(i,2),16);r+=('0'+Math.round(x+(y-x)*t).toString(16)).slice(-2)}return r}var st=getComputedStyle(document.documentElement);var p=hx(st.getPropertyValue('--cc-panel')),q=hx(st.getPropertyValue('--cc-panel-alt')),t=hx(st.getPropertyValue('--cc-text-strong'));if(!p||!q)return '';return mix(p,q,0.5)+'|'+(t||'#f2f4f8')})()";
  const sync = () => {
    if (win.isDestroyed()) return;
    const wc = win.webContents;
    if (!wc || wc.isDestroyed() || wc.isLoading()) return;
    wc.executeJavaScript(probe, true).then((r) => {
      if (!r || r === last || win.isDestroyed()) return;
      last = r;
      const parts = r.split("|");
      try { win.setTitleBarOverlay({ color: parts[0], symbolColor: parts[1], height: 34 }); } catch {}
    }).catch(() => {});
  };
  win.webContents.on("did-finish-load", () => setTimeout(sync, 800));
  setInterval(sync, 2000);
}
  `;
  fs.writeFileSync(path.join(SRC, ENTRY), s.slice(0, a) + replacement + s.slice(b));
  console.log('extracted + patched; old fn len', b - a, 'new len', replacement.length);
}

if (step === 'pack') {
  fs.rmSync(OUT, { force: true });
  fs.rmSync(OUT + '.unpacked', { recursive: true, force: true });
  asar.createPackageWithOptions(SRC, OUT, { unpack: UNPACK_GLOB }).then(() => console.log('packed'));
}

if (step === 'verify') {
  const before = unpackedList(PROD), after = unpackedList(OUT);
  const same = before.length === after.length && before.every((p, i) => p === after[i]);
  const s = asar.extractFile(OUT, ENTRY).toString();
  const patched = s.includes('follow the in-app skin') && s.includes('setTitleBarOverlay({ color: parts[0]');
  console.log('files', countFiles(PROD), '->', countFiles(OUT));
  console.log('unpacked same:', same, before.length, after.length);
  console.log('patched:', patched);
  console.log('size MB', (fs.statSync(OUT).size / 1048576).toFixed(0));
  process.exit(same && patched ? 0 : 1);
}
