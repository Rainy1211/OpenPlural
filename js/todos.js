'use strict';

/* ============================================================
 * 业务：待办
 * ========================================================== */
function todoById(id) {
  for (var i = 0; i < state.todos.length; i++) if (state.todos[i].id === id) return state.todos[i];
  return null;
}

function addTodo() {
  var textEl = document.getElementById('todoInput');
  var memberEl = document.getElementById('todoMember');
  var text = textEl ? String(textEl.value || '').trim().slice(0, 200) : String(ui.todoText || '').trim().slice(0, 200);
  var memberId = memberEl ? String(memberEl.value || '') : (ui.todoMemberId || '');
  if (!text) { toast('请填写待办内容', 'warn'); if (textEl) textEl.focus(); return; }
  var now = nowIso();
  state.todos.push({
    id: uid(),
    text: text,
    memberId: memberId,
    done: false,
    createdAt: now,
    doneAt: null
  });
  ui.todoText = '';
  ui.todoMemberId = memberId;
  persist();
  render();
  var input = document.getElementById('todoInput');
  if (input) input.focus();
  toast('已添加待办', 'ok');
}

function toggleTodo(id) {
  var t = todoById(id);
  if (!t) return;
  t.done = !t.done;
  t.doneAt = t.done ? nowIso() : null;
  persist();
  render();
}

function openTodoEditor(id) {
  var t = id ? todoById(id) : null;
  if (id && !t) return;
  var members = state.members.slice().sort(function (a, b) { return Date.parse(a.createdAt) - Date.parse(b.createdAt); });
  var current = t ? (t.memberId || '') : (ui.todoMemberId || '');
  if (current && !memberById(current)) current = '';
  var options = '<option value="">未分配</option>' + members.map(function (m) {
    return '<option value="' + esc(m.id) + '"' + (current === m.id ? ' selected' : '') + '>' + esc(m.name) + '</option>';
  }).join('');
  showModal({
    title: t ? '编辑待办' : '新建待办',
    body:
      '<form class="form" onsubmit="return false">' +
        '<label class="field"><span>内容 *</span><input type="text" id="tdText" maxlength="200" value="' + esc(t ? t.text : '') + '" placeholder="要做什么？"></label>' +
        '<label class="field"><span>分配给</span><select id="tdMember">' + options + '</select></label>' +
      '</form>',
    footer:
      '<button class="btn" data-action="modal-close">取消</button>' +
      '<button class="btn btn-accent" data-action="save-todo" data-id="' + (t ? esc(t.id) : '') + '">' + icon('check') + '保存</button>'
  });
}

function saveTodo(id) {
  var textEl = document.getElementById('tdText');
  var memberEl = document.getElementById('tdMember');
  var text = textEl ? String(textEl.value || '').trim().slice(0, 200) : '';
  var memberId = memberEl ? String(memberEl.value || '') : '';
  if (!text) { toast('请填写待办内容', 'warn'); if (textEl) textEl.focus(); return; }
  if (id) {
    var t = todoById(id);
    if (!t) { closeModal(); return; }
    t.text = text;
    t.memberId = memberId;
    toast('已保存待办', 'ok');
  } else {
    state.todos.push({
      id: uid(),
      text: text,
      memberId: memberId,
      done: false,
      createdAt: nowIso(),
      doneAt: null
    });
    toast('已添加待办', 'ok');
  }
  ui.todoMemberId = memberId;
  persist();
  closeModal();
  render();
}

function confirmDeleteTodo(id) {
  var t = todoById(id);
  if (!t) return;
  confirmDialog('删除待办', '确定删除这条待办？删除后无法恢复。', '删除', 'danger').then(function (ok) {
    if (!ok) return;
    state.todos = state.todos.filter(function (x) { return x.id !== id; });
    persist();
    render();
    toast('已删除待办', 'ok');
  });
}
