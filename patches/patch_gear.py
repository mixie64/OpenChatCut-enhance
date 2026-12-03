p = r'<APP_DIR>\resources\dist\occ-settings.js'
s = open(p, encoding='utf-8', errors='replace').read()

old = """  // 反复尝试挂载（React 异步渲染）
  var tries = 0;
  var timer = setInterval(function () {
    addGearButton();
    if (document.querySelector('.occ-settings-gear') || ++tries > 120) clearInterval(timer);
  }, 250);"""

new = """  // 持续挂载：React 会重渲染顶栏，切工程后按钮会被冲掉，
  // 用 MutationObserver 监听 DOM 变化，一旦丢失立即重新挂载。
  function ensureGear() {
    if (document.querySelector('.occ-settings-gear')) return;
    var actions = document.querySelector('.cc-topbar-actions');
    if (actions) addGearButton();
  }
  ensureGear();
  var obs = new MutationObserver(function () { ensureGear(); });
  obs.observe(document.body, { childList: true, subtree: true });
  // 兜底：每 2 秒检查一次（防止 observer 在某些 React 更新下没触发）
  setInterval(ensureGear, 2000);"""

print('count', s.count(old))
assert s.count(old) == 1
s = s.replace(old, new)
open(p, 'w', encoding='utf-8', errors='replace').write(s)
print('gear mount fixed')
