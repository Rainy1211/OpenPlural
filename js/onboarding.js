'use strict';

/* ============================================================
 * 欢迎页：从 GitHub 导入
 * ------------------------------------------------------------
 * 只用到 Gist 恢复这一条路径；公开 gist 可不填 token，
 * secret gist 需要 token（填写的 token 会存入本机 cookie，可随时清除）。
 * 导入完成后自动绑定该 Gist，之后在应用内可直接用侧栏「同步」。
 * ========================================================== */
function openWelcomeGistImport() {
  showModal({
    title: '从 GitHub 导入',
    body:
      '<p class="card-text">从 GitHub Gist 拉取 OpenPlural 备份。本应用在「设置 → Gist 备份」上传的就是 secret gist，也兼容任意包含 <code>openplural-*.json</code> 的 gist。</p>' +
      '<label class="field" style="margin-top:12px"><span>Gist ID 或链接</span>' +
        '<input type="text" id="welcomeGistId" maxlength="200" placeholder="例如 0123456789abcdef0123… 或 https://gist.github.com/…"></label>' +
      '<label class="field"><span>GitHub Token（secret gist 需要；public gist 可留空）</span>' +
        '<input type="password" id="welcomeGistToken" maxlength="255" autocomplete="off" spellcheck="false" placeholder="' +
          (loadToken() ? '已保存，留空沿用本机 token' : 'ghp_… 或 github_pat_…') + '"></label>' +
      '<p class="hint">填写的 token 会保存到本机 cookie（可在「设置 → Gist 备份」清除）；推荐 fine-grained 且只授予 <b>Gists: Read and write</b>。导入后会绑定该 Gist 作为备份目标，之后可在侧栏用「同步」拉取 / 回传。</p>' +
      '<div class="alert warn" style="margin-top:12px">' + icon('alert') + '<div>secret gist 不是绝对保险箱：拿到链接或 token 的人都能读取。若备份使用了 AES-GCM 加密，下一步会要求输入当时的主密码。</div></div>' +
      '<div id="welcomeGistList"></div>',
    footer:
      '<button class="btn" data-action="modal-close">取消</button>' +
      '<button class="btn" data-action="welcome-gist-list">' + icon('cloud') + '列出我的备份</button>' +
      '<button class="btn btn-primary" data-action="welcome-gist-fetch">' + icon('download') + '拉取预览</button>'
  });
}

function readWelcomeToken() {
  var el = document.getElementById('welcomeGistToken');
  var v = el ? String(el.value || '').trim() : '';
  if (!v) return loadToken();
  if (/\s/.test(v) || v.length < 20) throw new Error('token 格式看起来不正确（不应含空白，长度通常 ≥ 20）');
  saveToken(v);
  return v;
}

function doWelcomeGistFetch(rawId) {
  return gistRun(async function () {
    var token = readWelcomeToken();
    var gid = parseGistId(rawId);
    if (!gid) throw new Error('Gist ID 格式不正确（应为十六进制 id，或 gist 链接）。');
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

function doWelcomeGistList() {
  return gistRun(async function () {
    var token = readWelcomeToken();
    if (!token) throw new Error('列出自己的备份需要 GitHub token，请先在上方填入 token。');
    var rows = await gistListRemote(token);
    var box = document.getElementById('welcomeGistList');
    if (!box) return;
    if (!rows.length) {
      box.innerHTML = '<p class="hint" style="margin-top:12px">没有找到包含 OpenPlural 备份的 gist（只列出最近 100 个 gist）。</p>';
      return;
    }
    box.innerHTML = '<div class="gist-list">' + rows.map(function (g) {
      var desc = g.description ? ' · ' + esc(String(g.description).slice(0, 80)) : '';
      return '<div class="gist-row">' +
          '<div class="gist-row-main">' +
            '<div class="gist-row-name">' + esc(g.filename || g.id) + (g.isPublic ? ' <span class="tag tag-live">公开</span>' : '') + '</div>' +
            '<div class="gist-row-meta">' + esc(g.id) + ' · ' + esc(fmtDateTime(g.updatedAt)) + desc + '</div>' +
          '</div>' +
          '<button class="btn btn-sm" data-action="welcome-gist-fetch" data-id="' + esc(g.id) + '">' + icon('download') + '导入</button>' +
        '</div>';
    }).join('') + '</div>';
  });
}

/* ============================================================
 * 欢迎页：创建系统
 * ========================================================== */
async function createSystem() {
  var nameEl = document.getElementById('wSystem');
  var memEl = document.getElementById('wMember');
  var passEl = document.getElementById('wPass');
  var systemName = (nameEl && nameEl.value || '').trim() || 'OpenPlural';
  var memberName = (memEl && memEl.value || '').trim();
  var pass = passEl ? passEl.value : '';
  if (pass && pass.length < 6) {
    toast('主密码至少 6 位（或留空不设置）', 'warn');
    if (passEl) passEl.focus();
    return;
  }
  if (pass) {
    try {
      auth = await createAuthRecord(pass);
      saveAuth(auth);
    } catch (err) {
      toast('主密码设置失败：' + (err && err.message ? err.message : '未知错误'), 'error');
      return;
    }
  }
  locked = false;

  state = newState(systemName);
  if (memberName) {
    var m = {
      id: uid(),
      name: memberName,
      color: PALETTE[0],
      role: '',
      avatar: '',
      createdAt: nowIso()
    };
    state.members.push(m);
    ui.speakerId = m.id;
    ui.pendingScroll = true;
  }
  ui.view = state.members.length ? 'chat' : 'members';
  persist();
  render();
  toast('系统已创建', 'ok');
}
