# -*- coding: utf-8 -*-
"""Generate complete skin token tables (28 tokens each) for OpenChatCut skins.
Outputs JSON to stdout plus a contrast report on stderr-free prints.
Design rules (no font changes, colors only):
  - surfaces: one hue per skin, low saturation, clear lightness steps
  - text: near-neutral (not tinted), high contrast
  - all timeline/track/clip tokens included so every region matches the skin
"""
import colorsys, json, sys

def hsv(h, s, v):
    r, g, b = colorsys.hsv_to_rgb((h % 360) / 360.0, s, v)
    return '#%02x%02x%02x' % (round(r * 255), round(g * 255), round(b * 255))

def hex2rgb(hx):
    hx = hx.lstrip('#'); return tuple(int(hx[i:i + 2], 16) for i in (0, 2, 4))

def rgbstr(hx):
    return ','.join(str(c) for c in hex2rgb(hx))

def lum(hx):
    def f(c):
        c /= 255.0
        return c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4
    r, g, b = hex2rgb(hx); return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b)

def cr(a, b):
    la, lb = lum(a), lum(b); hi, lo = max(la, lb), min(la, lb)
    return (hi + 0.05) / (lo + 0.05)

def mix(a, b, t):
    ra, rb = hex2rgb(a), hex2rgb(b)
    return '#%02x%02x%02x' % tuple(round(ra[i] + (rb[i] - ra[i]) * t) for i in range(3))

# id, hue, surface saturation, accent, deep, accent rgb
SKINS = [
    ('obsidian', 240, 0.06, '#e4e4e7', '#a1a1aa'),
    ('midnight', 220, 0.42, '#60a5fa', '#3b82f6'),
    ('cyber',   235, 0.40, '#22d3ee', '#a855f7'),
    ('forest',  150, 0.36, '#4ade80', '#22c55e'),
    ('crimson', 350, 0.40, '#fb7185', '#ef4444'),
    ('amber',    30, 0.40, '#fbbf24', '#f59e0b'),
    ('teal',    175, 0.38, '#2dd4bf', '#14b8a6'),
    ('rose',    300, 0.30, '#f0abfc', '#d946ef'),
    ('steel',   215, 0.16, '#9db4cc', '#64748b'),
    ('noir',     42, 0.14, '#e5c07b', '#c99a4b'),
]

# universal semantic / coding colors
TRACK = dict(trackVideo='#5b6cf0', trackAudioA1='#e8993f', trackAudioA2='#3fae6a', trackCaption='#c77dff')
CLIP = dict(clipVideo='#3a86c8', clipAudio='#2fa36a', clipMg='#c9508c', clipText='#c9963a')
SEM = dict(success='#3fb950', danger='#f47067', gold='#d7a94c')

def build(hue, ss, accent, deep):
    accent_rgb = rgbstr(accent)
    return {
        'bg': hsv(hue, ss, 0.060), 'inset': hsv(hue, ss, 0.038),
        'panel': hsv(hue, ss * 0.85, 0.105), 'panel-alt': hsv(hue, ss * 0.72, 0.146),
        'hover': hsv(hue, ss * 0.62, 0.215),
        'select': mix(hsv(hue, ss, 0.105), accent, 0.30),
        'accent': accent, 'accent-deep': deep, 'accent-rgb': accent_rgb,
        'accent-soft': 'rgba(%s,.16)' % accent_rgb,
        'on-accent': hsv(hue, ss, 0.045),
        'text': hsv(hue, 0.05, 0.95), 'text-strong': '#ffffff',
        'text-muted': hsv(hue, 0.09, 0.74), 'text-dim': hsv(hue, 0.10, 0.64),
        'ink-rgb': rgbstr(hsv(hue, 0.05, 0.95)), 'shadow-rgb': rgbstr(hsv(hue, ss, 0.060)),
        'border': hsv(hue, ss * 0.58, 0.235), 'border-light': hsv(hue, ss * 0.70, 0.150),
        'tl-track': hsv(hue, ss * 0.90, 0.082), 'tl-side-panel': hsv(hue, ss * 0.85, 0.112),
        **TRACK, **CLIP, **SEM,
    }

out = {}
ok = True
for sid, hue, ss, accent, deep in SKINS:
    out[sid] = build(hue, ss, accent, deep)
    v = out[sid]
    c = {k: (cr(v['text'], v['panel-alt']), cr(v['text-muted'], v['panel-alt']), cr(v['text-dim'], v['panel-alt']),
             cr(v['text-dim'], v['hover']), cr(v['on-accent'], v['accent']), cr(v['text'], v['bg'])) for k in [sid]}[sid]
    flag = '' if (c[0] >= 12 and c[1] >= 6.5 and c[2] >= 4.6 and c[3] >= 3.6 and c[4] >= 5) else '  <-- CHECK'
    if flag: ok = False
    print('%-9s text/alt %5.1f  muted/alt %4.1f  dim/alt %4.1f  dim/hover %4.1f  onAccent %4.1f  text/bg %5.1f%s' % ((sid,) + c + (flag,)))

if '--json' in sys.argv:
    json.dump(out, open(sys.argv[2], 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('written', sys.argv[2], 'all-ok', ok)
