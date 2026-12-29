'use strict';

/* ============================================================
 * 渲染：前台
 * ========================================================== */
function viewFronting() {
  var f = state.fronting;
  var cur = frontingMembers();
  var elapsed = cur.length ? durationText(Date.now() - Date.parse(f.startTime)) : '';

  var nowCard = '<div class="card front-now">' +
      '<div class="front-now-main">' +
        (cur.length
          ? '<span class="avatar-stack">' + cur.map(function (m) { return avatarHtml(m, 56); }).join('') + '</span>'
          : '<span class="avatar avatar-empty" style="--sz:56px">' + icon('zap') + '</span>') +
        '<div>' +
          '<div class="front-now-label">当前前台' + (cur.length > 1 ? ' · ' + cur.length + ' 人' : '') + '</div>' +
          '<div class="front-now-name">' + (cur.length ? esc(cur.map(function (m) { return m.name; }).join('、')) : '无人在前台') + '</div>' +
          (cur.length
            ? '<div class="front-now-time">开始于 ' + esc(fmtDateTime(f.startTime)) + ' · 已前台 <b data-live-since="' + esc(f.startTime) + '">' + esc(elapsed) + '</b></div>'
            : '<div class="front-now-time">从下方选择成员开始记录，可同时多位。</div>') +
        '</div>' +
      '</div>' +
      (cur.length ? '<button class="btn btn-danger" data-action="end-front">' + icon('stop') + '结束前台</button>' : '') +
    '</div>';

  var tiles = state.members.length
    ? '<div class="front-grid">' + state.members.map(function (m) {
        var active = isFronting(m.id);
        return '<button class="front-tile ' + (active ? 'active' : '') + '" data-action="front-tile" data-id="' + esc(m.id) + '" aria-pressed="' + (active ? 'true' : 'false') + '">' +
          avatarHtml(m, 40) +
          '<span class="front-tile-name">' + esc(m.name) + '</span>' +
          (active ? '<span class="front-tile-badge">前台</span>' : '') +
          '</button>';
      }).join('') + '</div>'
    : '<div class="card"><p class="card-text">还没有成员，先到「成员」页添加。</p></div>';

  var logs = state.frontingLogs.slice().sort(function (a, b) { return Date.parse(b.startTime) - Date.parse(a.startTime); });
  var logHtml = logs.length
    ? '<div class="card"><div class="log-list">' + logs.map(function (l) {
        var ids = logMemberIds(l);
        var dur = l.endTime ? durationText(Date.parse(l.endTime) - Date.parse(l.startTime)) : '';
        return '<div class="log-item">' +
          '<span class="avatar-stack">' + (ids.length ? ids.map(function (id) { return avatarHtml(memberById(id), 32); }).join('') : avatarHtml(null, 32)) + '</span>' +
          '<div class="log-main">' +
            '<div class="log-title">' + esc(logNamesText(l)) +
              (l.endTime ? '<span class="log-dur">' + esc(dur) + '</span>' : '<span class="tag tag-live">进行中</span>') +
            '</div>' +
            '<div class="log-time">' + esc(fmtDateTime(l.startTime)) + ' → ' + (l.endTime ? esc(fmtDateTime(l.endTime)) : '现在') + '</div>' +
            (l.note ? '<div class="log-note">' + esc(l.note) + '</div>' : '') +
          '</div>' +
          '<button class="icon-btn" data-action="del-log" data-id="' + esc(l.id) + '" aria-label="删除这条记录" title="删除这条记录">' + icon('trash') + '</button>' +
        '</div>';
      }).join('') + '</div></div>'
    : '<div class="card"><p class="card-text">还没有前台记录。</p></div>';

  return '<div class="page">' +
      nowCard +
      '<h3 class="section-title">切换前台</h3>' +
      '<p class="hint" style="margin:0 0 10px">点击成员：加入 / 移出前台，并结束当前记录、开始一条新记录 · 按住 Ctrl（macOS 为 ⌘）点击：加入当前记录，不断开上一条。</p>' +
      tiles +
      '<h3 class="section-title">前台记录（' + logs.length + '）</h3>' +
      logHtml +
    '</div>';
}
