'use strict';

/* ============================================================
 * 业务：聊天
 * ========================================================== */
function sendMessage() {
  var text = (ui.draft || '').trim();
  if (!text) return;
  var speaker = currentSpeaker();
  if (!speaker) { toast('请先添加成员', 'warn'); return; }
  if (text.length > 4000) text = text.slice(0, 4000);
  state.messages.push({
    id: uid(),
    memberId: speaker.id,
    text: text,
    createdAt: nowIso()
  });
  ui.draft = '';
  ui.focusComposer = true;
  ui.pendingScroll = true;
  persist();
  render();
}

function confirmDeleteMessage(id) {
  var m = state.messages.filter(function (x) { return x.id === id; })[0];
  if (!m) return;
  showModal({
    title: '删除消息',
    body:
      '<p class="card-text">删除后无法恢复。</p>' +
      '<div class="quote" style="margin-top:12px">' + esc(m.text.length > 220 ? m.text.slice(0, 220) + '…' : m.text) + '</div>',
    footer:
      '<button class="btn" data-action="modal-close">取消</button>' +
      '<button class="btn btn-danger" data-action="confirm-del-msg" data-id="' + esc(id) + '">删除</button>'
  });
}

function deleteMessage(id) {
  state.messages = state.messages.filter(function (x) { return x.id !== id; });
  persist();
  closeModal();
  render();
}
