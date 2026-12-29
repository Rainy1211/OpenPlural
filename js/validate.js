'use strict';

/* ============================================================
 * 校验（导出前 / 导入时共用）
 * ------------------------------------------------------------
 * 对外只暴露面向用户的描述（「第 2 位成员缺少名称」），
 * 不把字段路径、版本号等内部结构写进提示文案。
 * ========================================================== */
function validateBundle(b) {
  var errs = [];
  var isObj = function (v) { return v && typeof v === 'object' && !Array.isArray(v); };
  if (!isObj(b)) return ['这份文件不是 OpenPlural 备份，无法识别其中的内容。'];
  if (!Object.prototype.hasOwnProperty.call(b, 'schemaVersion') || b.schemaVersion == null) {
    return ['这份文件缺少版本信息，无法确认它来自 OpenPlural。'];
  }
  var version = b.schemaVersion;
  if (!isSupportedVersion(version)) {
    if (typeof version === 'number' && version > SCHEMA_VERSION) {
      return ['这份备份来自更新版本的 OpenPlural，请先更新应用后再导入。'];
    }
    return ['这份备份的版本信息无法识别，可能不是 OpenPlural 的备份文件。'];
  }
  var grab = function (k, label) {
    if (!Array.isArray(b[k])) { errs.push('备份里缺少' + label + '内容'); return []; }
    return b[k];
  };
  var members = grab('members', '成员');
  var messages = grab('messages', '消息');
  var logs = grab('frontingLogs', '前台记录');
  var diary = [];
  if (version >= 2) {
    diary = grab('diary', '笔记');
  } else if (Array.isArray(b.diary)) {
    // v1 理论上不含 diary；若手写入了该字段，也按相同规则校验
    diary = b.diary;
  }
  // todos 自 v3 引入：旧版本文件缺省视为空数组，存在则按同样规则校验
  var todos = [];
  if (version >= 3) {
    todos = grab('todos', '待办');
  } else if (b.todos != null) {
    if (!Array.isArray(b.todos)) errs.push('待办内容格式不正确');
    else todos = b.todos;
  }

  var mIds = {};
  members.forEach(function (m, i) {
    var at = '第 ' + (i + 1) + ' 位成员';
    if (!isObj(m)) { errs.push(at + '的记录格式不正确'); return; }
    if (typeof m.id !== 'string' || !m.id) errs.push(at + '缺少标识');
    else if (mIds[m.id]) errs.push(at + '记录重复');
    else mIds[m.id] = true;
    if (typeof m.name !== 'string' || !m.name.trim()) errs.push(at + '缺少名称');
    if (typeof m.color !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(m.color)) errs.push(at + '的颜色格式不正确');
    if (!isIso(m.createdAt)) errs.push(at + '的创建时间无效');
    if (m.role != null && typeof m.role !== 'string') errs.push(at + '的简介格式不正确');
    if (m.avatar != null && typeof m.avatar !== 'string') errs.push(at + '的头像格式不正确');
    if (m.group != null && typeof m.group !== 'string') errs.push(at + '的分组格式不正确');
    if (m.pronouns != null) {
      if (!isObj(m.pronouns)) errs.push(at + '的代词设置格式不正确');
      else {
        if (m.pronouns.kind != null && PRONOUN_KINDS.indexOf(m.pronouns.kind) < 0) {
          errs.push(at + '的代词类型无法识别');
        }
        if (m.pronouns.subject != null && typeof m.pronouns.subject !== 'string') errs.push(at + '的代词主格格式不正确');
        if (m.pronouns.object != null && typeof m.pronouns.object !== 'string') errs.push(at + '的代词宾格格式不正确');
      }
    }
  });

  var gIds = {};
  messages.forEach(function (m, i) {
    var at = '第 ' + (i + 1) + ' 条消息';
    if (!isObj(m)) { errs.push(at + '的格式不正确'); return; }
    if (typeof m.id !== 'string' || !m.id) errs.push(at + '缺少标识');
    else if (gIds[m.id]) errs.push(at + '重复');
    else gIds[m.id] = true;
    if (typeof m.memberId !== 'string' || !m.memberId) errs.push(at + '没有对应的发言成员');
    if (typeof m.text !== 'string') errs.push(at + '的内容格式不正确');
    if (!isIso(m.createdAt)) errs.push(at + '的发送时间无效');
  });

  var lIds = {};
  logs.forEach(function (l, i) {
    var at = '第 ' + (i + 1) + ' 条前台记录';
    if (!isObj(l)) { errs.push(at + '的格式不正确'); return; }
    if (typeof l.id !== 'string' || !l.id) errs.push(at + '缺少标识');
    else if (lIds[l.id]) errs.push(at + '重复');
    else lIds[l.id] = true;
    var ids = Array.isArray(l.memberIds)
      ? l.memberIds
      : (typeof l.memberId === 'string' && l.memberId ? [l.memberId] : []);
    if (!ids.length) errs.push(at + '没有记录前台成员');
    else if (ids.some(function (x) { return typeof x !== 'string' || !x; })) errs.push(at + '的前台成员信息无效');
    if (!isIso(l.startTime)) errs.push(at + '的开始时间无效');
    if (l.endTime != null && l.endTime !== '' && !isIso(l.endTime)) errs.push(at + '的结束时间无效');
    if (l.note != null && typeof l.note !== 'string') errs.push(at + '的备注格式不正确');
  });

  var dIds = {};
  diary.forEach(function (d, i) {
    var at = '第 ' + (i + 1) + ' 篇笔记';
    if (!isObj(d)) { errs.push(at + '的格式不正确'); return; }
    if (typeof d.id !== 'string' || !d.id) errs.push(at + '缺少标识');
    else if (dIds[d.id]) errs.push(at + '重复');
    else dIds[d.id] = true;
    if (typeof d.authorId !== 'string') errs.push(at + '的署名信息无效');
    if (!isYmd(d.date)) errs.push(at + '的日期无效');
    if (d.title != null && typeof d.title !== 'string') errs.push(at + '的标题格式不正确');
    if (typeof d.content !== 'string') errs.push(at + '的正文格式不正确');
    if (!isIso(d.createdAt)) errs.push(at + '的创建时间无效');
    if (d.updatedAt != null && !isIso(d.updatedAt)) errs.push(at + '的修改时间无效');
  });

  var tIds = {};
  todos.forEach(function (t, i) {
    var at = '第 ' + (i + 1) + ' 条待办';
    if (!isObj(t)) { errs.push(at + '的格式不正确'); return; }
    if (typeof t.id !== 'string' || !t.id) errs.push(at + '缺少标识');
    else if (tIds[t.id]) errs.push(at + '重复');
    else tIds[t.id] = true;
    if (typeof t.text !== 'string' || !t.text.trim()) errs.push(at + '的内容为空');
    if (t.memberId != null && typeof t.memberId !== 'string') errs.push(at + '的指派成员信息无效');
    if (!isIso(t.createdAt)) errs.push(at + '的创建时间无效');
    if (t.doneAt != null && t.doneAt !== '' && !isIso(t.doneAt)) errs.push(at + '的完成时间无效');
  });

  if (b.settings != null && !isObj(b.settings)) errs.push('备份里的系统设置格式不正确');
  if (b.fronting != null && !isObj(b.fronting)) errs.push('备份里的前台状态格式不正确');
  return errs;
}
