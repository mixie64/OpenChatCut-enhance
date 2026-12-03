/* OpenChatCut 自定义设置面板（独立模块，通过 index.html 注入）
   紫黑主题风格，包含：外观主题 / 模型与接口 / 转写与音频 / 快捷键与关于 */
(function () {
  'use strict';

  var THEME_KEY = 'occ.theme';
  var SCALE_KEY = 'occ.uiScale';
  var LS_LANG = 'occ.transcriptionLanguage';
  var LS_DIARIZE = 'occ.transcriptionDiarization';

  // 10 dark skins. CSS defines variables under html[data-occ-skin="id"].
  var SKINS = [
    ['obsidian','曜石黑','极简黑白'],
    ['midnight','午夜蓝','深蓝沉稳'],
    ['cyber','赛博霓虹','青紫高对比'],
    ['forest','森林墨绿','自然深绿'],
    ['crimson','赤霞','暗红热情'],
    ['amber','琥珀','暖棕怀旧'],
    ['teal','深海','青绿冷静'],
    ['rose','玫瑰紫','柔和紫粉'],
    ['steel','石墨蓝','工业灰蓝'],
    ['noir','暗夜金','黑金奢华']
  ];
  var SKIN_KEY = 'occ.skin';

  function currentSkin() {
    try { return localStorage.getItem(SKIN_KEY) || 'obsidian'; } catch (e) { return 'obsidian'; }
  }
  // Skin variable tables (also defined in CSS via data-occ-skin; inline fallback
  // guarantees switching works even if CSS cascade is overridden).
  var OCC_VAR_NAME = {'bg':'--cc-bg','inset':'--cc-inset','panel':'--cc-panel','panel-alt':'--cc-panel-alt','hover':'--cc-hover','select':'--cc-select','accent':'--cc-accent','accent-deep':'--cc-accent-deep','accent-rgb':'--cc-accent-rgb','accent-soft':'--cc-accent-soft','on-accent':'--cc-on-accent','text':'--cc-text','text-strong':'--cc-text-strong','text-muted':'--cc-text-muted','text-dim':'--cc-text-dim','ink-rgb':'--cc-ink-rgb','shadow-rgb':'--cc-shadow-rgb','border':'--cc-border','border-light':'--cc-border-light','tl-track':'--cc-tl-track','tl-side-panel':'--cc-tl-side-panel','trackVideo':'--cc-track-video','trackAudioA1':'--cc-track-audio-a1','trackAudioA2':'--cc-track-audio-a2','trackCaption':'--cc-track-caption','clipVideo':'--cc-clip-video','clipAudio':'--cc-clip-audio','clipMg':'--cc-clip-mg','clipText':'--cc-clip-text','success':'--cc-success','danger':'--cc-danger','gold':'--cc-gold'};
  var SKIN_VARS = {
    obsidian:{'bg':'#0e0e0f','inset':'#09090a','panel':'#19191b','panel-alt':'#242425','hover':'#353537','select':'#565658','accent':'#e4e4e7','accent-deep':'#a1a1aa','accent-rgb':'228,228,231','accent-soft':'rgba(228,228,231,.16)','on-accent':'#0b0b0b','text':'#e6e6f2','text-strong':'#ffffff','text-muted':'#acacbd','text-dim':'#9393a3','ink-rgb':'230,230,242','shadow-rgb':'14,14,15','border':'#3a3a3c','border-light':'#252526','tl-track':'#141415','tl-side-panel':'#1b1b1d','trackVideo':'#5b6cf0','trackAudioA1':'#e8993f','trackAudioA2':'#3fae6a','trackCaption':'#c77dff','clipVideo':'#3a86c8','clipAudio':'#2fa36a','clipMg':'#c9508c','clipText':'#c9963a','success':'#3fb950','danger':'#f47067','gold':'#d7a94c'},
    midnight:{'bg':'#090b0f','inset':'#06070a','panel':'#11141b','panel-alt':'#1a1e25','hover':'#292d37','select':'#283f5e','accent':'#60a5fa','accent-deep':'#3b82f6','accent-rgb':'96,165,250','accent-soft':'rgba(96,165,250,.16)','on-accent':'#07080b','text':'#e6eaf2','text-strong':'#ffffff','text-muted':'#acb1bd','text-dim':'#9398a3','ink-rgb':'230,234,242','shadow-rgb':'9,11,15','border':'#2d323c','border-light':'#1b1f26','tl-track':'#0d1015','tl-side-panel':'#12161d','trackVideo':'#5b6cf0','trackAudioA1':'#e8993f','trackAudioA2':'#3fae6a','trackCaption':'#c77dff','clipVideo':'#3a86c8','clipAudio':'#2fa36a','clipMg':'#c9508c','clipText':'#c9963a','success':'#3fb950','danger':'#f47067','gold':'#d7a94c'},
    cyber:{'bg':'#090a0f','inset':'#06060a','panel':'#12121b','panel-alt':'#1b1b25','hover':'#292a37','select':'#154b5a','accent':'#22d3ee','accent-deep':'#a855f7','accent-rgb':'34,211,238','accent-soft':'rgba(34,211,238,.16)','on-accent':'#07070b','text':'#e6e7f2','text-strong':'#ffffff','text-muted':'#acadbd','text-dim':'#9394a3','ink-rgb':'230,231,242','shadow-rgb':'9,10,15','border':'#2e2f3c','border-light':'#1c1c26','tl-track':'#0d0e15','tl-side-panel':'#13141d','trackVideo':'#5b6cf0','trackAudioA1':'#e8993f','trackAudioA2':'#3fae6a','trackCaption':'#c77dff','clipVideo':'#3a86c8','clipAudio':'#2fa36a','clipMg':'#c9508c','clipText':'#c9963a','success':'#3fb950','danger':'#f47067','gold':'#d7a94c'},
    forest:{'bg':'#0a0f0d','inset':'#060a08','panel':'#131b17','panel-alt':'#1c2520','hover':'#2b3731','select':'#225636','accent':'#4ade80','accent-deep':'#22c55e','accent-rgb':'74,222,128','accent-soft':'rgba(74,222,128,.16)','on-accent':'#070b09','text':'#e6f2ec','text-strong':'#ffffff','text-muted':'#acbdb4','text-dim':'#93a39b','ink-rgb':'230,242,236','shadow-rgb':'10,15,13','border':'#2f3c36','border-light':'#1d2621','tl-track':'#0e1512','tl-side-panel':'#141d18','trackVideo':'#5b6cf0','trackAudioA1':'#e8993f','trackAudioA2':'#3fae6a','trackCaption':'#c77dff','clipVideo':'#3a86c8','clipAudio':'#2fa36a','clipMg':'#c9508c','clipText':'#c9963a','success':'#3fb950','danger':'#f47067','gold':'#d7a94c'},
    crimson:{'bg':'#0f090a','inset':'#0a0606','panel':'#1b1213','panel-alt':'#251b1c','hover':'#37292b','select':'#5e2d34','accent':'#fb7185','accent-deep':'#ef4444','accent-rgb':'251,113,133','accent-soft':'rgba(251,113,133,.16)','on-accent':'#0b0708','text':'#f2e6e8','text-strong':'#ffffff','text-muted':'#bdacaf','text-dim':'#a39396','ink-rgb':'242,230,232','shadow-rgb':'15,9,10','border':'#3c2e30','border-light':'#261c1d','tl-track':'#150d0f','tl-side-panel':'#1d1314','trackVideo':'#5b6cf0','trackAudioA1':'#e8993f','trackAudioA2':'#3fae6a','trackCaption':'#c77dff','clipVideo':'#3a86c8','clipAudio':'#2fa36a','clipMg':'#c9508c','clipText':'#c9963a','success':'#3fb950','danger':'#f47067','gold':'#d7a94c'},
    amber:{'bg':'#0f0c09','inset':'#0a0806','panel':'#1b1612','panel-alt':'#25201b','hover':'#373029','select':'#5e4816','accent':'#fbbf24','accent-deep':'#f59e0b','accent-rgb':'251,191,36','accent-soft':'rgba(251,191,36,.16)','on-accent':'#0b0907','text':'#f2ece6','text-strong':'#ffffff','text-muted':'#bdb4ac','text-dim':'#a39b93','ink-rgb':'242,236,230','shadow-rgb':'15,12,9','border':'#3c352e','border-light':'#26211c','tl-track':'#15110d','tl-side-panel':'#1d1813','trackVideo':'#5b6cf0','trackAudioA1':'#e8993f','trackAudioA2':'#3fae6a','trackCaption':'#c77dff','clipVideo':'#3a86c8','clipAudio':'#2fa36a','clipMg':'#c9508c','clipText':'#c9963a','success':'#3fb950','danger':'#f47067','gold':'#d7a94c'},
    teal:{'bg':'#090f0f','inset':'#060a09','panel':'#121b1a','panel-alt':'#1b2524','hover':'#2a3736','select':'#19524c','accent':'#2dd4bf','accent-deep':'#14b8a6','accent-rgb':'45,212,191','accent-soft':'rgba(45,212,191,.16)','on-accent':'#070b0b','text':'#e6f2f1','text-strong':'#ffffff','text-muted':'#acbdbb','text-dim':'#93a3a2','ink-rgb':'230,242,241','shadow-rgb':'9,15,15','border':'#2f3c3b','border-light':'#1c2625','tl-track':'#0e1514','tl-side-panel':'#131d1c','trackVideo':'#5b6cf0','trackAudioA1':'#e8993f','trackAudioA2':'#3fae6a','trackCaption':'#c77dff','clipVideo':'#3a86c8','clipAudio':'#2fa36a','clipMg':'#c9508c','clipText':'#c9963a','success':'#3fb950','danger':'#f47067','gold':'#d7a94c'},
    rose:{'bg':'#0f0b0f','inset':'#0a070a','panel':'#1b141b','panel-alt':'#251d25','hover':'#372d37','select':'#5b415e','accent':'#f0abfc','accent-deep':'#d946ef','accent-rgb':'240,171,252','accent-soft':'rgba(240,171,252,.16)','on-accent':'#0b080b','text':'#f2e6f2','text-strong':'#ffffff','text-muted':'#bdacbd','text-dim':'#a393a3','ink-rgb':'242,230,242','shadow-rgb':'15,11,15','border':'#3c313c','border-light':'#261e26','tl-track':'#150f15','tl-side-panel':'#1d151d','trackVideo':'#5b6cf0','trackAudioA1':'#e8993f','trackAudioA2':'#3fae6a','trackCaption':'#c77dff','clipVideo':'#3a86c8','clipAudio':'#2fa36a','clipMg':'#c9508c','clipText':'#c9963a','success':'#3fb950','danger':'#f47067','gold':'#d7a94c'},
    steel:{'bg':'#0d0e0f','inset':'#08090a','panel':'#17191b','panel-alt':'#212325','hover':'#313437','select':'#3e4750','accent':'#9db4cc','accent-deep':'#64748b','accent-rgb':'157,180,204','accent-soft':'rgba(157,180,204,.16)','on-accent':'#0a0a0b','text':'#e6ebf2','text-strong':'#ffffff','text-muted':'#acb3bd','text-dim':'#939aa3','ink-rgb':'230,235,242','shadow-rgb':'13,14,15','border':'#36393c','border-light':'#222426','tl-track':'#121315','tl-side-panel':'#191a1d','trackVideo':'#5b6cf0','trackAudioA1':'#e8993f','trackAudioA2':'#3fae6a','trackCaption':'#c77dff','clipVideo':'#3a86c8','clipAudio':'#2fa36a','clipMg':'#c9508c','clipText':'#c9963a','success':'#3fb950','danger':'#f47067','gold':'#d7a94c'},
    noir:{'bg':'#0f0f0d','inset':'#0a0908','panel':'#1b1a18','panel-alt':'#252421','hover':'#373532','select':'#584c35','accent':'#e5c07b','accent-deep':'#c99a4b','accent-rgb':'229,192,123','accent-soft':'rgba(229,192,123,.16)','on-accent':'#0b0b0a','text':'#f2efe6','text-strong':'#ffffff','text-muted':'#bdb8ac','text-dim':'#a39e93','ink-rgb':'242,239,230','shadow-rgb':'15,15,13','border':'#3c3a37','border-light':'#262523','tl-track':'#151412','tl-side-panel':'#1d1c19','trackVideo':'#5b6cf0','trackAudioA1':'#e8993f','trackAudioA2':'#3fae6a','trackCaption':'#c77dff','clipVideo':'#3a86c8','clipAudio':'#2fa36a','clipMg':'#c9508c','clipText':'#c9963a','success':'#3fb950','danger':'#f47067','gold':'#d7a94c'},
  };

  function applySkin(id) {
    var valid = SKINS.some(function (s) { return s[0] === id; });
    if (!valid) id = 'obsidian';
    document.documentElement.setAttribute('data-occ-skin', id);
    // inline variables as a guaranteed fallback (all 32 tokens per skin)
    var v = SKIN_VARS[id];
    if (v) {
      var r = document.documentElement.style;
      Object.keys(v).forEach(function (k) {
        r.setProperty(OCC_VAR_NAME[k] || k, v[k]);
      });
    }
    try { window.dispatchEvent(new CustomEvent('occ:skin', { detail: { id: id, vars: v } })); } catch (e) {}
    try { localStorage.setItem(SKIN_KEY, id); } catch (e) {}
  }
  applySkin(currentSkin());

  function el(tag, attrs, children) {
    var n = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      if (k === 'class') n.className = attrs[k];
      else if (k === 'text') n.textContent = attrs[k];
      else if (k === 'html') n.innerHTML = attrs[k];
      else if (k.slice(0, 2) === 'on') n.addEventListener(k.slice(2).toLowerCase(), attrs[k]);
      else if (attrs[k] !== null && attrs[k] !== undefined) n.setAttribute(k, attrs[k]);
    });
    if (children) (Array.isArray(children) ? children : [children]).forEach(function (c) {
      if (c) n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
    });
    return n;
  }

  var overlay = null;
  var activeTab = 'appearance';
  var statusCache = null;

  function section(title, desc) {
    return el('div', { class: 'ocs-section' }, [
      el('h3', { text: title }),
      desc ? el('p', { class: 'ocs-desc', text: desc }) : null
    ]);
  }

  function row(label, control, hint) {
    return el('div', { class: 'ocs-row' }, [
      el('div', { class: 'ocs-row-label' }, [
        el('span', { text: label }),
        hint ? el('small', { text: hint }) : null
      ]),
      el('div', { class: 'ocs-row-control' }, [control])
    ]);
  }

  function buildAppearance() {
    var box = el('div', { class: 'ocs-body' });
    box.appendChild(section('外观主题', '切换后立即生效，并记住你的选择。'));

    var group = el('div', { class: 'ocs-theme-grid' });
    var cur = currentSkin();
    SKINS.forEach(function (entry) {
      var id = entry[0], name = entry[1], desc = entry[2];
      var card = el('button', {
        class: 'ocs-theme-card' + (cur === id ? ' selected' : ''),
        onclick: function () {
          applySkin(id);
          Array.prototype.forEach.call(group.children, function (c) { c.classList.remove('selected'); });
          card.classList.add('selected');
          toast('已切换皮肤：' + name);
        }
      }, [
        el('span', { class: 'ocs-theme-swatch occ-skin-' + id }),
        el('span', { text: name }),
        el('small', { class: 'ocs-theme-desc', text: desc })
      ]);
      group.appendChild(card);
    });
    box.appendChild(group);

    box.appendChild(section('界面缩放', '调整整体 UI 大小，适合不同屏幕。'));
    var scaleSel = el('select', { class: 'ocs-select' }, [
      el('option', { value: '0.85', text: '紧凑 85%' }),
      el('option', { value: '1', text: '标准 100%' }),
      el('option', { value: '1.15', text: '宽松 115%' })
    ]);
    var savedScale = (function () { try { return localStorage.getItem(SCALE_KEY) || '1'; } catch (e) { return '1'; } })();
    scaleSel.value = savedScale;
    scaleSel.addEventListener('change', function () {
      try { localStorage.setItem(SCALE_KEY, scaleSel.value); } catch (e) {}
      document.body.style.zoom = scaleSel.value;
      toast('界面缩放已设为 ' + scaleSel.options[scaleSel.selectedIndex].text);
    });
    document.body.style.zoom = savedScale;
    box.appendChild(row('缩放比例', scaleSel));

    box.appendChild(section('字体', '界面字体与正文字号。'));
    box.appendChild(row('界面字体', el('div', { class: 'ocs-static', text: '寒蝉端黑体 Medium / Geist' })));
    box.appendChild(row('正文字号', el('div', { class: 'ocs-static', text: '已统一放大，最小 11px' })));
    return box;
  }

  function keyRow(key, meta, onChange) {
    var input = el('input', {
      class: 'ocs-input',
      type: key.indexOf('KEY') >= 0 ? 'password' : 'text',
      placeholder: meta.configured ? '已配置（留空不改）' : '未配置',
      value: ''
    });
    input.addEventListener('change', function () {
      if (input.value.trim()) onChange(key, input.value.trim());
    });
    var pill = el('span', {
      class: 'ocs-pill ' + (meta.configured ? 'on' : 'off'),
      text: meta.configured ? '已配置' : '未配置'
    });
    return el('div', { class: 'ocs-key-row' }, [
      el('div', { class: 'ocs-key-head' }, [el('code', { text: key }), pill]),
      input
    ]);
  }

  function buildModels() {
    var box = el('div', { class: 'ocs-body' });
    box.appendChild(section('模型与接口', 'API Key 只保存在本机，修改后点底部「保存」。'));

    var pending = {};
    var groups = {
      '通用 / 代理': ['AGENT_IMPORT_ROOTS', 'PROXY_URL', 'LLM_API_KEY', 'LLM_BASE_URL', 'LLM_BASE_URL_FORMAT'],
      'Anthropic / OpenAI': ['LLM_ANTHROPIC_API_KEY', 'LLM_ANTHROPIC_BASE_URL', 'LLM_ANTHROPIC_MODEL', 'LLM_OPENAI_API_KEY', 'LLM_OPENAI_BASE_URL', 'LLM_OPENAI_MODEL'],
      '国产模型': ['LLM_KIMI_API_KEY', 'LLM_KIMI_MODEL', 'LLM_QWEN_API_KEY', 'LLM_QWEN_MODEL', 'LLM_DEEPSEEK_API_KEY', 'LLM_DEEPSEEK_MODEL', 'LLM_GLM_API_KEY', 'LLM_GLM_MODEL'],
      '其他': ['LLM_GEMINI_API_KEY', 'LLM_MISTRAL_API_KEY', 'LLM_XAI_API_KEY', 'LLM_OPENROUTER_API_KEY']
    };

    var status = statusCache && statusCache.keys ? statusCache.keys : {};
    Object.keys(groups).forEach(function (gname) {
      var wrap = el('div', { class: 'ocs-card' });
      wrap.appendChild(el('h4', { text: gname }));
      groups[gname].forEach(function (k) {
        wrap.appendChild(keyRow(k, status[k] || { configured: false }, function (key, val) { pending[key] = val; }));
      });
      box.appendChild(wrap);
    });

    box._save = function () {
      if (!Object.keys(pending).length) { toast('没有改动'); return Promise.resolve(); }
      return fetch('/api/keys', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(pending)
      }).then(function (r) { return r.json(); }).then(function () {
        pending = {}; toast('已保存，部分配置需重启应用生效');
      }).catch(function (e) { toast('保存失败：' + e.message); });
    };
    return box;
  }

  function buildTranscription() {
    var box = el('div', { class: 'ocs-body' });
    box.appendChild(section('转写与音频', '本地转写模型与字幕语言设置。'));

    var lang = el('select', { class: 'ocs-select' }, [
      el('option', { value: 'zh', text: '中文' }),
      el('option', { value: 'en', text: 'English' }),
      el('option', { value: 'ja', text: '日本語' })
    ]);
    lang.value = (function () { try { return localStorage.getItem(LS_LANG) || 'zh'; } catch (e) { return 'zh'; } })();
    lang.addEventListener('change', function () {
      try { localStorage.setItem(LS_LANG, lang.value); } catch (e) {}
      toast('字幕语言已设为 ' + lang.options[lang.selectedIndex].text);
    });
    box.appendChild(row('字幕语言', lang));

    var diar = el('select', { class: 'ocs-select' }, [
      el('option', { value: '0', text: '关闭' }),
      el('option', { value: '1', text: '开启' })
    ]);
    diar.value = (function () { try { return localStorage.getItem(LS_DIARIZE) || '0'; } catch (e) { return '0'; } })();
    diar.addEventListener('change', function () {
      try { localStorage.setItem(LS_DIARIZE, diar.value); } catch (e) {}
      toast('说话人分离已' + (diar.value === '1' ? '开启' : '关闭'));
    });
    box.appendChild(row('说话人分离', diar, '本地转写不支持，云端可用'));

    var modelsBox = el('div', { class: 'ocs-card' });
    modelsBox.appendChild(el('h4', { text: '本地转写模型' }));
    modelsBox.appendChild(el('div', { class: 'ocs-static', text: '读取中…' }));
    box.appendChild(modelsBox);
    fetch('/api/asr-models').then(function (r) { return r.json(); }).then(function (d) {
      modelsBox.innerHTML = '';
      modelsBox.appendChild(el('h4', { text: '本地转写模型' }));
      (d.models || []).forEach(function (m) {
        modelsBox.appendChild(el('div', { class: 'ocs-model-row' }, [
          el('span', { text: m.label }),
          el('span', { class: 'ocs-pill ' + (m.downloaded ? 'on' : 'off'), text: m.downloaded ? '已下载' : m.sizeLabel || '未下载' })
        ]));
      });
    }).catch(function () { modelsBox.innerHTML = ''; modelsBox.appendChild(el('h4', { text: '本地转写模型（读取失败）' })); });
    return box;
  }

  function buildShortcuts() {
    var box = el('div', { class: 'ocs-body' });
    box.appendChild(section('快捷键', '常用操作速查。'));
    var list = [
      ['空格', '播放 / 暂停'],
      ['Ctrl / ⌘ + 滚轮', '缩放时间线'],
      ['Alt + 滚轮', '缩放轨道高度'],
      ['方向键 ← →', '逐帧移动'],
      ['S', '在播放头切分片段'],
      ['Delete', '删除所选片段'],
      ['Ctrl / ⌘ + Z', '撤销']
    ];
    var tbl = el('div', { class: 'ocs-shortcuts' });
    list.forEach(function (p) {
      tbl.appendChild(el('div', { class: 'ocs-shortcut-row' }, [
        el('kbd', { text: p[0] }), el('span', { text: p[1] })
      ]));
    });
    box.appendChild(tbl);

    box.appendChild(section('关于', '版本与数据。'));
    box.appendChild(row('应用', el('div', { class: 'ocs-static', text: 'OpenChatCut 0.2.17' })));
    box.appendChild(row('界面主题', el('div', { class: 'ocs-static', text: '自定义紫黑皮肤' })));
    return box;
  }

  var TABS = [
    ['appearance', '外观主题'], ['models', '模型与接口'],
    ['transcription', '转写与音频'], ['shortcuts', '快捷键与关于']
  ];

  function render() {
    var content = overlay.querySelector('.ocs-content');
    content.innerHTML = '';
    var body;
    if (activeTab === 'appearance') body = buildAppearance();
    else if (activeTab === 'models') body = buildModels();
    else if (activeTab === 'transcription') body = buildTranscription();
    else body = buildShortcuts();
    content.appendChild(body);
    overlay._body = body;
    Array.prototype.forEach.call(overlay.querySelectorAll('.ocs-tab'), function (b) {
      b.classList.toggle('active', b.getAttribute('data-tab') === activeTab);
    });
  }

  function toast(msg) {
    var t = el('div', { class: 'ocs-toast', text: msg });
    document.body.appendChild(t);
    setTimeout(function () { t.classList.add('show'); }, 10);
    setTimeout(function () { t.classList.remove('show'); setTimeout(function () { t.remove(); }, 300); }, 2200);
  }

  function openSettings() {
    if (overlay) { overlay.style.display = 'flex'; render(); return; }
    overlay = el('div', { class: 'ocs-overlay' });
    var panel = el('div', { class: 'ocs-panel' });

    var tabs = el('div', { class: 'ocs-tabs' });
    TABS.forEach(function (p) {
      tabs.appendChild(el('button', {
        class: 'ocs-tab', 'data-tab': p[0], text: p[1],
        onclick: function () { activeTab = p[0]; render(); }
      }));
    });

    var closeBtn = el('button', { class: 'ocs-close', text: '×', title: '关闭', onclick: closeSettings });
    var header = el('div', { class: 'ocs-header' }, [
      el('div', { class: 'ocs-title' }, [el('h2', { text: '设置' }), el('span', { text: 'OpenChatCut' })]),
      closeBtn
    ]);
    var content = el('div', { class: 'ocs-content' });
    var saveBtn = el('button', {
      class: 'ocs-save', text: '保存', onclick: function () {
        if (overlay._body && overlay._body._save) overlay._body._save();
        else toast('当前页面无需保存');
      }
    });
    var footer = el('div', { class: 'ocs-footer' }, [
      el('span', { class: 'ocs-footnote', text: '配置保存在本机' }), saveBtn
    ]);
    panel.appendChild(header); panel.appendChild(tabs); panel.appendChild(content); panel.appendChild(footer);
    overlay.appendChild(panel);
    overlay.addEventListener('click', function (e) { if (e.target === overlay) closeSettings(); });
    document.body.appendChild(overlay);
    render();
    fetch('/api/keys').then(function (r) { return r.json(); }).then(function (d) { statusCache = d; }).catch(function () {});
  }

  function closeSettings() { if (overlay) overlay.style.display = 'none'; }

  // 顶部工具栏加齿轮按钮
  function addGearButton() {
    if (document.querySelector('.occ-settings-gear')) return;
    var actions = document.querySelector('.cc-topbar-actions');
    if (!actions) return;
    var btn = el('button', {
      class: 'occ-settings-gear cc-tip', title: '设置',
      'aria-label': '设置', onclick: openSettings
    });
    btn.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.7 1.7 0 00.34 1.88l.06.06a2 2 0 11-2.83 2.83l-.06-.06a1.7 1.7 0 00-1.88-.34 1.7 1.7 0 00-1.03 1.56V21a2 2 0 11-4 0v-.09A1.7 1.7 0 008.9 19.4a1.7 1.7 0 00-1.88.34l-.06.06a2 2 0 11-2.83-2.83l.06-.06A1.7 1.7 0 004.53 15a1.7 1.7 0 00-1.56-1.03H3a2 2 0 110-4h.09A1.7 1.7 0 004.6 8.9a1.7 1.7 0 00-.34-1.88l-.06-.06a2 2 0 112.83-2.83l.06.06A1.7 1.7 0 009 4.53a1.7 1.7 0 001.03-1.56V3a2 2 0 114 0v.09A1.7 1.7 0 0015.1 4.6a1.7 1.7 0 001.88-.34l.06-.06a2 2 0 112.83 2.83l-.06.06A1.7 1.7 0 0019.47 9v.09A1.7 1.7 0 0021 10.12h.09a2 2 0 110 4H21a1.7 1.7 0 00-1.6 1.03z"></path></svg>';
    actions.insertBefore(btn, actions.firstChild);
  }

  // 持续挂载：React 会重渲染顶栏，切工程后按钮会被冲掉，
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
  setInterval(ensureGear, 2000);

  window.openCustomSettings = openSettings;
})();
