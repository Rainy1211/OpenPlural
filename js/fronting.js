'use strict';

/* ============================================================
 * 业务：前台
 * ========================================================== */
function closeFrontingLog() {
  var f = state.fronting;
  if (f && f.logId) {
    var log = frontingLogById(f.logId);
    if (log && !log.endTime) log.endTime = nowIso();
  }
}

/* 开启一条新的前台记录（不负责结束上一条，调用方先 closeFrontingLog） */
function openFrontingRecord(ids, note) {
  var now = nowIso();
  var members = ids.slice();
  var log = { id: uid(), memberIds: members, memberId: members[0] || '', startTime: now, endTime: null, note: note || '' };
  state.frontingLogs.push(log);
  state.fronting = { memberIds: members, memberId: members[0] || null, logId: log.id, startTime: now };
  return log;
}

function endFronting() {
  closeFrontingLog();
  state.fronting = emptyFronting();
}

/* 点击成员：加入 / 移出前台，都会结束当前记录并开始一条新记录 */
function toggleFronting(memberId, note) {
  var m = memberById(memberId);
  if (!m) return;
  var cur = frontingIds();
  var wasFront = cur.indexOf(memberId) >= 0;
  var next = wasFront
    ? cur.filter(function (x) { return x !== memberId; })
    : cur.concat([memberId]);
  closeFrontingLog();
  if (!next.length) {
    state.fronting = emptyFronting();
    ui.speakerId = null;
    persist();
    closeModal();
    render();
    toast('已结束前台', 'ok');
    return;
  }
  openFrontingRecord(next, note || '');
  if (!wasFront) ui.speakerId = memberId;
  else if (ui.speakerId === memberId) ui.speakerId = next[0];
  persist();
  closeModal();
  render();
  toast(wasFront ? (m.name + ' 已移出前台 · 当前：' + frontingNamesText()) : (frontingNamesText() + ' 在前台'), 'ok');
}

/* Ctrl / ⌘ + 点击：把成员加入当前记录，不断开上一条 */
function addFrontingKeepingRecord(memberId) {
  var m = memberById(memberId);
  if (!m) return;
  var cur = frontingIds();
  if (cur.indexOf(memberId) >= 0) {
    toast(m.name + ' 已在前台', 'warn');
    return;
  }
  var next = cur.concat([memberId]);
  var f = state.fronting;
  var log = (f && f.logId) ? frontingLogById(f.logId) : null;
  if (!log || log.endTime) {
    openFrontingRecord(next, '');
  } else {
    log.memberIds = next.slice();
    log.memberId = next[0];
    state.fronting = { memberIds: next.slice(), memberId: next[0], logId: log.id, startTime: log.startTime };
  }
  ui.speakerId = memberId;
  persist();
  render();
  toast(m.name + ' 已加入前台 · 当前：' + frontingNamesText(), 'ok');
}

/* 成员被删除时把它从前台移除并保留其余前台成员 */
function dropFrontingMember(id) {
  var cur = frontingIds();
  if (cur.indexOf(id) < 0) return;
  var next = cur.filter(function (x) { return x !== id; });
  closeFrontingLog();
  if (!next.length) {
    state.fronting = emptyFronting();
    return;
  }
  openFrontingRecord(next, '');
}

function openStartFronting(memberId) {
  var m = memberById(memberId);
  if (!m) return;
  var cur = frontingMembers();
  var active = isFronting(m.id);
  var curIds = cur.map(function (x) { return x.id; });
  var nextIds = active
    ? curIds.filter(function (x) { return x !== m.id; })
    : curIds.concat([m.id]);
  var curNames = cur.map(function (x) { return x.name; }).join('、');
  var nextNames = nextIds.map(function (x) { return nameOf(x); }).join('、');
  var desc;
  if (active) {
    desc = '将结束 <b>' + esc(curNames) + '</b> 的前台记录' + (nextIds.length
      ? '，并为 <b>' + esc(nextNames) + '</b> 开始一条新记录。'
      : '，此后无人前台。');
  } else if (cur.length) {
    desc = '将结束 <b>' + esc(curNames) + '</b> 的前台记录，并为 <b>' + esc(nextNames) + '</b> 开始一条新记录。';
  } else {
    desc = '为 <b>' + esc(m.name) + '</b> 开始前台记录。';
  }
  showModal({
    title: active ? '移出前台' : '加入前台',
    body:
      '<div class="front-preview">' +
        '<span class="avatar-stack">' + cur.map(function (x) { return avatarHtml(x, 40); }).join('') + '</span>' +
        (cur.length ? '<span class="arrow">→</span>' : '') +
        avatarHtml(m, 44) +
        '<b style="color:' + normColor(m.color) + '">' + esc(active ? '移出 ' + m.name : '加入 ' + m.name) + '</b>' +
      '</div>' +
      '<p class="card-text">' + desc + '</p>' +
      (active ? '' : '<label class="field" style="margin-top:14px"><span>备注（可选）</span><input type="text" id="frontNote" maxlength="120" placeholder="例如：主动出现 / 需要专注"></label>'),
    footer:
      '<button class="btn" data-action="modal-close">取消</button>' +
      '<button class="btn btn-accent" data-action="start-front" data-id="' + esc(m.id) + '">' + icon('zap') + (active ? '移出前台' : '加入前台') + '</button>'
  });
}

function confirmDeleteLog(id) {
  var log = state.frontingLogs.filter(function (x) { return x.id === id; })[0];
  if (!log) return;
  var isOpen = !log.endTime && state.fronting.logId === id;
  showModal({
    title: '删除前台记录',
    body:
      '<p class="card-text">' + esc(logNamesText(log)) + ' · ' + esc(fmtDateTime(log.startTime)) +
      ' → ' + (log.endTime ? esc(fmtDateTime(log.endTime)) : '现在') + '</p>' +
      (isOpen ? '<div class="alert warn" style="margin-top:14px">' + icon('alert') + '<div>这条记录正在进行中，删除后会同时结束当前前台。</div></div>' : ''),
    footer:
      '<button class="btn" data-action="modal-close">取消</button>' +
      '<button class="btn btn-danger" data-action="confirm-del-log" data-id="' + esc(id) + '">删除</button>'
  });
}

function deleteLog(id) {
  if (state.fronting.logId === id) {
    state.fronting = emptyFronting();
  }
  state.frontingLogs = state.frontingLogs.filter(function (x) { return x.id !== id; });
  persist();
  closeModal();
  render();
  toast('已删除记录', 'ok');
}
