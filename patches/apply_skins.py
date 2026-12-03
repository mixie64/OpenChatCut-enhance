# -*- coding: utf-8 -*-
"""Apply complete skin token tables to occ-settings.js and the stylesheet."""
import json, re, sys

SK = json.load(open(r'<APP_DIR>\_work_branch\skins.json', encoding='utf-8'))

def var_name(k):
    k = re.sub(r'([A-Z])', lambda m: '-' + m.group(1).lower(), k)
    return '--cc-' + k

ORDER = list(next(iter(SK.values())).keys())

# ---------- JS ----------
jp = r'<APP_DIR>\resources\dist\occ-settings.js'
js = open(jp, encoding='utf-8').read()
a = js.index('var SKIN_VARS = {')
b = js.index('\n  };', a) + len('\n  };')
lines = ['var SKIN_VARS = {']
for sid, v in SK.items():
    lines.append('    %s:{%s},' % (sid, ','.join("'%s':'%s'" % (k, v[k].replace("'", "\\'")) for k in ORDER)))
lines.append('  };')
js = js[:a] + '\n'.join(lines) + js[b:]

a = js.index('// inline variables as a guaranteed fallback')
b = js.index("try { localStorage.setItem(SKIN_KEY, id); }", a)
new_apply = """// inline variables as a guaranteed fallback (all 32 tokens per skin)
    var v = SKIN_VARS[id];
    if (v) {
      var r = document.documentElement.style;
      Object.keys(v).forEach(function (k) {
        r.setProperty(OCC_VAR_NAME[k] || k, v[k]);
      });
    }
    try { window.dispatchEvent(new CustomEvent('occ:skin', { detail: { id: id, vars: v } })); } catch (e) {}
    """
js = js[:a] + new_apply + js[b:]
# token-name map
if 'var OCC_VAR_NAME' not in js:
    mp = 'var OCC_VAR_NAME = {' + ','.join("'%s':'%s'" % (k, var_name(k)) for k in ORDER) + '};\n  '
    js = js.replace('var SKIN_VARS = {', mp + 'var SKIN_VARS = {', 1)
open(jp, 'w', encoding='utf-8').write(js)
print('js patched; SKIN_VARS keys', len(ORDER))

# ---------- CSS ----------
cp = r'<APP_DIR>\_work_branch\src\index-DujpKoDB.css.modified'
css = open(cp, encoding='utf-8').read()
names = {'obsidian': '曜石黑 · 极简黑白', 'midnight': '午夜蓝 · 深蓝沉稳', 'cyber': '赛博霓虹 · 青紫高对比',
         'forest': '森林墨绿 · 自然深绿', 'crimson': '赤霞 · 暗红热情', 'amber': '琥珀 · 暖棕怀旧',
         'teal': '深海 · 青绿冷静', 'rose': '玫瑰紫 · 柔和紫粉', 'steel': '石墨蓝 · 工业灰蓝', 'noir': '暗夜金 · 黑金奢华'}
i = 1
blocks = []
for sid, v in SK.items():
    decls = '; '.join('%s:%s' % (var_name(k), v[k]) for k in ORDER)
    blocks.append('/* %d. %s */\nhtml[data-occ-skin="%s"] {\n  %s;\n}\n' % (i, names[sid], sid, decls))
    i += 1
a = css.index('/* 1. 曜石黑')
b = css.index('/* 皮肤通用微调')
css = css[:a] + '\n'.join(blocks) + '\n' + css[b:]
open(cp, 'w', encoding='utf-8').write(css)
print('css skins replaced; braces', css.count('{'), css.count('}'))
