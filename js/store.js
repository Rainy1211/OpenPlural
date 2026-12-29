'use strict';

/* ============================================================
 * 状态构造 / 持久化
 * ========================================================== */
function newState(systemName) {
  return {
    schemaVersion: SCHEMA_VERSION,
    settings: { systemName: (systemName || 'OpenPlural').trim() || 'OpenPlural' },
    members: [],
    messages: [],
    frontingLogs: [],
    diary: [],
    todos: [],
    fronting: emptyFronting(),
    createdAt: nowIso(),
    updatedAt: nowIso()
  };
}

function sanitizeState() {
  if (!state || typeof state !== 'object') return;
  state.schemaVersion = SCHEMA_VERSION;
  if (!state.settings || typeof state.settings !== 'object') state.settings = { systemName: 'OpenPlural' };
  if (typeof state.settings.systemName !== 'string' || !state.settings.systemName.trim()) {
    state.settings.systemName = 'OpenPlural';
  }
  ['members', 'messages', 'frontingLogs', 'diary', 'todos'].forEach(function (k) {
    if (!Array.isArray(state[k])) state[k] = [];
  });
  if (!state.fronting || typeof state.fronting !== 'object') {
    state.fronting = emptyFronting();
  }
  state.members = state.members.filter(function (m) {
    return m && typeof m === 'object' && typeof m.id === 'string' && typeof m.name === 'string' && m.name.trim();
  });
  state.members.forEach(function (m) {
    m.name = m.name.trim();
    m.color = normColor(m.color);
    if (typeof m.role !== 'string') m.role = m.role == null ? '' : String(m.role);
    if (typeof m.avatar !== 'string') m.avatar = '';
    m.pronouns = normPronouns(m.pronouns);
    m.group = normGroup(m.group);
    if (!isIso(m.createdAt)) m.createdAt = nowIso();
  });
  state.messages = state.messages.filter(function (m) {
    return m && typeof m === 'object' && typeof m.id === 'string' && typeof m.text === 'string';
  });
  state.messages.forEach(function (m) {
    if (typeof m.memberId !== 'string') m.memberId = '';
    if (!isIso(m.createdAt)) m.createdAt = nowIso();
  });
  state.frontingLogs = state.frontingLogs.filter(function (l) {
    return l && typeof l === 'object' && typeof l.id === 'string';
  });
  state.frontingLogs.forEach(function (l) {
    var ids = [];
    var raw = Array.isArray(l.memberIds) ? l.memberIds : (typeof l.memberId === 'string' && l.memberId ? [l.memberId] : []);
    raw.forEach(function (id) { if (typeof id === 'string' && id && ids.indexOf(id) < 0) ids.push(id); });
    l.memberIds = ids;
    l.memberId = ids[0] || '';
    if (!isIso(l.startTime)) l.startTime = nowIso();
    if (l.endTime != null && !isIso(l.endTime)) l.endTime = null;
    if (typeof l.note !== 'string') l.note = '';
  });
  var seenDiary = {};
  state.diary = state.diary.filter(function (d) {
    return d && typeof d === 'object' && typeof d.id === 'string' && d.id;
  }).filter(function (d) {
    if (seenDiary[d.id]) return false;
    seenDiary[d.id] = true;
    return true;
  });
  state.diary.forEach(function (d) {
    if (typeof d.authorId !== 'string') d.authorId = '';
    if (!isYmd(d.date)) {
      var base = isIso(d.createdAt) ? new Date(d.createdAt) : new Date();
      d.date = base.getFullYear() + '-' + pad2(base.getMonth() + 1) + '-' + pad2(base.getDate());
    }
    if (typeof d.title !== 'string') d.title = d.title == null ? '' : String(d.title);
    if (typeof d.content !== 'string') d.content = d.content == null ? '' : String(d.content);
    if (!isIso(d.createdAt)) d.createdAt = nowIso();
    if (!isIso(d.updatedAt)) d.updatedAt = d.createdAt;
  });
  var seenTodo = {};
  state.todos = state.todos.filter(function (t) {
    return t && typeof t === 'object' && typeof t.id === 'string' && t.id;
  }).filter(function (t) {
    if (seenTodo[t.id]) return false;
    seenTodo[t.id] = true;
    return true;
  });
  state.todos.forEach(function (t) {
    if (typeof t.text !== 'string') t.text = t.text == null ? '' : String(t.text);
    if (typeof t.memberId !== 'string') t.memberId = '';
    t.done = !!t.done;
    if (!isIso(t.createdAt)) t.createdAt = nowIso();
    if (t.done) {
      if (!isIso(t.doneAt)) t.doneAt = t.createdAt;
    } else {
      t.doneAt = null;
    }
  });
  var f = state.fronting;
  var open = f.logId ? frontingLogById(f.logId) : null;
  var fIds = [];
  var fRaw = Array.isArray(f.memberIds) ? f.memberIds : (f.memberId ? [f.memberId] : []);
  fRaw.forEach(function (id) { if (memberById(id) && fIds.indexOf(id) < 0) fIds.push(id); });
  if (!fIds.length || !open || open.endTime) {
    state.fronting = emptyFronting();
  } else {
    state.fronting = { memberIds: fIds, memberId: fIds[0], logId: open.id, startTime: open.startTime };
  }
}

function persist() {
  if (!state) return;
  state.updatedAt = nowIso();
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(state));
  } catch (err) {
    toast('本地存储写入失败：' + (err && err.message ? err.message : '未知错误'), 'error');
  }
}

function isSupportedVersion(v) {
  return typeof v === 'number' && v >= 1 && v <= SCHEMA_VERSION;
}

function loadState() {
  var raw = null;
  try { raw = localStorage.getItem(STORE_KEY); } catch (e) { raw = null; }
  if (!raw) return null;
  var parsed = null;
  try { parsed = JSON.parse(raw); } catch (e) { parsed = null; }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    try { localStorage.setItem(BACKUP_KEY, raw); } catch (e2) {}
    toast('本地数据无法解析，已备份到 ' + BACKUP_KEY, 'error');
    return null;
  }
  if (!isSupportedVersion(parsed.schemaVersion)) {
    try { localStorage.setItem(BACKUP_KEY, raw); } catch (e3) {}
    toast('本地数据版本不兼容（schemaVersion=' + JSON.stringify(parsed.schemaVersion) + '），已备份到 ' + BACKUP_KEY, 'error');
    return null;
  }
  var fromVersion = parsed.schemaVersion;
  if (fromVersion < 2) parsed.diary = [];
  if (fromVersion < 3) parsed.todos = [];
  parsed.schemaVersion = SCHEMA_VERSION;
  state = parsed;
  sanitizeState();
  if (fromVersion < SCHEMA_VERSION) persist();
  return state;
}
