'use strict';

/* ============================================================
 * GitHub Gist 备份（手动触发）
 * ------------------------------------------------------------
 * - token 存在 cookie（openplural_gist_token），可随时清除；
 *   cookie 不可用时（例如 file://）退回 localStorage 并明确提示。
 * - 备份内容就是整包导出 JSON；secret gist 不是保险箱。
 * - 仅当 crypto.subtle 可用时提供 AES-GCM 可选加密，主密码不落盘。
 * ========================================================== */
function cookieGet(name) {
  try {
    var parts = document.cookie ? document.cookie.split('; ') : [];
    for (var i = 0; i < parts.length; i++) {
      var idx = parts[i].indexOf('=');
      if (idx < 0) continue;
      if (parts[i].slice(0, idx) === name) {
        try { return decodeURIComponent(parts[i].slice(idx + 1)); }
        catch (e) { return parts[i].slice(idx + 1); }
      }
    }
  } catch (e) {}
  return '';
}
function cookieSet(name, value, maxAge) {
  try {
    var secure = location.protocol === 'https:' ? '; Secure' : '';
    document.cookie = name + '=' + encodeURIComponent(value) + '; max-age=' + maxAge + '; path=/; SameSite=Lax' + secure;
    return cookieGet(name) === value;
  } catch (e) { return false; }
}
function cookieDel(name) {
  try { document.cookie = name + '=; max-age=0; path=/; SameSite=Lax'; } catch (e) {}
}
function loadToken() {
  var c = cookieGet(GIST_TOKEN_COOKIE);
  if (c) return c;
  try { return localStorage.getItem(GIST_TOKEN_FALLBACK_KEY) || ''; } catch (e) { return ''; }
}
function saveToken(t) {
  var ok = cookieSet(GIST_TOKEN_COOKIE, t, GIST_TOKEN_MAX_AGE);
  if (!ok) {
    try { localStorage.setItem(GIST_TOKEN_FALLBACK_KEY, t); } catch (e) {}
    return 'local';
  }
  try { localStorage.removeItem(GIST_TOKEN_FALLBACK_KEY); } catch (e) {}
  return 'cookie';
}
function clearToken() {
  cookieDel(GIST_TOKEN_COOKIE);
  try { localStorage.removeItem(GIST_TOKEN_FALLBACK_KEY); } catch (e) {}
}
function tokenSource() {
  if (cookieGet(GIST_TOKEN_COOKIE)) return 'cookie';
  try { if (localStorage.getItem(GIST_TOKEN_FALLBACK_KEY)) return 'local'; } catch (e) {}
  return '';
}
function loadGistMeta() {
  try {
    var raw = localStorage.getItem(GIST_META_KEY);
    if (!raw) return null;
    var m = JSON.parse(raw);
    if (!m || typeof m !== 'object' || typeof m.gistId !== 'string' || !m.gistId) return null;
    return m;
  } catch (e) { return null; }
}
function saveGistMeta(m) {
  try { localStorage.setItem(GIST_META_KEY, JSON.stringify(m)); }
  catch (err) { toast('Gist 绑定信息保存失败：' + (err && err.message ? err.message : '未知错误'), 'error'); }
}
function clearGistMeta() {
  try { localStorage.removeItem(GIST_META_KEY); } catch (e) {}
}
function loadGistEncPref() {
  try { return localStorage.getItem(GIST_ENC_KEY) === '1'; } catch (e) { return false; }
}
function saveGistEncPref(v) {
  try { localStorage.setItem(GIST_ENC_KEY, v ? '1' : '0'); } catch (e) {}
}

function currentCounts() {
  var m = state ? state.members.length : 0;
  var msg = state ? state.messages.length : 0;
  var log = state ? state.frontingLogs.length : 0;
  var d = state && Array.isArray(state.diary) ? state.diary.length : 0;
  var t = state && Array.isArray(state.todos) ? state.todos.length : 0;
  return { members: m, messages: msg, frontingLogs: log, diary: d, todos: t, total: m + msg + log + d + t };
}

