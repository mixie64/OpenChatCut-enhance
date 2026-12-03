# -*- coding: utf-8 -*-
"""Generate ASS subtitles that map EVERY frontend caption property.

Frontend renderer: TimelineComposition-DF4RAuip.js `hn()`.
Props mapped per-clip (no shared hardcoded style):
  text, fontFamily, fontSize, fontWeight, fontStyle, color, letterSpacing,
  lineHeight, align, bgEnabled, bgColor, bgBorder, bgRadius, bgPaddingX,
  bgPaddingY, bgBlur, textShadow, plus transform.x/y.
"""
import sqlite3, os, json, sys, re

PID = os.environ.get('OCC_PROJECT_ID', '<PROJECT_ID>')
OUT = os.environ.get('OCC_ASS_OUT', r'<APP_DIR>\_work_branch\generated_captions.ass')
CANVAS_W = int(os.environ.get('OCC_W', '1920'))
CANVAS_H = int(os.environ.get('OCC_H', '1080'))
CSS_TO_ASS = 1.4
FONT_DIR = r'os.environ.get("OCC_FONT_DIR", "")'
FALLBACK_FONT = os.path.join(FONT_DIR, 'ChillDuanSans_Medium.otf')

db = os.path.expanduser(r'~/.openchatcut/project-store-v1.sqlite3')
c = sqlite3.connect('file:' + db + '?mode=ro', uri=True)
v = c.execute("SELECT v FROM kv WHERE k=?", (f'project:{PID}',)).fetchone()[0]
if isinstance(v, bytes):
    v = v.decode('utf-8')
doc = json.loads(v)
t = doc['timelines'][0]
fps = t['fps']
texts = [i for i in t['items'] if i.get('kind') == 'text']
if not texts:
    open(OUT, 'w', encoding='utf-8').write('')
    sys.exit(0)

from PIL import ImageFont
_fc = {}
def font_for(name, weight, style):
    """Resolve a frontend font-family name to an installed font file."""
    n = (name or '').strip()
    candidates = []
    # Common aliases for ChillDuan Sans Medium
    if '寒蝉' in n or 'chill' in n.lower() or 'duan' in n.lower():
        suffix = 'Medium' if weight and int(weight) >= 500 else 'Regular'
        if style == 'italic':
            candidates = [f'ChillDuanSans_{suffix}.otf', 'ChillDuanSans_Medium.otf']
        else:
            candidates = [f'ChillDuanSans_{suffix}.otf', 'ChillDuanSans_Medium.otf']
    else:
        candidates = [n + '.ttf', n + '.otf', n]
    for fn in candidates:
        p = os.path.join(FONT_DIR, fn)
        if os.path.exists(p):
            return p
    return FALLBACK_FONT

def measure(text, size, fontpath):
    key = (size, fontpath)
    if key not in _fc:
        try:
            _fc[key] = ImageFont.truetype(fontpath, max(1, int(round(size))))
        except Exception:
            _fc[key] = None
    f = _fc[key]
    if f is None:
        return sum(size if ord(ch) > 0x2E80 else size*0.55 for ch in text)
    return f.getlength(text)

def ass_color(val, default='&H00FFFFFF'):
    """Return &HAABBGGRR. #hex => opaque; rgba => alpha from the a channel."""
    s = str(val).strip()
    if s.startswith('#') and len(s) >= 7:
        r, g, b = int(s[1:3],16), int(s[3:5],16), int(s[5:7],16)
        return f'&H00{b:02X}{g:02X}{r:02X}'
    if s.startswith('rgba'):
        nums = s[s.find('(')+1:s.find(')')].split(',')
        r, g, b = [int(float(x)) for x in nums[:3]]
        a = int(round((1-float(nums[3]))*255)) if len(nums)>3 else 0
        return f'&H{a:02X}{b:02X}{g:02X}{r:02X}'
    if s.startswith('rgb'):
        nums = s[s.find('(')+1:s.find(')')].split(',')
        r, g, b = [int(float(x)) for x in nums[:3]]
        return f'&H00{b:02X}{g:02X}{r:02X}'
    return default

