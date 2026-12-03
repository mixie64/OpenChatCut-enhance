# -*- coding: utf-8 -*-
"""Low-memory OpenChatCut export: render clips sequentially, then mux audio/subs."""
import os, sys, json, sqlite3, subprocess, shutil, re

ENV = os.environ
PID = ENV.get('OCC_PROJECT_ID', '<PROJECT_ID>')
OUT = ENV.get('OCC_OUT', r'<OUTPUT_DIR>\<PROJECT_NAME>.mp4')
MAX_FRAMES = int(ENV.get('OCC_MAX_FRAMES', '0'))
W = int(ENV.get('OCC_W', '1080'))
H = int(ENV.get('OCC_H', '1920'))
OUT_FPS = int(ENV.get('OCC_FPS', '24'))
CQ = ENV.get('OCC_CQ', '20')
CODEC = ENV.get('OCC_CODEC', 'h264')
WITH_SUBS = ENV.get('OCC_SUBS', '0') == '1'
TOTAL_FRAMES = int(ENV.get('OCC_TOTAL_FRAMES', '0'))

FFMPEG = r'<APP_DIR>\resources\app.asar.unpacked\node_modules\ffmpeg-static\ffmpeg.exe'
ASS = r'<APP_DIR>\_work_branch\generated_captions.ass'
WORK = r'<APP_DIR>\_work_branch\export_tmp'

def progress(frame):
    print(f'frame={int(frame)}', flush=True)

def run(args, capture=False):
    p = subprocess.run(args, stdout=subprocess.PIPE if capture else None,
                       stderr=subprocess.PIPE, text=True, encoding='utf-8', errors='replace')
    if p.returncode != 0:
        raise RuntimeError((p.stderr or '')[-1200:])
    return p

def ftime(sec):
    return f'{max(0.0, sec):.4f}'

os.makedirs(WORK, exist_ok=True)
for fn in os.listdir(WORK):
    if fn.startswith('seg_') or fn.startswith('concat_') or fn in ('video_only.mp4','voice.wav','bgm.wav','mixed.wav'):
        try: os.remove(os.path.join(WORK, fn))
        except Exception: pass

db = os.path.expanduser(r'~/.openchatcut/project-store-v1.sqlite3')
c = sqlite3.connect('file:' + db + '?mode=ro', uri=True)
v = c.execute('SELECT v FROM kv WHERE k=?', (f'project:{PID}',)).fetchone()[0]
doc = json.loads(v.decode('utf-8') if isinstance(v, bytes) else v)
t = doc['timelines'][0]
fps = t['fps']
total = max(i['startFrame'] + i['durationInFrames'] for i in t['items'])
range_end = min(total, MAX_FRAMES) if MAX_FRAMES else total
duration = range_end / fps

refdir = os.path.expandvars(r'$APPDATA/openchatcut/public/media/uploads/.references')
mapping = {}
for fn in os.listdir(refdir):
    if not fn.endswith('.json'):
        continue
    try:
        key = '/media/uploads/' + fn[:-5]
        sp = json.load(open(os.path.join(refdir, fn), encoding='utf-8')).get('sourcePath')
        mapping[key] = sp
        if key.endswith('.mp4'):
            mapping[key[:-4] + '.normalized.mp4'] = sp
        elif '.normalized.mp4' in key:
            mapping[key.replace('.normalized.mp4', '.mp4')] = sp
    except Exception:
        pass

track_info = t.get('tracks', {})
def ids(pred):
    return {k for k, info in track_info.items() if pred(info)}
voice_ids = ids(lambda i: 'A1' in (i.get('name') or '') or i.get('role') == 'anchor')
bgm_ids = ids(lambda i: 'A2' in (i.get('name') or '') or i.get('role') == 'follower')

videos = sorted([i for i in t['items'] if i.get('kind') == 'video' and i['startFrame'] < range_end],
                key=lambda i: i['startFrame'])
voices = sorted([i for i in t['items'] if i.get('kind') == 'audio' and i.get('track') in voice_ids and i['startFrame'] < range_end],
                key=lambda i: i['startFrame'])
bgms = sorted([i for i in t['items'] if i.get('kind') == 'audio' and i.get('track') in bgm_ids and i['startFrame'] < range_end],
              key=lambda i: i['startFrame'])

out_total = TOTAL_FRAMES or int(round(duration * OUT_FPS))
progress(0)

# 1. Render each video slice sequentially (one decoder at a time).
segments = []
for idx, item in enumerate(videos):
    src = mapping.get(item.get('src', ''), '')
    if not src or not os.path.exists(src):
        continue
    s = item.get('srcInFrame', 0) / fps
    d = item['durationInFrames'] / fps
    place = item['startFrame'] / fps
    if place + d > duration:
        d = duration - place
    if d <= 0:
        continue
    seg = os.path.join(WORK, f'seg_{idx:04d}.mp4')
    vf = (f'scale={W}:{H}:force_original_aspect_ratio=increase,'
          f'crop={W}:{H},setsar=1,fps={OUT_FPS}')
    enc = 'h264_nvenc' if CODEC == 'h264' else 'hevc_nvenc'
    run([FFMPEG, '-hide_banner', '-loglevel', 'error', '-y',
         '-ss', ftime(s), '-i', src, '-t', ftime(d), '-an',
         '-vf', vf, '-c:v', enc, '-preset', 'p4', '-tune', 'hq',
         '-rc', 'vbr', '-cq', CQ, '-b:v', '0',
         '-pix_fmt', 'yuv420p', seg])
    segments.append(seg)
    progress(int((idx + 1) / max(1, len(videos)) * out_total * 0.7))