function fnv1a(str) {
  var h = 0x811c9dc5;
  for (var i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = (h + ((h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24))) >>> 0;
  }
  return ('0000000' + h.toString(16)).slice(-8);
}
function dataSignature() {
  if (!state) return '';
  return fnv1a(JSON.stringify({
    settings: state.settings,
    members: state.members,
    messages: state.messages,
    frontingLogs: state.frontingLogs,
    fronting: state.fronting,
    diary: state.diary || [],
    todos: state.todos || []
  }));
}

/* ---------- 可选加密（AES-GCM，仅 crypto.subtle 可用时） ---------- */
function hasAesGcm() {
  return !!(window.crypto && window.crypto.subtle &&
    typeof window.crypto.subtle.importKey === 'function' &&
    typeof window.crypto.subtle.deriveKey === 'function' &&
    typeof window.crypto.subtle.encrypt === 'function' &&
    typeof window.crypto.subtle.decrypt === 'function' &&
    typeof TextEncoder === 'function' && typeof TextDecoder === 'function');
}
async function deriveAesKey(pass, salt, iter) {
  var base = await window.crypto.subtle.importKey('raw', new TextEncoder().encode(String(pass)), { name: 'PBKDF2' }, false, ['deriveKey']);
  return window.crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: salt, iterations: iter, hash: 'SHA-256' },
    base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']
  );
}
async function encryptBundle(bundle, pass) {
  var iter = 150000;
  var salt = randomBytes(16);
  var iv = randomBytes(12);
  var key = await deriveAesKey(pass, salt, iter);
  var plain = new TextEncoder().encode(JSON.stringify(bundle));
  var ct = new Uint8Array(await window.crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, key, plain));
  return {
    app: APP_ID,
    schemaVersion: SCHEMA_VERSION,
    enc: 'AES-GCM',
    kdf: 'PBKDF2-SHA256',
    iter: iter,
    salt: b64FromBytes(salt),
    iv: b64FromBytes(iv),
    ciphertext: b64FromBytes(ct),
    encryptedAt: nowIso()
  };
}
async function decryptBundle(env, pass) {
  var salt = bytesFromB64(env.salt);
  var iv = bytesFromB64(env.iv);
  var key = await deriveAesKey(pass, salt, Number(env.iter) || 150000);
  var pt = await window.crypto.subtle.decrypt({ name: 'AES-GCM', iv: iv }, key, bytesFromB64(env.ciphertext));
  return JSON.parse(new TextDecoder().decode(pt));
}
function isEncryptedEnvelope(obj) {
  return !!(obj && typeof obj === 'object' && obj.enc === 'AES-GCM' && typeof obj.ciphertext === 'string');
}
async function ensureGistPass() {
  if (ui.gistPass) return ui.gistPass;
  var v = await promptDialog('加密主密码', '备份将使用 AES-GCM 加密，请输入主密码。主密码不落盘，只保存在本次会话的内存里。');
  if (v == null) return null;
  ui.gistPass = String(v);
  return ui.gistPass;
}

