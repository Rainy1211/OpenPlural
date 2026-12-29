'use strict';

/* ============================================================
 * 导入 / 导出
 * ========================================================== */
function buildBundle() {
  return {
    app: APP_ID,
    schemaVersion: SCHEMA_VERSION,
    exportedAt: nowIso(),
    settings: { systemName: state.settings.systemName },
    fronting: buildFrontingSnapshot(),
    members: state.members.map(function (m) {
      var pr = normPronouns(m.pronouns);
      return {
        id: m.id, name: m.name, color: normColor(m.color), role: m.role || '', avatar: m.avatar || '',
        group: m.group || '', pronouns: pr, createdAt: m.createdAt
      };
    }),
    messages: state.messages.map(function (m) {
      return { id: m.id, memberId: m.memberId, text: m.text, createdAt: m.createdAt };
    }),
    frontingLogs: state.frontingLogs.map(function (l) {
      var ids = logMemberIds(l);
      return { id: l.id, memberIds: ids, memberId: ids[0] || '', startTime: l.startTime, endTime: l.endTime || null, note: l.note || '' };
    }),
    diary: state.diary.map(function (d) {
      return {
        id: d.id,
        authorId: d.authorId || '',
        date: d.date,
        title: d.title || '',
        content: d.content,
        createdAt: d.createdAt,
        updatedAt: d.updatedAt || d.createdAt
      };
    }),
    todos: state.todos.map(function (t) {
      return {
        id: t.id,
        text: t.text,
        memberId: t.memberId || '',
        done: !!t.done,
        createdAt: t.createdAt,
        doneAt: t.doneAt || null
      };
    })
  };
}

function downloadJson(obj, filename) {
  var blob = new Blob([JSON.stringify(obj, null, 2)], { type: 'application/json;charset=utf-8' });
  var url = URL.createObjectURL(blob);
  var a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  setTimeout(function () {
    a.remove();
    URL.revokeObjectURL(url);
  }, 400);
}

function doExport() {
  var bundle = buildBundle();
  var errs = validateBundle(bundle);
  var statusEl = document.getElementById('exportStatus');
  if (errs.length) {
    if (statusEl) {
      statusEl.textContent = '校验未通过：' + errs[0];
      statusEl.style.color = 'var(--danger)';
    }
    showAlert('导出已中止', '当前数据未通过 schemaVersion ' + SCHEMA_VERSION + ' 校验，未生成文件。', '<ul class="err-list">' +
      errs.slice(0, 8).map(function (e) { return '<li>' + esc(e) + '</li>'; }).join('') + '</ul>');
    return;
  }
  if (statusEl) {
    statusEl.textContent = '校验通过 · schemaVersion ' + SCHEMA_VERSION;
    statusEl.style.color = 'var(--primary-deep)';
  }
  var d = new Date();
  var stamp = d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate()) + '-' + pad2(d.getHours()) + pad2(d.getMinutes());
  downloadJson(bundle, 'openplural-' + stamp + '.json');
  toast('已导出 JSON 备份', 'ok');
}

function pickImportFile() {
  fileInput.click();
}

function handleImportFile(e) {
  var file = e.target.files && e.target.files[0];
  e.target.value = '';
  if (!file) return;

  var reader = new FileReader();
  reader.onload = function () {
    var bundle;
    try {
      bundle = JSON.parse(String(reader.result || ''));
    } catch (err) {
      showAlert('无法解析文件', '这不是合法的 JSON：' + (err && err.message ? err.message : '解析失败'));
      return;
    }
    var errs = validateBundle(bundle);
    if (errs.length) {
      showImportErrors(errs, file.name);
      return;
    }
    openImportStep1(bundle, file.name, state ? 'merge' : 'overwrite');
  };
  reader.onerror = function () {
    showAlert('读取失败', '无法读取该文件，请重试或换一个文件。');
  };
  reader.readAsText(file);
}