if not segments:
    raise RuntimeError('no video segments rendered')

concat_list = os.path.join(WORK, 'concat_list.txt')
with open(concat_list, 'w', encoding='utf-8') as f:
    for seg in segments:
        f.write("file '" + seg.replace('\\', '/').replace("'", "'\\''") + "'\n")
video_only = os.path.join(WORK, 'video_only.mp4')
run([FFMPEG, '-hide_banner', '-loglevel', 'error', '-y',
     '-f', 'concat', '-safe', '0', '-i', concat_list,
     '-c', 'copy', '-an', video_only])
progress(int(out_total * 0.72))

# 2. Build voice PCM track with numpy (no 56-stream adelay filtergraph).
import numpy as np
SR = 48000
n = int(round(duration * SR))
voice = np.zeros((n, 2), dtype=np.float32)
for item in voices:
    src = mapping.get(item.get('src', ''), '')
    if not src or not os.path.exists(src):
        continue
    s = item.get('srcInFrame', 0) / fps
    rate = float(item.get('playbackRate') or 1)
    if rate <= 0:
        rate = 1
    src_frames = item.get('sourceDurationInFrames') or round(item['durationInFrames'] * rate)
    d = src_frames / fps
    place = item['startFrame'] / fps
    if place >= duration or d <= 0:
        continue
    af = f'atrim=start={ftime(s)}:duration={ftime(d)},asetpts=PTS-STARTPTS'
    if rate != 1:
        af += f',atempo={rate:.5f}'
    p = subprocess.run([FFMPEG, '-hide_banner', '-loglevel', 'error', '-i', src,
                        '-af', af, '-f', 'f32le', '-acodec', 'pcm_f32le', '-ac', '2', '-ar', str(SR), 'pipe:1'],
                       stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    if p.returncode != 0:
        continue
    audio = np.frombuffer(p.stdout, dtype='<f4').reshape(-1, 2)
    start = int(round(place * SR))
    end = min(n, start + len(audio))
    if end > start:
        voice[start:end] += audio[:end-start]

voice_wav = os.path.join(WORK, 'voice.wav')
import wave
with wave.open(voice_wav, 'wb') as wf:
    wf.setnchannels(2); wf.setsampwidth(2); wf.setframerate(SR)
    wf.writeframes((np.clip(voice, -1, 1) * 32767).astype('<i2').tobytes())
progress(int(out_total * 0.8))

mixed_wav = voice_wav
if bgms:
    b = bgms[0]
    bsrc = mapping.get(b.get('src', ''), '')
    if bsrc and os.path.exists(bsrc):
        bgm_wav = os.path.join(WORK, 'bgm.wav')
        af = f'atrim=start={ftime(b.get("srcInFrame",0)/fps)}:duration={ftime(duration)},asetpts=PTS-STARTPTS'
        fin = (b.get('fadeInFrames') or 0) / fps
        fout = (b.get('fadeOutFrames') or 0) / fps
        if fin > 0: af += f',afade=t=in:st=0:d={ftime(fin)}'
        if fout > 0: af += f',afade=t=out:st={ftime(max(0,duration-fout))}:d={ftime(fout)}'
        af += ',volume=0.45'
        run([FFMPEG, '-hide_banner', '-loglevel', 'error', '-y',
             '-i', bsrc, '-af', af, '-t', ftime(duration), '-ac', '2', '-ar', str(SR), bgm_wav])
        mixed_wav = os.path.join(WORK, 'mixed.wav')
        run([FFMPEG, '-hide_banner', '-loglevel', 'error', '-y',
             '-i', bgm_wav, '-i', voice_wav,
             '-filter_complex', '[1:a]asplit=2[vs][vm];[0:a][vs]sidechaincompress=threshold=0.02:ratio=4:attack=20:release=300[bd];[vm][bd]amix=inputs=2:duration=longest:normalize=0[outa]',
             '-map', '[outa]', '-t', ftime(duration), '-ac', '2', '-ar', str(SR), mixed_wav])
progress(int(out_total * 0.9))

# 3. Final mux: burn subtitles with only one video stream (low memory).
vf = None
if WITH_SUBS and os.path.exists(ASS):
    ap = ASS.replace('\\', '/').replace(':', '\\:')
    vf = f"ass='{ap}'"
cmd = [FFMPEG, '-hide_banner', '-loglevel', 'error', '-y',
       '-i', video_only, '-i', mixed_wav]
if vf:
    cmd += ['-vf', vf]
cmd += ['-map', '0:v:0', '-map', '1:a:0']
if vf:
    enc = 'h264_nvenc' if CODEC == 'h264' else 'hevc_nvenc'
    cmd += ['-c:v', enc, '-preset', 'p4', '-tune', 'hq', '-rc', 'vbr', '-cq', CQ, '-b:v', '0', '-pix_fmt', 'yuv420p']
else:
    cmd += ['-c:v', 'copy']
cmd += ['-c:a', 'aac', '-b:a', '192k', '-t', ftime(duration), OUT]
run(cmd)
progress(out_total)
print('exit 0', flush=True)
