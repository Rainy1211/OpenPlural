'use strict';

/* ============================================================
 * 校验（导出前 / 导入时共用）
 * ========================================================== */
function validateBundle(b) {
  var errs = [];
  var isObj = function (v) { return v && typeof v === 'object' && !Array.isArray(v); };
  if (!isObj(b)) return ['根节点必须是一个 JSON 对象'];
  if (!Object.prototype.hasOwnProperty.call(b, 'schemaVersion') || b.schemaVersion == null) {
    return ['缺少 schemaVersion 字段，无法判断数据版本'];
  }
  var version = b.schemaVersion;
  if (!isSupportedVersion(version)) {
    if (typeof version === 'number' && version > SCHEMA_VERSION) {
      return ['版本不兼容：文件 schemaVersion 为 ' + version + '，当前应用仅支持 ' + SCHEMA_VERSION + '。请更新应用后再导入。'];
    }
    return ['版本不兼容：schemaVersion 为 ' + JSON.stringify(version) + '，当前应用仅支持 1–' + SCHEMA_VERSION + '。'];
  }
  var grab = function (k) {
    if (!Array.isArray(b[k])) { errs.push('缺少数组字段 "' + k + '"'); return []; }
    return b[k];
  };
  var members = grab('members');
  var messages = grab('messages');
  var logs = grab('frontingLogs');
  var diary = [];
  if (version >= 2) {
    diary = grab('diary');
  } else if (Array.isArray(b.diary)) {
    // v1 理论上不含 diary；若手写入了该字段，也按相同规则校验
    diary = b.diary;
  }
  // todos 自 v3 引入：旧版本文件缺省视为空数组，存在则按同样规则校验
  var todos = [];
  if (version >= 3) {
    todos = grab('todos');
  } else if (b.todos != null) {
    if (!Array.isArray(b.todos)) errs.push('todos 必须是数组');
    else todos = b.todos;
  }

  var mIds = {};
  members.forEach(function (m, i) {
    var p = 'members[' + i + ']';
    if (!isObj(m)) { errs.push(p + ' 必须是对象'); return; }
    if (typeof m.id !== 'string' || !m.id) errs.push(p + '.id 必须是非空字符串');
    else if (mIds[m.id]) errs.push(p + '.id 重复：' + m.id);
    else mIds[m.id] = true;
    if (typeof m.name !== 'string' || !m.name.trim()) errs.push(p + '.name 必须是非空字符串');
    if (typeof m.color !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(m.color)) errs.push(p + '.color 必须是 #RRGGBB 形式');
    if (!isIso(m.createdAt)) errs.push(p + '.createdAt 必须是可解析的时间字符串');
    if (m.role != null && typeof m.role !== 'string') errs.push(p + '.role 必须是字符串');
    if (m.avatar != null && typeof m.avatar !== 'string') errs.push(p + '.avatar 必须是字符串');
    if (m.group != null && typeof m.group !== 'string') errs.push(p + '.group 必须是字符串');
    if (m.pronouns != null) {
      if (!isObj(m.pronouns)) errs.push(p + '.pronouns 必须是对象');
      else {
        if (m.pronouns.kind != null && PRONOUN_KINDS.indexOf(m.pronouns.kind) < 0) {
          errs.push(p + '.pronouns.kind 只能是 none / hehim / sheher / theythem / custom');
        }
        if (m.pronouns.subject != null && typeof m.pronouns.subject !== 'string') errs.push(p + '.pronouns.subject 必须是字符串');
        if (m.pronouns.object != null && typeof m.pronouns.object !== 'string') errs.push(p + '.pronouns.object 必须是字符串');
      }
    }
  });

  var gIds = {};
  messages.forEach(function (m, i) {
    var p = 'messages[' + i + ']';
    if (!isObj(m)) { errs.push(p + ' 必须是对象'); return; }
    if (typeof m.id !== 'string' || !m.id) errs.push(p + '.id 必须是非空字符串');
    else if (gIds[m.id]) errs.push(p + '.id 重复：' + m.id);
    else gIds[m.id] = true;
    if (typeof m.memberId !== 'string' || !m.memberId) errs.push(p + '.memberId 必须是非空字符串');
    if (typeof m.text !== 'string') errs.push(p + '.text 必须是字符串');
    if (!isIso(m.createdAt)) errs.push(p + '.createdAt 必须是可解析的时间字符串');
  });

  var lIds = {};
  logs.forEach(function (l, i) {
    var p = 'frontingLogs[' + i + ']';
    if (!isObj(l)) { errs.push(p + ' 必须是对象'); return; }
    if (typeof l.id !== 'string' || !l.id) errs.push(p + '.id 必须是非空字符串');
    else if (lIds[l.id]) errs.push(p + '.id 重复：' + l.id);
    else lIds[l.id] = true;
    var ids = Array.isArray(l.memberIds)
      ? l.memberIds
      : (typeof l.memberId === 'string' && l.memberId ? [l.memberId] : []);
    if (!ids.length) errs.push(p + '.memberId 必须是非空字符串（或提供非空的 memberIds 数组）');
    else if (ids.some(function (x) { return typeof x !== 'string' || !x; })) errs.push(p + '.memberIds 必须是非空字符串数组');
    if (!isIso(l.startTime)) errs.push(p + '.startTime 必须是可解析的时间字符串');
    if (l.endTime != null && l.endTime !== '' && !isIso(l.endTime)) errs.push(p + '.endTime 必须是 null 或可解析的时间字符串');
    if (l.note != null && typeof l.note !== 'string') errs.push(p + '.note 必须是字符串');
  });

  var dIds = {};
  diary.forEach(function (d, i) {
    var p = 'diary[' + i + ']';
    if (!isObj(d)) { errs.push(p + ' 必须是对象'); return; }
    if (typeof d.id !== 'string' || !d.id) errs.push(p + '.id 必须是非空字符串');
    else if (dIds[d.id]) errs.push(p + '.id 重复：' + d.id);
    else dIds[d.id] = true;
    if (typeof d.authorId !== 'string') errs.push(p + '.authorId 必须是字符串');
    if (!isYmd(d.date)) errs.push(p + '.date 必须是 YYYY-MM-DD 形式的有效日期');
    if (d.title != null && typeof d.title !== 'string') errs.push(p + '.title 必须是字符串');
    if (typeof d.content !== 'string') errs.push(p + '.content 必须是字符串');
    if (!isIso(d.createdAt)) errs.push(p + '.createdAt 必须是可解析的时间字符串');
    if (d.updatedAt != null && !isIso(d.updatedAt)) errs.push(p + '.updatedAt 必须是可解析的时间字符串');
  });

  var tIds = {};
  todos.forEach(function (t, i) {
    var p = 'todos[' + i + ']';
    if (!isObj(t)) { errs.push(p + ' 必须是对象'); return; }
    if (typeof t.id !== 'string' || !t.id) errs.push(p + '.id 必须是非空字符串');
    else if (tIds[t.id]) errs.push(p + '.id 重复：' + t.id);
    else tIds[t.id] = true;
    if (typeof t.text !== 'string' || !t.text.trim()) errs.push(p + '.text 必须是非空字符串');
    if (t.memberId != null && typeof t.memberId !== 'string') errs.push(p + '.memberId 必须是字符串');
    if (!isIso(t.createdAt)) errs.push(p + '.createdAt 必须是可解析的时间字符串');
    if (t.doneAt != null && t.doneAt !== '' && !isIso(t.doneAt)) errs.push(p + '.doneAt 必须是 null 或可解析的时间字符串');
  });

  if (b.settings != null && !isObj(b.settings)) errs.push('settings 必须是对象');
  if (b.fronting != null && !isObj(b.fronting)) errs.push('fronting 必须是对象');
  return errs;
}