function showImportErrors(errs, fileName) {
  showModal({
    title: '导入失败',
    body:
      '<div class="alert warn">' + icon('alert') + '<div>文件 <b>' + esc(fileName || '') + '</b> 未通过 schemaVersion 1–' + SCHEMA_VERSION + ' 校验。</div></div>' +
      '<ul class="err-list">' + errs.slice(0, 12).map(function (e) { return '<li>' + esc(e) + '</li>'; }).join('') + '</ul>' +
      (errs.length > 12 ? '<p class="muted" style="margin-top:10px;font-size:12.5px">另有 ' + (errs.length - 12) + ' 处问题未列出。</p>' : ''),
    footer: '<button class="btn btn-primary" data-action="modal-close">知道了</button>'
  });
}

function curCounts() {
  return {
    m: state ? state.members.length : 0,
    msg: state ? state.messages.length : 0,
    log: state ? state.frontingLogs.length : 0,
    d: state ? state.diary.length : 0,
    t: state && Array.isArray(state.todos) ? state.todos.length : 0
  };
}

function openImportStep1(bundle, fileName, mode, source) {
  var cur = curCounts();
  var activeMode = mode || (state ? 'merge' : 'overwrite');
  ui.import = {
    bundle: bundle,
    fileName: fileName,
    mode: activeMode,
    gistId: (source && source.gistId) ? String(source.gistId) : '',
    gistFilename: (source && source.filename) ? String(source.filename) : '',
    gistEncrypted: !!(source && source.encrypted),
    gistPublic: !!(source && source.isPublic)
  };
  var diaryCount = Array.isArray(bundle.diary) ? bundle.diary.length : 0;
  var todoCount = Array.isArray(bundle.todos) ? bundle.todos.length : 0;

  showModal({
    title: '导入数据',
    body:
      '<div class="file-chip">' + icon('upload') + '<span>' + esc(fileName || '') + '</span></div>' +
      '<dl class="stats">' +
        '<div><dt>schemaVersion</dt><dd>' + esc(String(bundle.schemaVersion)) + '</dd></div>' +
        '<div><dt>成员</dt><dd>' + bundle.members.length + '</dd></div>' +
        '<div><dt>消息</dt><dd>' + bundle.messages.length + '</dd></div>' +
        '<div><dt>前台记录</dt><dd>' + bundle.frontingLogs.length + '</dd></div>' +
        '<div><dt>笔记</dt><dd>' + diaryCount + '</dd></div>' +
        '<div><dt>待办</dt><dd>' + todoCount + '</dd></div>' +
      '</dl>' +
      '<p class="card-text" style="margin-top:12px">导出时间：' + (bundle.exportedAt ? esc(fmtDateTime(bundle.exportedAt)) : '未记录') + '</p>' +
      (ui.import.gistId
        ? '<p class="hint">导入后会将该 Gist（<code>' + esc(ui.import.gistId) + '</code>）绑定为本机备份目标，之后可用侧栏「同步」下拉取 / 回传；可在「设置」解除绑定。</p>'
        : '') +
      (ui.import.gistPublic
        ? '<div class="alert warn" style="margin-top:12px">' + icon('alert') + '<div>该 Gist 是 <b>public gist（公开）</b>：任何拿到链接的人都能看到其中内容。绑定后若向它同步回传，会把本机数据写入这个公开 Gist（同步时会再次弹窗确认）。</div></div>'
        : '') +
      (bundle.schemaVersion === 1 ? '<p class="hint">这是 schemaVersion 1 旧备份，没有 diary 字段，导入后笔记为空数组。</p>' : '') +
      (bundle.schemaVersion < 3 ? '<p class="hint">这是 schemaVersion ' + esc(String(bundle.schemaVersion)) + ' 旧备份，不含待办字段，导入后待办为空。</p>' : '') +
      (bundle.schemaVersion < 4 ? '<p class="hint">这是 schemaVersion ' + esc(String(bundle.schemaVersion)) + ' 旧备份，不含成员代词与分组，导入后保持为空。</p>' : '') +
      '<div class="mode-list">' +
        '<label class="mode ' + (activeMode === 'merge' ? 'active' : '') + '">' +
          '<input type="radio" name="importMode" value="merge" ' + (activeMode === 'merge' ? 'checked' : '') + '>' +
          '<div><b>合并</b><span>保留现有数据，按 id 去重，只补齐文件中缺少的成员、消息、前台记录、笔记与待办。</span></div>' +
        '</label>' +
        '<label class="mode ' + (activeMode === 'overwrite' ? 'active' : '') + '">' +
          '<input type="radio" name="importMode" value="overwrite" ' + (activeMode === 'overwrite' ? 'checked' : '') + '>' +
          '<div><b>覆盖</b><span>清空当前的 ' + cur.m + ' 位成员、' + cur.msg + ' 条消息、' + cur.log + ' 条前台记录、' + cur.d + ' 篇笔记、' + cur.t + ' 条待办，然后写入文件内容。</span></div>' +
        '</label>' +
      '</div>',
    footer:
      '<button class="btn" data-action="modal-close">取消</button>' +
      '<button class="btn btn-primary" data-action="import-next">下一步</button>'
  });
}

