# -*- coding: utf-8 -*-
"""Local HTTP service for OpenChatCut fast ffmpeg export with live frame progress."""
import http.server, json, os, subprocess, threading, time, sys

PORT = 5198
CURRENT_PROJECT_ID = '<PROJECT_ID>'  # <PROJECT_NAME>; update when switching projects
PROGRESS_FILE = r'<APP_DIR>\_work_branch\ffmpeg_progress.json'
BUILD = r'<APP_DIR>\_work_branch\src\build_ffmpeg_export.py'
RUN = r'<APP_DIR>\_work_branch\src\run_export.py'
PY = sys.executable

STATUS = {'running': False, 'frame': 0, 'total': 0, 'message': '', 'output': '', 'error': '', 'start': 0}
HISTORY = []  # completed/failed export records
CURRENT_PROC = {'build': None, 'run': None}
lock = threading.Lock()


def project_doc(project_id=None):
    """Resolve a project by id, or fall back to the most recently updated project."""
    import sqlite3
    db = os.path.expanduser(r'~/.openchatcut/project-store-v1.sqlite3')
    try:
        c = sqlite3.connect('file:' + db + '?mode=ro', uri=True)
        if project_id:
            v = c.execute("SELECT v FROM kv WHERE k=?", (f'project:{project_id}',)).fetchone()
            if v:
                raw = v[0]
                if isinstance(raw, bytes):
                    raw = raw.decode('utf-8')
                return project_id, json.loads(raw)
        best, best_ts = None, -1
        for k, raw in c.execute("SELECT k,v FROM kv WHERE k LIKE 'project:%'").fetchall():
            try:
                doc = json.loads(raw.decode('utf-8') if isinstance(raw, bytes) else raw)
                ts = doc.get('updatedAt', 0) or 0
            except Exception:
                continue
            if ts > best_ts:
                best, best_ts = (k.split('project:', 1)[1], doc), ts
        return best if best else (None, None)
    except Exception:
        return None, None


def total_frames(project_id=None):
    """Read total frames from the selected project timeline."""
    pid, doc = project_doc(project_id)
    if not doc:
        return 0
    try:
        t = doc['timelines'][0]
        return max(i['startFrame'] + i['durationInFrames'] for i in t['items'])
    except Exception:
        return 0


