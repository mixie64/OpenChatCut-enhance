/* OpenChatCut 极速导出：默认选中、隐藏成片标签、队列查看 */
(function () {
  'use strict';
  var API = 'http://127.0.0.1:5198';
  var pollTimer = null;
  var exportRunning = false;

  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      if (k === 'class') n.className = attrs[k];
      else if (k === 'text') n.textContent = attrs[k];
      else if (k.slice(0, 2) === 'on') n.addEventListener(k.slice(2).toLowerCase(), attrs[k]);
      else if (attrs[k] != null) n.setAttribute(k, attrs[k]);
    });
    if (kids) (Array.isArray(kids) ? kids : [kids]).forEach(function (c) {
      if (c) n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
    });
    return n;
  }

  function currentProjectName() {
    var t = document.querySelector('.cc-topbar-title span') || document.querySelector('.cc-topbar-title');
    if (t && t.textContent.trim()) return t.textContent.trim();
    var h = document.querySelector('.cc-topbar-title input');
    if (h && h.value.trim()) return h.value.trim();
    return '我的导出';
  }

  function btnGroup(options, def, onChange) {
    var wrap = el('div', { class: 'occ-btn-group' });
    var value = def;
    options.forEach(function (o) {
      var b = el('button', { type: 'button', class: 'occ-btn' + (o[0] === def ? ' active' : ''), text: o[1] });
      b.addEventListener('click', function () {
        Array.prototype.forEach.call(wrap.children, function (x) { x.classList.remove('active'); });
        b.classList.add('active'); value = o[0];
        if (onChange) onChange(value);
      });
      wrap.appendChild(b);
    });
    wrap.getValue = function () { return value; };
    return wrap;
  }
  function row(label, control) {
    return el('div', { class: 'occ-fast-row' }, [el('span', { class: 'occ-fast-label', text: label }), control]);
  }
  function fmtTime(s) {
    s = Math.max(0, Math.round(s));
    return String(Math.floor(s/60)).padStart(2,'0') + ':' + String(s%60).padStart(2,'0');
  }

  function buildPanel() {
    var w = el('div', { class: 'occ-fast-panel' });
    w.appendChild(el('h3', { class: 'occ-fast-title', text: '极速导出' }));

    var name = el('input', { class: 'cc-export-select', type: 'text', value: currentProjectName() });
    w.appendChild(row('文件名称', name));

    var res = btnGroup([['1920x1080','1080p'],['1280x720','720p'],['854x480','480p']], '1920x1080');
    w.appendChild(row('清晰度', res));
    var fps = btnGroup([['24','24'],['30','30'],['25','25'],['60','60']], '24');
    w.appendChild(row('帧率 fps', fps));
    var codec = btnGroup([['h264','H.264'],['hevc','H.265']], 'h264');
    w.appendChild(row('编码', codec));
    var fmt = btnGroup([['mp4','MP4'],['webm','WebM'],['mov','MOV']], 'mp4');
    w.appendChild(row('格式', fmt));

    var cq = btnGroup([['18','极高'],['20','高'],['23','标准'],['26','小体积']], '20');
    var br = el('input', { class: 'occ-br-input', type: 'text', value: '6M' });
    var mode = btnGroup([['cq','恒定质量'],['abr','固定码率']], 'cq', function (v) {
      cq.style.display = v === 'cq' ? '' : 'none';
      br.style.display = v === 'abr' ? '' : 'none';
    });
    var rateWrap = el('div', { class: 'occ-rate-wrap' }, [cq, br]);
    br.style.display = 'none';
    w.appendChild(row('码率模式', mode));
    w.appendChild(row('质量', rateWrap));

    var frameLabel = el('div', { class: 'occ-fast-frames', text: '等待导出' });
    var status = el('div', { class: 'occ-fast-status', text: '' });
    var bar = el('div', { class: 'occ-fast-bar' }, [el('i', {})]);
    var msg = el('div', { class: 'occ-fast-msg', text: '' });
    var btn = el('button', { class: 'cc-export-cta occ-fast-btn', text: '开始导出' });

    btn.addEventListener('click', function () {
      btn.disabled = true; msg.textContent = ''; exportRunning = true;
      fetch(API + '/status').then(function (r) { return r.json(); }).then(function (s) {
        if (s.running) { msg.textContent = '已有任务在运行'; btn.disabled = false; return; }
        var BS = String.fromCharCode(92);
        var dims = res.getValue().split('x');
        var fname = (name.value.trim() || '我的导出') + '.' + fmt.getValue();
        var outDir = 'G:' + BS + '下载' + BS;
        return fetch(API + '/export', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            frames: 0, subs: true,
            width: Number(dims[0]), height: Number(dims[1]),
            fps: Number(fps.getValue()), codec: codec.getValue(), format: fmt.getValue(),
            bitrateMode: mode.getValue(), cq: Number(cq.getValue()),
            bitrate: br.value.trim() || '6M', out: outDir + fname
          })
        }).then(function (r) { return r.json(); }).then(function () {
          msg.textContent = '输出：' + outDir + fname; poll(); refreshQueue();
        });
      }).catch(function (e) { msg.textContent = '无法连接服务：' + e.message; btn.disabled = false; exportRunning = false; });
    });

    function poll() {
      clearInterval(pollTimer);
      pollTimer = setInterval(function () {
        fetch(API + '/status').then(function (r) { return r.json(); }).then(function (s) {
          var total = s.total || 0, frame = s.frame || 0;
          var pct = total ? Math.min(100, frame/total*100) : 0;
          frameLabel.textContent = '已导出 ' + frame.toLocaleString() + ' / ' + total.toLocaleString() + ' 帧';
          var extra = '';
          if (frame > 0 && s.elapsed > 0) {
            var speed = frame / s.elapsed;               // frames per second
            var remain = Math.max(0, (total - frame) / speed);
            extra = ' · 预计剩余 ' + fmtTime(remain) + ' · ' + Math.round(speed) + ' 帧/秒';
          }
          status.textContent = (s.message || '') + (s.elapsed ? ' · 已用 ' + fmtTime(s.elapsed) : '') + extra;
          bar.firstChild.style.width = pct.toFixed(1) + '%';
          if (s.error) msg.textContent = s.error;
          if (!s.running) {
            clearInterval(pollTimer); btn.disabled = false; exportRunning = false;
            if (s.message === '导出完成') frameLabel.textContent = '✓ 导出完成 · ' + frame.toLocaleString() + ' 帧';
            refreshQueue();
          }
        }).catch(function () { clearInterval(pollTimer); btn.disabled = false; msg.textContent = '服务连接中断'; });
      }, 700);
    }

    w.appendChild(el('div', { class: 'occ-fast-progress' }, [frameLabel, status, bar, msg]));
    w.appendChild(btn);

    // Export queue
    var queueBox = el('div', { class: 'occ-queue' });
    var queueList = el('div', { class: 'occ-queue-list', text: '加载中…' });
    queueBox.appendChild(el('div', { class: 'occ-queue-title' }, [
      el('strong', { text: '导出队列' }),
      el('div', { class: 'occ-queue-actions' }, [
        el('button', { class: 'occ-queue-cancel', title: '取消当前导出', text: '×', onclick: cancelExport }),
        el('button', { class: 'occ-queue-refresh', text: '刷新', onclick: refreshQueue })
      ])
    ]));
    queueBox.appendChild(queueList);
    w.appendChild(queueBox);

    function cancelExport() {
      fetch(API + '/cancel', { method: 'POST', headers: {'Content-Type':'application/json'}, body: '{}' })
        .then(function (r) { return r.json(); }).then(function (d) {
          if (d.cancelled) {
            exportRunning = false;
            clearInterval(pollTimer);
            frameLabel.textContent = '已取消导出';
            status.textContent = '';
            bar.firstChild.style.width = '0%';
            msg.textContent = '';
          }
          refreshQueue();
        }).catch(function () { msg.textContent = '取消失败'; });
    }

    function refreshQueue() {
      fetch(API + '/queue').then(function (r) { return r.json(); }).then(function (q) {
        queueList.innerHTML = '';
        var cur = q.current || {};
        if (cur.running) {
          var pc = cur.total ? Math.round(cur.frame/cur.total*100) : 0;
          queueList.appendChild(el('div', { class: 'occ-q-item active' }, [
            el('span', { class: 'occ-q-dot' }),
            el('span', { class: 'occ-q-name', text: '正在导出 · ' + String(cur.output||'').split(/[\\/]/).pop() }),
            el('span', { class: 'occ-q-pct', text: pc + '%' })
          ]));
        } else {
          queueList.appendChild(el('div', { class: 'occ-q-empty', text: '当前没有正在导出的视频' }));
        }
        (q.history || []).slice().reverse().forEach(function (h) {
          queueList.appendChild(el('div', { class: 'occ-q-item' }, [
            el('span', { class: 'occ-q-dot ' + (h.message === '导出完成' ? 'ok' : 'err') }),
            el('span', { class: 'occ-q-name', text: String(h.output||'').split(/[\\/]/).pop() }),
            el('span', { class: 'occ-q-pct', text: h.message })
          ]));
        });
      }).catch(function () { queueList.textContent = '无法读取队列'; });
    }
    setTimeout(refreshQueue, 100);
    return w;
  }

  var timer = setInterval(function () {
    var tabs = document.querySelector('.cc-export-tabs');
    var content = document.querySelector('.cc-export-content');
    if (!tabs || !content) return;
    if (tabs.querySelector('.occ-fast-tab')) return;

    var videoTab = tabs.querySelector('#cc-export-tab-video') || tabs.querySelector('.cc-export-tab');
    if (videoTab) videoTab.style.display = 'none';

    var tab = el('button', {
      class: 'cc-export-tab occ-fast-tab active', type: 'button', role: 'tab',
      'aria-selected': 'true', onclick: activate
    }, [
      el('span', { class: 'cc-export-tab-icon', text: '⚡' }),
      el('span', {}, [el('strong', { text: '极速导出' })])
    ]);
    tabs.insertBefore(tab, tabs.firstChild);

    function clearPanel() {
      var p = content.querySelector('.occ-fast-panel');
      if (p) p.remove();
      Array.prototype.forEach.call(content.children, function (c) { c.style.display = ''; });
      if (videoTab) videoTab.style.display = 'none';
    }
    function activate() {
      // sync running state from service so the dialog locks if an export is already active
      fetch(API + '/status').then(function (r) { return r.json(); }).then(function (st) {
        exportRunning = !!st.running;
      }).catch(function () {});
      Array.prototype.forEach.call(tabs.querySelectorAll('.cc-export-tab'), function (x) {
        x.classList.remove('active'); x.setAttribute('aria-selected', 'false');
      });
      tab.classList.add('active'); tab.setAttribute('aria-selected', 'true');
      Array.prototype.forEach.call(content.children, function (c) { c.style.display = 'none'; });
      content.appendChild(buildPanel());
      var h = document.querySelector('.cc-export-main-header h3');
      var pp = document.querySelector('.cc-export-main-header p');
      if (h) h.textContent = '极速导出';
      if (pp) pp.textContent = 'ffmpeg 硬件加速';
    }
    Array.prototype.forEach.call(tabs.querySelectorAll('.cc-export-tab:not(.occ-fast-tab)'), function (t) {
      t.addEventListener('click', clearPanel);
    });
    activate(); // default selected on open
  }, 400);

  // 导出进行中锁定对话框：点空白/关闭按钮都不能退出，必须点 × 取消
  function lockDialog(e) {
    if (!exportRunning) return;
    var overlay = document.querySelector('.cc-export-overlay');
    if (!overlay) return;
    // 允许点击我们自己的面板内部（含取消按钮），阻止遮罩与关闭按钮
    var target = e.target;
    if (target.closest && target.closest('.occ-fast-panel')) return;
    e.stopImmediatePropagation();
    e.preventDefault();
    e.stopPropagation();
  }
  document.addEventListener('pointerdown', lockDialog, true);
  document.addEventListener('click', lockDialog, true);
})();
