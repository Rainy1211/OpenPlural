'use strict';

/* ============================================================
 * 渲染：聊天
 * ========================================================== */
function msgHtml(m, speakerId) {
  var member = memberById(m.memberId);
  var name = member ? member.name : '已移除成员';
  var color = member ? normColor(member.color) : '#94a3b8';
  var self = !!(speakerId && m.memberId === speakerId);
  var metaColor = (member && isFronting(member.id)) ? color : 'var(--primary-ink)';
  var bubbleStyle = self
    ? 'background:' + color + ';'
    : 'border-left:3px solid ' + color + ';';
  return '<div class="msg ' + (self ? 'self' : '') + '">' +
      avatarHtml(member, 30) +
      '<div class="msg-body">' +
        '<div class="msg-meta">' +
          '<span class="msg-name" style="color:' + metaColor + '">' + esc(name) + '</span>' +
          '<span class="msg-time">' + esc(fmtTime(m.createdAt)) + '</span>' +
          '<button class="msg-del" data-action="del-msg" data-id="' + esc(m.id) + '" aria-label="删除消息" title="删除消息">' + icon('close') + '</button>' +
        '</div>' +
        '<div class="bubble" style="' + bubbleStyle + '">' + esc(m.text) + '</div>' +
      '</div>' +
    '</div>';
}

function viewChat() {
  if (!state.members.length) {
    return '<div class="empty">' +
        '<div class="empty-icon">' + icon('users') + '</div>' +
        '<h2>还没有成员</h2>' +
        '<p>先添加一位成员，才能开始记录聊天。</p>' +
        '<button class="btn btn-accent" data-action="add-member">' + icon('plus') + '添加成员</button>' +
      '</div>';
  }
  var speaker = currentSpeaker();
  var speakerId = speaker ? speaker.id : null;
  var msgs = state.messages.slice().sort(function (a, b) { return Date.parse(a.createdAt) - Date.parse(b.createdAt); });

  var rows = [];
  var lastDay = '';
  msgs.forEach(function (m) {
    var day = new Date(m.createdAt).toDateString();
    if (day !== lastDay) {
      lastDay = day;
      rows.push('<div class="day-divider"><span>' + esc(dayLabel(m.createdAt)) + '</span></div>');
    }
    rows.push(msgHtml(m, speakerId));
  });
  if (!msgs.length) {
    rows.push('<div class="chat-empty">还没有消息。<br>在下方选择发言身份，说点什么吧。</div>');
  }

  var speakers = state.members.map(function (m) {
    var active = speakerId === m.id;
    return '<button class="speaker ' + (active ? 'active' : '') + '" data-action="select-speaker" data-id="' + esc(m.id) + '" ' +
      'title="以 ' + esc(m.name) + ' 的身份发言" aria-label="以 ' + esc(m.name) + ' 的身份发言" aria-pressed="' + (active ? 'true' : 'false') + '">' +
      avatarHtml(m, 36) + '</button>';
  }).join('');

  return '<div class="chat">' +
      '<div class="chat-log" id="chatLog"><div class="chat-log-inner">' + rows.join('') + '</div></div>' +
      '<div class="composer">' +
        '<div class="composer-inner">' +
          '<div class="speaker-bar">' +
            '<span class="speaker-label">发言身份</span>' +
            '<div class="speaker-row">' + speakers + '</div>' +
          '</div>' +
          '<div class="composer-box">' +
            '<textarea id="composerInput" rows="1" placeholder="以 ' + esc(speaker ? speaker.name : '成员') + ' 的身份输入…">' + esc(ui.draft) + '</textarea>' +
            '<button class="btn btn-accent btn-send" data-action="send" aria-label="发送">' + icon('send') + '</button>' +
          '</div>' +
          '<div class="composer-hint">' + icon('chat') + 'Enter 发送 · Shift + Enter 换行</div>' +
        '</div>' +
      '</div>' +
    '</div>';
}
