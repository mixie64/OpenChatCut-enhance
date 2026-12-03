# -*- coding: utf-8 -*-
"""Run the generated ffmpeg command, streaming frame progress to a status file."""
import subprocess, shlex, time, os, sys, re, json

STATUS_FILE = r'<APP_DIR>\_work_branch\ffmpeg_progress.json'

cmdfile = r'<APP_DIR>\_work_branch\export_cmd.txt'
raw = open(cmdfile, encoding='utf-8').read()
args = [a.strip('"') for a in shlex.split(raw, posix=False)]

out = None
for i, a in enumerate(args):
    if a.lower().endswith('.mp4') and i > 0 and args[i-1] not in ('-i',):
        out = a

# total frames from env (set by server)
total = int(os.environ.get('OCC_TOTAL_FRAMES', '0'))
started = time.time()
progress = {'frame': 0, 'total': total, 'running': True, 'started': started}

def write_status():
    progress['elapsed'] = time.time() - started
    try:
        open(STATUS_FILE, 'w', encoding='utf-8').write(json.dumps(progress))
    except Exception:
        pass

write_status()
proc = subprocess.Popen(args, stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
                        text=True, encoding='utf-8', errors='replace', bufsize=1)
err_lines = []
for line in proc.stdout:
    err_lines.append(line)
    m = re.search(r'frame=\s*(\d+)', line)
    if m:
        progress['frame'] = int(m.group(1))
        write_status()

proc.wait()
progress['running'] = False
progress['exit'] = proc.returncode
if proc.returncode != 0:
    progress['error'] = ''.join(err_lines[-30:])[-1500:]
write_status()

print('exit', proc.returncode, 'elapsed', round(time.time() - started, 2))
if out and os.path.exists(out):
    print('size MB', round(os.path.getsize(out)/1024/1024, 1))
if proc.returncode != 0:
    print('stderr:', progress.get('error', '')[:600])
    sys.exit(proc.returncode if proc.returncode < 256 else 1)