function openImportStep2() {
  if (!ui.import) return;
  var bundle = ui.import.bundle;
  var overwrite = ui.import.mode === 'overwrite';
  var cur = curCounts();
  var diaryCount = Array.isArray(bundle.diary) ? bundle.diary.length : 0;
  var todoCount = Array.isArray(bundle.todos) ? bundle.todos.length : 0;

  showModal({
    title: overwrite ? '确认覆盖' : '确认合并',
    body:
      '<div class="alert ' + (overwrite ? 'warn' : 'info') + '">' + icon(overwrite ? 'alert' : 'merge') + '<div>' +
        (overwrite
          ? '覆盖将删除当前系统中的全部数据（' + cur.m + ' 位成员 / ' + cur.msg + ' 条消息 / ' + cur.log + ' 条前台记录 / ' + cur.d + ' 篇笔记 / ' + cur.t + ' 条待办），操作无法撤销。'
          : '合并会保留现有数据，按 id 补齐文件中缺少的记录；已存在的同名 id 不会被修改。') +
      '</div></div>' +
      '<p class="card-text">文件：<b>' + esc(ui.import.fileName || '') + '</b></p>' +
      '<p class="card-text" style="margin-top:8px">将写入 ' + bundle.members.length + ' 位成员 / ' + bundle.messages.length + ' 条消息 / ' + bundle.frontingLogs.length + ' 条前台记录 / ' + diaryCount + ' 篇笔记 / ' + todoCount + ' 条待办。</p>' +
      '<div class="quote" style="margin-top:14px">这是最后一次确认，点击下方按钮后立即生效。</div>',
    footer:
      '<button class="btn" data-action="import-back">上一步</button>' +
      '<button class="btn ' + (overwrite ? 'btn-danger' : 'btn-accent') + '" data-action="import-confirm">' +
        (overwrite ? '确认覆盖' : '确认合并') +
      '</button>'
  });
}

function appendUnique(target, incoming, bucket) {
  var seen = {};
  target.forEach(function (x) { seen[x.id] = true; });
  var added = 0;
  var skipped = 0;
  incoming.forEach(function (x) {
    if (seen[x.id]) { skipped++; return; }
    seen[x.id] = true;
    target.push(x);
    added++;
  });
  return { added: added, skipped: skipped };
}

function buildFrontingSnapshot() {
  var ids = frontingIds();
  var f = state.fronting || emptyFronting();
  return {
    memberIds: ids,
    memberId: ids[0] || null,
    logId: ids.length ? (f.logId || null) : null,
    startTime: ids.length ? (f.startTime || null) : null
  };
}

function normalizeFronting(f) {
  var ids = [];
  var raw = (f && Array.isArray(f.memberIds))
    ? f.memberIds
    : ((f && typeof f.memberId === 'string' && f.memberId) ? [f.memberId] : []);
  raw.forEach(function (id) { if (typeof id === 'string' && id && ids.indexOf(id) < 0) ids.push(id); });
  return {
    memberIds: ids,
    memberId: ids[0] || null,
    logId: (f && typeof f.logId === 'string' && f.logId) ? f.logId : null,
    startTime: (f && isIso(f.startTime)) ? f.startTime : null
  };
}

function adoptFronting(candidate) {
  if (!candidate || !candidate.memberIds || !candidate.memberIds.length) return;
  var ids = candidate.memberIds.filter(function (id) { return !!memberById(id); });
  if (!ids.length) return;
  var open = frontingLogById(candidate.logId);
  if (!open || open.endTime) return;
  state.fronting = { memberIds: ids, memberId: ids[0], logId: open.id, startTime: open.startTime };
}

