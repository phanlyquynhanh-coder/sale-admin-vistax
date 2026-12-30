/* Lớp lưu dữ liệu cho VistaX Workspace khi chạy ngoài Claude.
   - Trong Google Apps Script: dữ liệu nằm ở Google Sheet riêng, đi qua google.script.run (apps-script/Code.gs).
   - Mở thẳng từ GitHub Pages: dữ liệu nằm trong trình duyệt của máy đang mở (localStorage). */
(function () {
  'use strict';
  if (window.claude && window.claude.use) return; // đang chạy trên Claude
  var REMOTE = !!(window.google && google.script && google.script.run), KEY = 'vistax_workspace_v1';
  var D = {}, ver = 0, subs = [], pending = 0;
  var gs = function (fn) { var a = [].slice.call(arguments, 1); return new Promise(function (ok, no) { var r = google.script.run.withSuccessHandler(ok).withFailureHandler(no); r[fn].apply(r, a); }); };
  var copy = function (x) { return JSON.parse(JSON.stringify(x)); };
  var split = function (p) { var i = p.indexOf('/'); return [p.slice(0, i), p.slice(i + 1)]; };
  var snap = function (c, i) { var v = (D[c] || {})[i]; return { id: i, exists: !!v, data: function () { return v ? copy(v) : undefined; }, metadata: { fromCache: false } }; };
  var fire = function (cols) { subs.forEach(function (s) { if (!cols || cols[s.c]) s.f(); }); };

  // op: {k:'set'|'update'|'delete', p:'bộ/mã', v:{...}}
  function applyLocal(state, ops) {
    ops.forEach(function (o) {
      var a = split(o.p), c = state[a[0]] = state[a[0]] || {};
      if (o.k === 'delete') delete c[a[1]];
      else if (o.k === 'update') { if (!c[a[1]]) throw new Error('Mục này không còn tồn tại, tải lại trang.'); c[a[1]] = Object.assign({}, c[a[1]], copy(o.v)); }
      else c[a[1]] = copy(o.v);
    });
  }
  async function commit(ops) {
    if (REMOTE) {
      pending++;
      try { var r = await gs('applyOps', ops); if (r.version === ver + 1) { applyLocal(D, ops); ver = r.version; } else await load(true); }
      finally { pending--; }
    } else {
      var next = copy(D); applyLocal(next, ops);
      var L = Object.entries(next.logs || {}).sort(function (a, b) { return a[1].at < b[1].at ? 1 : -1; }).slice(0, 300); next.logs = Object.fromEntries(L);
      try { localStorage.setItem(KEY, JSON.stringify(next)); } catch (e) { throw new Error('Trình duyệt không cho lưu dữ liệu.'); }
      D = next;
    }
    var cols = {}; ops.forEach(function (o) { cols[split(o.p)[0]] = 1; }); fire(cols);
  }
  async function load(force) {
    var r = await gs('loadAll', force ? 0 : ver);
    if (r.version === ver && !r.docs) return;
    var n = {}; Object.keys(r.docs || {}).forEach(function (p) { var a = split(p); (n[a[0]] = n[a[0]] || {})[a[1]] = JSON.parse(r.docs[p]); });
    D = n; ver = r.version; fire();
  }
  function sub(c, get, ok, no) {
    var s = { c: c, f: function () { ok(get()); } }; subs.push(s);
    ready.then(s.f, function (e) { if (no) no(e); });
    return function () { subs = subs.filter(function (x) { return x !== s; }); };
  }
  function query(c, ord, lim) {
    return {
      orderBy: function (f, d) { return query(c, [f, d], lim); }, limit: function (n) { return query(c, ord, n); },
      onSnapshot: function (ok, no) {
        return sub(c, function () {
          var k = Object.keys(D[c] || {});
          if (ord) k.sort(function (a, b) { var x = D[c][a][ord[0]] || '', y = D[c][b][ord[0]] || ''; return (x < y ? -1 : x > y ? 1 : 0) * (ord[1] === 'desc' ? -1 : 1); });
          return { docs: k.slice(0, lim || 1e4).map(function (i) { return snap(c, i); }) };
        }, ok, no);
      },
      add: async function (v) { var id = Date.now().toString(36) + Math.random().toString(36).slice(2, 8); await commit([{ k: 'set', p: c + '/' + id, v: v }]); return { id: id }; }
    };
  }
  var db = {
    collection: function (c) { return query(c); },
    doc: function (p) {
      var a = split(p);
      return {
        get: async function () { await ready; return snap(a[0], a[1]); }, onSnapshot: function (ok, no) { return sub(a[0], function () { return snap(a[0], a[1]); }, ok, no); },
        set: function (v) { return commit([{ k: 'set', p: p, v: v }]); }, update: function (v) { return commit([{ k: 'update', p: p, v: v }]); }, delete: function () { return commit([{ k: 'delete', p: p }]); }
      };
    },
    many: function (L) { return commit(L.map(function (x) { return { k: 'set', p: x[0], v: x[1] }; })); }
  };
  var ready = REMOTE ? load(true) : Promise.resolve().then(function () { try { D = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { D = {}; } });
  if (REMOTE) setInterval(function () { if (!pending && !document.hidden) load().catch(function () {}); }, 45000);
  else addEventListener('storage', function (e) { if (e.key === KEY) { try { D = JSON.parse(e.newValue) || {}; fire(); } catch (_) {} } });

  var api = {
    db: db,
    mcp: REMOTE ? { callTool: async function (s, t, a) { return { payload: { values: await gs('readChecklist', a.range) } }; } } : null,
    downloads: { save: async function (x) { var a = document.createElement('a'), u = URL.createObjectURL(new Blob([x.data])); a.href = u; a.download = x.filename; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 5000); } }
  };
  window.claude = { use: async function (n) { return api[n] || null; } };

  // Khung của Google chặn clipboard mới: sao chép bằng vùng chọn, vẫn giữ bảng.
  if (REMOTE) {
    var cp = function (html, text) { var h = function (e) { e.preventDefault(); if (html) e.clipboardData.setData('text/html', html); e.clipboardData.setData('text/plain', text); }; document.addEventListener('copy', h); var ok = document.execCommand('copy'); document.removeEventListener('copy', h); if (!ok) throw new Error('copy'); };
    window.VX_COPY = cp;
  }
})();