/* ---------- GitHub API ---------- */
function gistErrorText(status, data, raw) {
  var msg = data && data.message ? String(data.message) : (raw ? String(raw).slice(0, 200) : '');
  if (status === 401) return '401 未授权：token 无效、已过期或已被撤销，请重新生成 GitHub PAT。' + (msg ? '（' + msg + '）' : '');
  if (status === 403) return '403 拒绝访问：token 缺少 gist 权限，或触发 GitHub 限流。' + (msg ? '（' + msg + '）' : '');
  if (status === 404) return '404 未找到：Gist 不存在，或当前 token 无权访问该 Gist。' + (msg ? '（' + msg + '）' : '');
  if (status === 422) return '422 请求被拒绝：' + (msg || '内容格式未被 GitHub 接受');
  return 'GitHub API 返回 HTTP ' + status + (msg ? '：' + msg : '');
}
async function ghFetch(path, opts, token) {
  var headers = {
    'Accept': 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28'
  };
  if (token) headers['Authorization'] = 'Bearer ' + token;
  if (opts && opts.body) headers['Content-Type'] = 'application/json';
  var res;
  try {
    res = await fetch('https://api.github.com' + path, {
      method: (opts && opts.method) || 'GET',
      headers: headers,
      body: opts && opts.body ? JSON.stringify(opts.body) : undefined
    });
  } catch (err) {
    throw new Error('网络请求失败：' + (err && err.message ? err.message : '无法连接 api.github.com') + '（请检查网络、代理或内容拦截器）');
  }
  var text = '';
  try { text = await res.text(); } catch (e2) { text = ''; }
  var data = null;
  if (text) { try { data = JSON.parse(text); } catch (e3) { data = null; } }
  if (!res.ok) throw new Error(gistErrorText(res.status, data, text));
  return data;
}
function parseGistId(raw) {
  var s = String(raw == null ? '' : raw).trim();
  if (!s) return '';
  if (s.indexOf('/') >= 0) {
    s = s.replace(/[?#].*$/, '').replace(/\/+$/, '');
    var segs = s.split('/').filter(Boolean);
    s = segs.length ? segs[segs.length - 1] : '';
  }
  s = s.replace(/\.git$/i, '');
  return /^[0-9a-fA-F]{6,64}$/.test(s) ? s : '';
}
function gistFilename(d) {
  var t = d || new Date();
  return 'openplural-v' + SCHEMA_VERSION + '-' + t.getFullYear() + pad2(t.getMonth() + 1) + pad2(t.getDate()) +
    '-' + pad2(t.getHours()) + pad2(t.getMinutes()) + pad2(t.getSeconds()) + '.json';
}

async function gistPush() {
  var token = loadToken();
  if (!token) throw new Error('未设置 GitHub token。请先填入 Personal Access Token 并保存。');
  var bundle = buildBundle();
  var errs = validateBundle(bundle);
  if (errs.length) throw new Error('本地数据未通过导出校验：' + errs[0]);
  var encrypt = !!(ui.gistEncrypt && hasAesGcm());
  var payload = bundle;
  if (encrypt) {
    if (!ui.gistPass) throw new Error('已开启加密备份，但本次会话里没有主密码。');
    payload = await encryptBundle(bundle, ui.gistPass);
  }
  var content = JSON.stringify(payload, null, 2);
  var filename = gistFilename();
  var meta = loadGistMeta();
  var files = {};
  files[filename] = { content: content };
  if (meta && meta.gistId && meta.filename && meta.filename !== filename) files[meta.filename] = null;

  var result;
  if (meta && meta.gistId) {
    // 推送前先确认该 gist 的可见性：public gist 任何拿到链接的人都能读取，必须用户确认
    var info = await ghFetch('/gists/' + encodeURIComponent(meta.gistId), {}, token);
    if (info && info.public) {
      var okPush = await confirmDialog(
        '推送到公开 Gist',
        '绑定的 Gist（' + meta.gistId + '）是 public（公开）gist：任何拿到链接的人都能看到其中内容。继续会把本机完整数据（成员、聊天、前台记录、笔记、待办）推送到这个公开 Gist。',
        '仍要推送',
        'danger'
      );
      if (!okPush) return null;
    }
    result = await ghFetch('/gists/' + encodeURIComponent(meta.gistId), {
      method: 'PATCH',
      body: { description: 'OpenPlural 备份 · schemaVersion ' + SCHEMA_VERSION + ' · ' + nowIso(), files: files }
    }, token);
  } else {
    result = await ghFetch('/gists', {
      method: 'POST',
      body: { description: 'OpenPlural 备份 · schemaVersion ' + SCHEMA_VERSION, public: false, files: files }
    }, token);
  }
  var gistId = (result && result.id) || (meta && meta.gistId) || '';
  if (!gistId) throw new Error('GitHub 未返回 gist id，无法确认备份结果。');
  var counts = currentCounts();
  var meta2 = {
    gistId: gistId,
    filename: filename,
    savedAt: nowIso(),
    signature: dataSignature(),
    counts: { members: counts.members, messages: counts.messages, frontingLogs: counts.frontingLogs, diary: counts.diary, total: counts.total },
    encrypted: encrypt,
    isPublic: !!(result && result.public)
  };
  saveGistMeta(meta2);
  return meta2;
}

async function gistFetchBundle(gistId, tokenOverride) {
  var token = tokenOverride === undefined ? loadToken() : tokenOverride;
  var g = await ghFetch('/gists/' + encodeURIComponent(gistId), {}, token);
  var files = (g && g.files) || {};
  var names = Object.keys(files).filter(function (n) { return /^openplural-.*\.json$/.test(n); });
  if (!names.length) names = Object.keys(files).filter(function (n) { return /\.json$/i.test(n); });
  if (!names.length) throw new Error('该 Gist 中没有找到 OpenPlural 备份文件（openplural-*.json）。');
  names.sort();
  var name = names[names.length - 1];
  var f = files[name] || {};
  var content = typeof f.content === 'string' ? f.content : '';
  if (f.truncated && f.raw_url) {
    var res;
    try {
      var rawHeaders = { 'Accept': 'application/vnd.github+json' };
      if (token) rawHeaders['Authorization'] = 'Bearer ' + token;
      res = await fetch(f.raw_url, { headers: rawHeaders });
    } catch (err) {
      throw new Error('下载备份内容失败（网络错误）：' + (err && err.message ? err.message : '未知错误'));
    }
    if (!res.ok) throw new Error('下载备份内容失败：HTTP ' + res.status);
    content = await res.text();
  }
  var obj;
  try { obj = JSON.parse(content); }
  catch (err) { throw new Error('备份内容不是合法 JSON：' + (err && err.message ? err.message : '解析失败')); }
  return {
    gistId: gistId,
    filename: name,
    updatedAt: (g && (g.updated_at || g.updatedAt)) || null,
    isPublic: !!(g && g.public),
    data: obj
  };
}

async function gistListRemote(tokenOverride) {
  var token = tokenOverride === undefined ? loadToken() : tokenOverride;
  if (!token) throw new Error('未设置 GitHub token。请先在「设置 → Gist 备份」保存 token。');
  var arr = await ghFetch('/gists?per_page=100', {}, token);
  if (!Array.isArray(arr)) throw new Error('GitHub 返回的 gist 列表格式异常。');
  var rows = [];
  arr.forEach(function (g) {
    if (!g || typeof g !== 'object') return;
    var names = g.files ? Object.keys(g.files) : [];
    var hits = names.filter(function (n) { return /^openplural-.*\.json$/.test(n); });
    if (!hits.length && !/openplural/i.test(String(g.description || ''))) return;
    hits.sort();
    rows.push({
      id: g.id || '',
      filename: hits.length ? hits[hits.length - 1] : (names[0] || ''),
      updatedAt: g.updated_at || g.updatedAt || null,
      description: g.description || '',
      isPublic: !!g.public
    });
  });
  rows.sort(function (a, b) { return (Date.parse(b.updatedAt || '') || 0) - (Date.parse(a.updatedAt || '') || 0); });
  return rows;
}

async function gistRun(task) {
  if (ui.gistBusy) { toast('Gist 操作进行中，请稍候…', 'warn'); return; }
  ui.gistBusy = true;
  render();
  try {
    await task();
  } catch (err) {
    ui.gistBusy = false;
    render();
    showAlert('Gist 操作失败', String(err && err.message ? err.message : err));
    return;
  }
  ui.gistBusy = false;
  render();
}

async function prepareEncryption() {
  ui.gistEncrypt = !!(ui.gistEncrypt && hasAesGcm());
  if (!ui.gistEncrypt) return true;
  var p = await ensureGistPass();
  return p != null;
}

function doGistPush() {
  return gistRun(async function () {
    var token = loadToken();
    if (!token) throw new Error('未设置 GitHub token。请先填入并保存。');
    if (!(await prepareEncryption())) return;
    var existed = !!loadGistMeta();
    var meta = await gistPush();
    if (!meta) { toast('已取消上传（公开 Gist 未确认）', 'warn'); return; }
    toast(existed ? '已更新 gist 备份' : '已创建 secret gist 并上传备份', 'ok');
  });
}

function doGistList() {
  return gistRun(async function () {
    var token = loadToken();
    if (!token) throw new Error('未设置 GitHub token。请先填入并保存。');
    ui.gistList = await gistListRemote();
    if (!ui.gistList.length) toast('没有找到包含 openplural 备份的 gist', 'warn');
  });
}

function doGistRestore(rawId) {
  var gid = parseGistId(rawId);
  if (!gid) {
    toast('Gist ID 格式不正确（应为十六进制 id，或 gist 链接）', 'warn');
    return;
  }
  return gistRun(async function () {
    var token = loadToken();
    if (!token) throw new Error('未设置 GitHub token。请先填入并保存。');
    var fetched = await gistFetchBundle(gid, token);
    var data = fetched.data;
    var encrypted = isEncryptedEnvelope(data);
    if (encrypted) {
      if (!hasAesGcm()) throw new Error('该备份为 AES-GCM 加密，但当前环境没有 WebCrypto，无法解密。');
      var pw = await promptDialog('解密备份', '该 Gist 备份已用 AES-GCM 加密，请输入加密时的主密码。');
      if (pw == null) return;
      try { data = await decryptBundle(data, pw); }
      catch (e) { throw new Error('解密失败：主密码不正确或备份已损坏。'); }
    }
    var errs = validateBundle(data);
    if (errs.length) { showImportErrors(errs, 'Gist ' + gid + ' · ' + fetched.filename); return; }
    openImportStep1(data, 'Gist ' + gid + ' · ' + fetched.filename, state ? 'merge' : 'overwrite',
      { gistId: gid, filename: fetched.filename, encrypted: encrypted, isPublic: fetched.isPublic });
  });
}

function doGistSync() {
  return gistRun(async function () {
    var token = loadToken();
    if (!token) {
      toast('请先在「设置 → Gist 备份」保存 GitHub token', 'warn');
      if (ui.view !== 'data') { ui.view = 'data'; render(); }
      return;
    }
    var meta = loadGistMeta();
    if (!meta) {
      var ok = await confirmDialog('创建 Gist 备份', '尚未绑定 Gist。将新建一个 secret gist 并上传当前数据（schemaVersion ' + SCHEMA_VERSION + '）。', '上传');
      if (!ok) return;
      if (!(await prepareEncryption())) return;
      await gistPush();
      toast('已上传到新的 secret gist', 'ok');
      return;
    }
    // pull
    var fetched = await gistFetchBundle(meta.gistId);
    var data = fetched.data;
    if (isEncryptedEnvelope(data)) {
      if (!hasAesGcm()) throw new Error('远端备份是 AES-GCM 加密的，但当前环境没有 WebCrypto，无法解密。');
      var pw = ui.gistPass;
      if (!pw) {
        pw = await promptDialog('解密远端备份', '远端备份已用 AES-GCM 加密，请输入主密码。');
        if (pw == null) return;
        ui.gistPass = pw;
      }
      try { data = await decryptBundle(data, pw); }
      catch (e) { ui.gistPass = ''; throw new Error('解密失败：主密码不正确，或远端备份已损坏。'); }
    }
    var errs = validateBundle(data);
    if (errs.length) throw new Error('远端 Gist 备份未通过校验：' + errs[0]);
    meta.isPublic = !!fetched.isPublic;
    saveGistMeta(meta);
    var res = integrateBundle(data, 'merge');
    // push
    if (dataSignature() === meta.signature) {
      toast('同步完成：本地与备份一致' + (res.stats.skipped ? '（跳过 ' + res.stats.skipped + ' 条重复）' : ''), 'ok');
      return;
    }
    if (!(await prepareEncryption())) {
      toast('已合并远端数据，但取消输入主密码，未回传备份', 'warn');
      return;
    }
    var pushed = await gistPush();
    if (!pushed) { toast('已合并远端数据，但取消推送到公开 Gist', 'warn'); return; }
    toast('同步完成：' + importSummary(res.stats) + '，并已回传备份', 'ok');
  });
}

function confirmGistUnlink() {
  confirmDialog('解除 Gist 绑定', '解除后本机会忘记 Gist ID（不会删除 GitHub 上的 gist，也不会清除 token）。', '解除绑定', 'danger')
    .then(function (ok) {
      if (!ok) return;
      clearGistMeta();
      ui.gistList = null;
      render();
      toast('已解除 Gist 绑定', 'ok');
    });
}