function normalizeBundle(b) {
  return {
    settings: { systemName: (b.settings && typeof b.settings.systemName === 'string' && b.settings.systemName.trim()) ? b.settings.systemName.trim() : 'OpenPlural' },
    members: b.members.map(function (m) {
      return {
        id: String(m.id),
        name: String(m.name).trim(),
        color: normColor(m.color),
        role: typeof m.role === 'string' ? m.role : '',
        avatar: typeof m.avatar === 'string' ? m.avatar : '',
        group: normGroup(m.group),
        pronouns: normPronouns(m.pronouns),
        createdAt: isIso(m.createdAt) ? new Date(m.createdAt).toISOString() : nowIso()
      };
    }),
    messages: b.messages.map(function (m) {
      return {
        id: String(m.id),
        memberId: String(m.memberId),
        text: String(m.text),
        createdAt: isIso(m.createdAt) ? new Date(m.createdAt).toISOString() : nowIso()
      };
    }),
    frontingLogs: b.frontingLogs.map(function (l) {
      var ids = Array.isArray(l.memberIds) ? l.memberIds : (l.memberId ? [l.memberId] : []);
      ids = ids.map(String).filter(function (id, i) { return id && ids.indexOf(id) === i; });
      return {
        id: String(l.id),
        memberIds: ids,
        memberId: ids[0] || '',
        startTime: isIso(l.startTime) ? new Date(l.startTime).toISOString() : nowIso(),
        endTime: (l.endTime == null || l.endTime === '') ? null : new Date(l.endTime).toISOString(),
        note: typeof l.note === 'string' ? l.note : ''
      };
    }),
    diary: (Array.isArray(b.diary) ? b.diary : []).map(function (d) {
      var created = isIso(d.createdAt) ? new Date(d.createdAt).toISOString() : nowIso();
      return {
        id: String(d.id),
        authorId: typeof d.authorId === 'string' ? d.authorId : '',
        date: isYmd(d.date) ? d.date : todayYmd(),
        title: typeof d.title === 'string' ? d.title : '',
        content: String(d.content),
        createdAt: created,
        updatedAt: isIso(d.updatedAt) ? new Date(d.updatedAt).toISOString() : created
      };
    }),
    todos: (Array.isArray(b.todos) ? b.todos : []).map(function (t) {
      var created = isIso(t.createdAt) ? new Date(t.createdAt).toISOString() : nowIso();
      var done = !!t.done;
      return {
        id: String(t.id),
        text: String(t.text == null ? '' : t.text),
        memberId: typeof t.memberId === 'string' ? t.memberId : '',
        done: done,
        createdAt: created,
        doneAt: done ? (isIso(t.doneAt) ? new Date(t.doneAt).toISOString() : created) : null
      };
    }),
    fronting: normalizeFronting(b.fronting)
  };
}

function integrateBundle(b, mode) {
  var incoming = normalizeBundle(b);
  var stats = { m: 0, msg: 0, log: 0, d: 0, t: 0, skipped: 0 };
  var wasEmpty = !state;

  if (wasEmpty || mode === 'overwrite') {
    var keepCreated = state ? state.createdAt : nowIso();
    state = {
      schemaVersion: SCHEMA_VERSION,
      settings: incoming.settings,
      members: incoming.members.slice(),
      messages: incoming.messages.slice(),
      frontingLogs: incoming.frontingLogs.slice(),
      diary: incoming.diary.slice(),
      todos: incoming.todos.slice(),
      fronting: emptyFronting(),
      createdAt: keepCreated,
      updatedAt: nowIso()
    };
    stats.m = incoming.members.length;
    stats.msg = incoming.messages.length;
    stats.log = incoming.frontingLogs.length;
    stats.d = incoming.diary.length;
    stats.t = incoming.todos.length;
    adoptFronting(incoming.fronting);
  } else {
    var a1 = appendUnique(state.members, incoming.members);
    var a2 = appendUnique(state.messages, incoming.messages);
    var a3 = appendUnique(state.frontingLogs, incoming.frontingLogs);
    if (!Array.isArray(state.diary)) state.diary = [];
    var a4 = appendUnique(state.diary, incoming.diary);
    if (!Array.isArray(state.todos)) state.todos = [];
    var a5 = appendUnique(state.todos, incoming.todos);
    stats.m = a1.added;
    stats.msg = a2.added;
    stats.log = a3.added;
    stats.d = a4.added;
    stats.t = a5.added;
    stats.skipped = a1.skipped + a2.skipped + a3.skipped + a4.skipped + a5.skipped;
    if (!frontingIds().length) adoptFronting(incoming.fronting);
  }

  sanitizeState();
  persist();
  return { stats: stats, replaced: wasEmpty || mode === 'overwrite', incoming: incoming };
}