def do_export(params):
    with lock:
        if STATUS['running']:
            return
    frames_req = int(params.get('frames', 0))
    subs = bool(params.get('subs', True))
    out = params.get('out', '')
    pid, _doc = project_doc(params.get('projectId') or CURRENT_PROJECT_ID)
    proj_w = proj_h = None
    if _doc:
        try:
            tl = _doc['timelines'][0]
            proj_w, proj_h = tl.get('width'), tl.get('height')
        except Exception:
            pass
    full = total_frames(pid)
    total = frames_req if frames_req else full
    with lock:
        STATUS.update(running=True, frame=0, total=total,
                      message='准备导出…', output=out, error='', start=time.time())

    env = os.environ.copy()
    if pid:
        env['OCC_PROJECT_ID'] = pid
    else:
        env.pop('OCC_PROJECT_ID', None)
    env['OCC_MAX_FRAMES'] = str(frames_req)
    env['OCC_SUBS'] = '1' if subs else '0'
    env['OCC_OUT'] = out
    # UI export dialog keeps sending 1920x1080 defaults even for a vertical project;
    # the stored timeline canvas is authoritative for the actual output shape.
    env['OCC_W'] = str(proj_w or params.get('width', 1920))
    env['OCC_H'] = str(proj_h or params.get('height', 1080))
    env['OCC_CQ'] = str(params.get('cq', 20))
    env['OCC_TOTAL_FRAMES'] = str(total)
    env['OCC_FPS'] = str(params.get('fps', 24))
    env['OCC_CODEC'] = str(params.get('codec', 'h264'))
    env['OCC_FORMAT'] = str(params.get('format', 'mp4'))
    env['OCC_BITRATE_MODE'] = str(params.get('bitrateMode', 'cq'))
    env['OCC_BITRATE'] = str(params.get('bitrate', '6M'))
    # total display frames scale with export fps (timeline seconds * export fps)
    if total:
        seconds = total / 30.0  # project fps from timeline
        env['OCC_TOTAL_FRAMES'] = str(int(seconds * int(params.get('fps', 24))))
        with lock:
            STATUS['total'] = int(seconds * int(params.get('fps', 24)))

    def worker():
        try:
            if os.path.exists(PROGRESS_FILE):
                os.remove(PROGRESS_FILE)
            STATUS['message'] = '生成导出命令…'
            bp = subprocess.Popen([PY, BUILD], env=env, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
            CURRENT_PROC['build'] = bp
            _, be = bp.communicate(timeout=60)
            if bp.returncode != 0:
                raise RuntimeError(be[:500])
            STATUS['message'] = '正在渲染…'
            rp = subprocess.Popen([PY, RUN], env=env, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
            CURRENT_PROC['run'] = rp
            ro, re_ = rp.communicate(timeout=7200)
            r2 = type('R', (), {'returncode': rp.returncode, 'stderr': (ro or '') + (re_ or '')})()
            if r2.returncode != 0:
                raise RuntimeError(r2.stderr[-800:] or 'ffmpeg failed')
            with lock:
                STATUS['frame'] = STATUS['total']
                STATUS['message'] = '导出完成'
                STATUS['running'] = False
                HISTORY.append({'output': STATUS['output'], 'message': '导出完成',
                                'frames': STATUS['total'], 'time': time.time()})
        except Exception as e:
            with lock:
                STATUS['error'] = str(e)[:800]
                STATUS['message'] = '导出失败'
                STATUS['running'] = False
                HISTORY.append({'output': STATUS['output'], 'message': '导出失败',
                                'error': str(e)[:200], 'time': time.time()})

    threading.Thread(target=worker, daemon=True).start()


class H(http.server.BaseHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def _send(self, obj, code=200):
        data = json.dumps(obj, ensure_ascii=False).encode('utf-8')
        self.send_response(code)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.send_header('Access-Control-Allow-Methods', 'GET,POST,OPTIONS')
        self.send_header('Content-Length', str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_OPTIONS(self):
        self._send({})

    def do_GET(self):
        if self.path.startswith('/status'):
            with lock:
                s = dict(STATUS)
            try:
                if os.path.exists(PROGRESS_FILE):
                    p = json.load(open(PROGRESS_FILE, encoding='utf-8'))
                    if p.get('running'):
                        s['frame'] = p.get('frame', s['frame'])
                        s['total'] = p.get('total', s['total'])
                        s['elapsed'] = p.get('elapsed', 0)
            except Exception:
                pass
            self._send(s)
        elif self.path.startswith('/queue'):
            with lock:
                q = {'current': dict(STATUS), 'history': list(HISTORY[-10:])}
            self._send(q)
        elif self.path.startswith('/ping'):
            self._send({'ok': True})
        else:
            self._send({'error': 'not found'}, 404)

    def do_POST(self):
        if self.path.startswith('/cancel'):
            with lock:
                was_running = STATUS['running']
                procs = [CURRENT_PROC.get('build'), CURRENT_PROC.get('run')]
            killed = []
            for p in procs:
                if p and p.poll() is None:
                    try:
                        p.terminate()
                        killed.append(p.pid)
                    except Exception:
                        pass
            # also kill child ffmpeg processes spawned by run_export.py
            if killed:
                try:
                    subprocess.run(['taskkill', '/F', '/T', '/PID', str(killed[-1])],
                                   capture_output=True, timeout=10)
                except Exception:
                    pass
                # Also terminate any ffmpeg children of the export worker
                try:
                    subprocess.run(['taskkill', '/F', '/IM', 'ffmpeg.exe'],
                                   capture_output=True, timeout=10)
                except Exception:
                    pass
            with lock:
                STATUS['running'] = False
                if was_running:
                    STATUS['message'] = '已取消'
                    STATUS['error'] = ''
            self._send({'cancelled': was_running})
            return
        if self.path.startswith('/export'):
            n = int(self.headers.get('Content-Length', 0))
            try:
                params = json.loads(self.rfile.read(n) or b'{}')
            except Exception:
                params = {}
            do_export(params)
            self._send({'started': True})
        else:
            self._send({'error': 'not found'}, 404)


if __name__ == '__main__':
    print(f'fast export server on http://127.0.0.1:{PORT}', flush=True)
    http.server.HTTPServer(('127.0.0.1', PORT), H).serve_forever()