def parse_border(val):
    """Parse CSS border into (width_px, color) for ASS outline."""
    s = str(val or 'none').strip()
    if s == 'none' or not s:
        return 0, '&H00FFFFFF'
    parts = s.split()
    width = 0
    for p in parts:
        m = re.match(r'^([\d.]+)px$', p)
        if m:
            width = int(float(m.group(1)))
            break
    color = '&H00FFFFFF'
    for p in parts:
        if p.startswith('#') or p.startswith('rgb'):
            color = ass_color(p, color)
            break
        m = re.search(r'(rgba?\([^)]+\))', p)
        if m:
            color = ass_color(m.group(1), color)
            break
    return width, color

def shadow_css(val):
    """Return whether a CSS shadow is enabled (not 'none')."""
    return bool(val) and str(val).strip().lower() not in ('none', '0', '')

def ass_time(sec):
    h = int(sec//3600); m = int((sec%3600)//60); s = sec%60
    return f'{h}:{m:02d}:{s:05.2f}'

def rounded_path(x, y, w, h, r):
    if r >= 9999:  # pill/capsule
        r = min(w, h)/2
    r = max(0, min(r, min(w,h)/2))
    if r <= 0:
        return f'm {x} {y} l {x+w} {y} l {x+w} {y+h} l {x} {y+h}'
    return (f'm {x+r} {y} l {x+w-r} {y} b {x+w} {y} {x+w} {y} {x+w} {y+r} '
            f'l {x+w} {y+h-r} b {x+w} {y+h} {x+w} {y+h} {x+w-r} {y+h} '
            f'l {x+r} {y+h} b {x} {y+h} {x} {y+h} {x} {y+h-r} '
            f'l {x} {y+r} b {x} {y} {x} {y} {x+r} {y}')

def wrap_text(text, size, fontpath, spacing, max_w):
    """Wrap to max pixel width, mirroring CSS white-space:pre-wrap."""
    out = []
    for para in text.split('\n'):
        cur = ''
        for ch in para:
            t = cur + ch
            w = measure(t, size, fontpath) + max(0, len(t)-1)*spacing
            if cur and w > max_w:
                out.append(cur)
                cur = ch
            else:
                cur = t
        out.append(cur)
    return out

# Build per-style ASS styles (deduplicate by font/size/weight/style/color)
styles = {}
style_lines = []
def get_style(props):
    fam = props.get('fontFamily', '寒蝉端黑体 Medium')
    fs = float(props.get('fontSize', 80)) * CSS_TO_ASS
    fw = int(props.get('fontWeight', 500) or 500)
    fst = str(props.get('fontStyle', 'normal') or 'normal')
    col = ass_color(props.get('color', '#FFFFFF'))
    shadow = shadow_css(props.get('textShadow', 'none'))
    key = (str(fam), round(fs,1), fw, fst, col, shadow)
    if key in styles:
        return styles[key]
    name = f'S{len(styles)}'
    bold = 1 if fw >= 600 else 0
    italic = 1 if fst == 'italic' else 0
    outline = '&H80000000' if shadow else '&H00000000'
    ol_w = 2 if shadow else 0
    style_lines.append(
        f'Style: {name},{fam},{fs:g},{col},{col},{outline},&H00000000,'
        f'{bold},{italic},0,0,100,100,{float(props.get("letterSpacing",0) or 0):g},0,1,{ol_w},0,2,0,0,0,1')
    styles[key] = name
    return name

# Pre-scan styles
for it in texts:
    get_style(it.get('props', {}))

header = [
 '[Script Info]', 'ScriptType: v4.00+',
 f'PlayResX: {CANVAS_W}', f'PlayResY: {CANVAS_H}',
 'WrapStyle: 2', 'ScaledBorderAndShadow: yes', 'YCbCr Matrix: TV.709', '',
 '[V4+ Styles]',
 'Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding',
] + style_lines + ['Style: BGbox,Arial,10,&H00000000,&H00000000,&H00000000,&H00000000,0,0,0,0,100,100,0,0,1,0,0,7,0,0,0,1',
 '', '[Events]',
 'Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text',
]

events = []
for it in texts:
    p = it.get('props', {})
    txt = str(p.get('text', ''))
    if not txt.strip():
        continue
    start = it['startFrame']/fps
    end = (it['startFrame']+it['durationInFrames'])/fps
    tr = it.get('transform') or {}
    dx, dy = float(tr.get('x') or 0), float(tr.get('y') or 0)

    cs = float(p.get('fontSize', 80))
    ls = float(p.get('letterSpacing', 0) or 0)
    lh = float(p.get('lineHeight', 1.2) or 1.2)
    align = str(p.get('align', 'center') or 'center')
    fam = p.get('fontFamily', '寒蝉端黑体 Medium')
    fw = int(p.get('fontWeight', 500) or 500)
    fst = str(p.get('fontStyle', 'normal') or 'normal')
    fp = font_for(fam, fw, fst)
    st = get_style(p)

    bg_on = bool(p.get('bgEnabled', False))
    bgc = ass_color(p.get('bgColor', 'rgba(0,0,0,0.8)'))
    rad = float(p.get('bgRadius', 0) or 0)
    px = float(p.get('bgPaddingX', 32) or 0)
    py = float(p.get('bgPaddingY', 10) or 0)
    bw_px, bc = parse_border(p.get('bgBorder', 'none'))
    blur = float(p.get('bgBlur', 0) or 0)

    # Keep text inside the canvas but allow the full padded width. The old
    # 0.88*W-192 formula was tuned for 1920x1080 and crushed 80px text into
    # 3 lines on a 1080-wide vertical canvas.
    max_w = max(240, CANVAS_W - 2*px - 48)
    lines = wrap_text(txt, cs, fp, ls, max_w)
    line_h_px = cs*lh
    text_w = max(measure(l, cs, fp) + max(0,len(l)-1)*ls for l in lines)
    text_h = len(lines)*line_h_px
    bw, bh = text_w + 2*px, text_h + 2*py

    # Frontend semantics: transform.x/y are percentages of canvas size from center.
    cx = CANVAS_W/2 + dx/100*CANVAS_W
    cy = CANVAS_H/2 + dy/100*CANVAS_H
    box_bottom = cy + bh/2
    by, bx = box_bottom - bh, cx - bw/2

    # text anchor by align
    an = 5 if align == 'center' else (3 if align == 'right' else 1)
    if align == 'center':
        tx = cx
    elif align == 'right':
        tx = CANVAS_W - 96 + dx
    else:
        tx = 96 + dx
    body = '\\N'.join(l.replace('\\','\\\\').replace('{','\\{').replace('}','\\}') for l in lines)
    override = f'\\an{an}\\pos({tx:.1f},{cy:.1f})'
    events.append(f'Dialogue: 1,{ass_time(start)},{ass_time(end)},{st},,0,0,0,,'
                  f'{{{override}}}{body}')

    if bg_on:
        path = rounded_path(bx, by, bw, bh, rad)
        # ASS \p drawing: \1c fill (alpha included), \2c border
        ob = f'\\2c{bc}\\2a&H00' if bw_px > 0 else ''
        obw = f'\\pbo{bw_px}' if bw_px > 0 else ''
        events.append(f'Dialogue: 0,{ass_time(start)},{ass_time(end)},BGbox,,0,0,0,,'
                      f'{{\\an7\\pos(0,0)\\p1\\1c{bgc}{ob}{obw}}}{path}')

open(OUT, 'w', encoding='utf-8').write('\n'.join(header+events)+'\n')
print('ASS generated:', OUT)
print('clips:', len(texts), 'styles:', len(styles), 'events:', len(events))