function bundleSignature(b) {
  var inc = normalizeBundle(b);
  return fnv1a(JSON.stringify({
    settings: inc.settings,
    members: inc.members,
    messages: inc.messages,
    frontingLogs: inc.frontingLogs,
    fronting: inc.fronting,
    diary: inc.diary,
    todos: inc.todos
  }));
}

function bindGistFromImport(imp, incoming) {
  if (!imp || !imp.gistId) return;
  var total = incoming.members.length + incoming.messages.length + incoming.frontingLogs.length + incoming.diary.length + incoming.todos.length;
  saveGistMeta({
    gistId: imp.gistId,
    filename: imp.gistFilename || '',
    savedAt: nowIso(),
    signature: bundleSignature(imp.bundle),
    counts: {
      members: incoming.members.length,
      messages: incoming.messages.length,
      frontingLogs: incoming.frontingLogs.length,
      diary: incoming.diary.length,
      todos: incoming.todos.length,
      total: total
    },
    encrypted: !!imp.gistEncrypted,
    isPublic: !!imp.gistPublic
  });
}

function importSummary(stats) {
  return stats.m + ' 位成员 / ' + stats.msg + ' 条消息 / ' + stats.log + ' 条前台记录 / ' + stats.d + ' 篇笔记 / ' + stats.t + ' 条待办' +
    (stats.skipped ? '，跳过 ' + stats.skipped + ' 条重复记录' : '');
}

function applyImport(mode) {
  if (!ui.import) return;
  var imp = ui.import;
  var res = integrateBundle(imp.bundle, mode);
  bindGistFromImport(imp, res.incoming);
  ui.import = null;
  ui.speakerId = null;
  closeModal();
  ui.view = state.members.length ? 'chat' : 'members';
  ui.pendingScroll = true;
  render();
  toast((res.replaced ? '已导入：' : '已合并：') + importSummary(res.stats) + (imp.gistId ? '，已绑定 Gist ' + imp.gistId.slice(0, 8) + '…' : ''), 'ok');
}

function confirmWipe() {
  var cur = curCounts();
  var sysName = (state && state.settings.systemName) || 'OpenPlural';
  showModal({
    title: '清空所有数据',
    body:
      '<div class="alert warn">' + icon('alert') + '<div>将删除此浏览器内的全部 OpenPlural 数据：' + cur.m + ' 位成员、' + cur.msg + ' 条消息、' + cur.log + ' 条前台记录、' + cur.d + ' 篇笔记、' + cur.t + ' 条待办，并清除本机保存的 GitHub token 与 Gist 绑定。此操作无法撤销。</div></div>' +
      '<p class="card-text">建议先到「导出」区生成一份 JSON 备份。</p>' +
      '<label class="field" style="margin-top:14px"><span>输入系统名称「' + esc(sysName) + '」以确认</span>' +
        '<input type="text" id="confirmNameInput" maxlength="40" autocomplete="off" placeholder="' + esc(sysName) + '"></label>',
    footer:
      '<button class="btn" data-action="modal-close">取消</button>' +
      '<button class="btn btn-danger" id="confirmNameBtn" disabled>清空所有数据</button>'
  });
  bindNameConfirm(sysName, wipeAll);
}

function wipeAll() {
  try { localStorage.removeItem(STORE_KEY); } catch (e) {}
  clearGistMeta();
  clearToken();
  ui.gistList = null;
  ui.gistPass = '';
  state = null;
  ui.speakerId = null;
  ui.draft = '';
  ui.view = 'chat';
  closeModal();
  render();
  toast('已清空本地数据', 'ok');
}
