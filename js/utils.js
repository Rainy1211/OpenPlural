'use strict';

/* ============================================================
 * 工具函数
 * ========================================================== */
function uid() {
  if (window.crypto && typeof window.crypto.randomUUID === 'function') return window.crypto.randomUUID();
  return 'id-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
}
function esc(v) {
  return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function icon(name, cls) {
  var body = ICONS[name] || '';
  return '<svg class="icon ' + (cls || '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
    'stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + body + '</svg>';
}
function pad2(n) { return n < 10 ? '0' + n : '' + n; }
function isIso(v) { return typeof v === 'string' && !isNaN(Date.parse(v)); }
function isYmd(v) {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  var p = v.split('-');
  var y = Number(p[0]), m = Number(p[1]), d = Number(p[2]);
  var dt = new Date(y, m - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
}
function todayYmd() {
  var d = new Date();
  return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
}
function nowIso() { return new Date().toISOString(); }
function fmtTime(iso) {
  var d = new Date(iso);
  if (isNaN(d.getTime())) return '--:--';
  return pad2(d.getHours()) + ':' + pad2(d.getMinutes());
}
function fmtDateShort(iso) {
  var d = new Date(iso);
  if (isNaN(d.getTime())) return '未知时间';
  return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
}
function fmtDateTime(iso) {
  if (!iso) return '—';
  var d = new Date(iso);
  if (isNaN(d.getTime())) return '—';
  return fmtDateShort(iso) + ' ' + fmtTime(iso);
}
function dayLabel(iso) {
  var d = new Date(iso);
  var t = new Date();
  var y = new Date(t.getTime() - 86400000);
  if (d.toDateString() === t.toDateString()) return '今天';
  if (d.toDateString() === y.toDateString()) return '昨天';
  if (d.getFullYear() === t.getFullYear()) return (d.getMonth() + 1) + ' 月 ' + d.getDate() + ' 日';
  return d.getFullYear() + ' 年 ' + (d.getMonth() + 1) + ' 月 ' + d.getDate() + ' 日';
}
function durationText(ms) {
  if (!isFinite(ms) || ms < 0) ms = 0;
  var mins = Math.floor(ms / 60000);
  if (mins < 1) return '不到 1 分钟';
  var h = Math.floor(mins / 60);
  var m = mins % 60;
  if (h < 24) return h > 0 ? (m ? h + ' 小时 ' + m + ' 分钟' : h + ' 小时') : m + ' 分钟';
  var d = Math.floor(h / 24);
  h = h % 24;
  return d + ' 天' + (h ? ' ' + h + ' 小时' : '');
}
function initial(name) {
  var chars = Array.from(String(name || '').trim());
  return chars.length ? chars[0] : '?';
}
function normColor(c) {
  return (typeof c === 'string' && /^#[0-9a-fA-F]{6}$/.test(c)) ? c : PALETTE[0];
}
function memberById(id) {
  if (!state || !id) return null;
  for (var i = 0; i < state.members.length; i++) if (state.members[i].id === id) return state.members[i];
  return null;
}
function nameOf(id) {
  var m = memberById(id);
  return m ? m.name : '已移除成员';
}
/* 前台可能是多人：memberIds 为主，memberId 保留为首位以兼容旧数据 */
function emptyFronting() {
  return { memberIds: [], memberId: null, logId: null, startTime: null };
}
function frontingIds() {
  var f = state && state.fronting ? state.fronting : null;
  if (!f) return [];
  var raw = Array.isArray(f.memberIds) ? f.memberIds : (f.memberId ? [f.memberId] : []);
  var out = [];
  raw.forEach(function (id) {
    if (typeof id === 'string' && id && memberById(id) && out.indexOf(id) < 0) out.push(id);
  });
  return out;
}
function isFronting(id) {
  var f = state && state.fronting ? state.fronting : null;
  if (!f || !id) return false;
  var raw = Array.isArray(f.memberIds) ? f.memberIds : (f.memberId ? [f.memberId] : []);
  return raw.indexOf(id) >= 0;
}
function frontingMembers() {
  return frontingIds().map(function (id) { return memberById(id); }).filter(Boolean);
}
function frontingNamesText() {
  return frontingMembers().map(function (m) { return m.name; }).join('、');
}
function frontingLogById(id) {
  if (!state || !id) return null;
  for (var i = 0; i < state.frontingLogs.length; i++) {
    if (state.frontingLogs[i].id === id) return state.frontingLogs[i];
  }
  return null;
}
function logMemberIds(l) {
  if (!l) return [];
  if (Array.isArray(l.memberIds) && l.memberIds.length) {
    return l.memberIds.filter(function (id) { return typeof id === 'string' && id; });
  }
  return (typeof l.memberId === 'string' && l.memberId) ? [l.memberId] : [];
}
function logNamesText(l) {
  var ids = logMemberIds(l);
  if (!ids.length) return '已移除成员';
  return ids.map(function (id) { return nameOf(id); }).join('、');
}
function currentSpeaker() {
  if (!state) return null;
  if (ui.speakerId) {
    var s = memberById(ui.speakerId);
    if (s) return s;
  }
  if (state.fronting.memberId) {
    var f = memberById(state.fronting.memberId);
    if (f) return f;
  }
  return state.members[0] || null;
}
/* Gist ID 只展示首 4 位与末 3 位，中间以六个 * 代替 */
function maskGistId(id) {
  var s = String(id == null ? '' : id).trim();
  if (s.length <= 7) return s;
  return s.slice(0, 4) + '******' + s.slice(-3);
}

function storageSizeText() {
  try {
    var raw = JSON.stringify(state || {});
    var bytes = new Blob([raw]).size;
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / 1024 / 1024).toFixed(2) + ' MB';
  } catch (e) { return '未知'; }
}

/* ---------- 成员元数据：代词与分组 ---------- */
var PRONOUN_KINDS = ['none', 'hehim', 'sheher', 'theythem', 'custom'];
function normPronouns(raw) {
  var out = { kind: 'none', subject: '', object: '' };
  if (!raw || typeof raw !== 'object') return out;
  var kind = typeof raw.kind === 'string' ? raw.kind : 'none';
  if (PRONOUN_KINDS.indexOf(kind) < 0) kind = 'none';
  out.kind = kind;
  if (kind === 'custom') {
    var sub = typeof raw.subject === 'string' ? raw.subject.trim().slice(0, 24) : '';
    var obj = typeof raw.object === 'string' ? raw.object.trim().slice(0, 24) : '';
    out.subject = sub;
    out.object = obj;
  }
  return out;
}
/* 用于界面显示：'he/him' / 'they/them' / 自定义 'xe/xem' / '' */
function pronounsText(p) {
  var v = normPronouns(p);
  if (v.kind === 'none') return '';
  if (v.kind === 'hehim') return 'he/him';
  if (v.kind === 'sheher') return 'she/her';
  if (v.kind === 'theythem') return 'they/them';
  if (v.kind === 'custom') {
    if (v.subject && v.object) return v.subject + '/' + v.object;
    return v.subject || v.object || '';
  }
  return '';
}
function memberPronounsText(m) {
  return m ? pronounsText(m.pronouns) : '';
}
function memberGroupText(m) {
  return m && typeof m.group === 'string' ? m.group.trim() : '';
}
function normGroup(v) {
  if (v == null) return '';
  return String(v).trim().slice(0, 40);
}
function groupNames() {
  var seen = {};
  var out = [];
  (state && state.members ? state.members : []).forEach(function (m) {
    var g = memberGroupText(m);
    if (!g || seen[g]) return;
    seen[g] = true;
    out.push(g);
  });
  out.sort();
  return out;
}
