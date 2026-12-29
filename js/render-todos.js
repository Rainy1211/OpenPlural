'use strict';

/* ============================================================
 * 渲染：待办
 * ========================================================== */
function pendingTodos() {
  var list = (state.todos || []).filter(function (t) { return t && !t.done; });
  list.sort(function (a, b) { return Date.parse(b.createdAt) - Date.parse(a.createdAt); });
  return list;
}
function todoCountByMember(list) {
  var out = [];
  var order = [];
  var counts = {};
  list.forEach(function (t) {
    var id = t.memberId || '__none__';
    if (!counts[id]) { counts[id] = { id: id, count: 0 }; order.push(id); }
    counts[id].count++;
  });
  order.forEach(function (id) {
    var item = counts[id];
    out.push({ member: memberById(id), id: id, count: item.count });
  });
  out.sort(function (a, b) { return b.count - a.count; });
  return out;
}
function todoItemHtml(t) {
  var m = memberById(t.memberId);
  var name = m ? m.name : (t.memberId ? '已移除成员' : '未分配');
  var color = m ? normColor(m.color) : 'var(--muted)';
  return '<div class="todo-item ' + (t.done ? 'done' : '') + '">' +
      '<input type="checkbox" class="todo-check" data-todo-id="' + esc(t.id) + '"' + (t.done ? ' checked' : '') + ' aria-label="切换完成状态">' +
      '<div class="todo-main">' +
        '<div class="todo-text">' + esc(t.text) + '</div>' +
        '<div class="todo-meta">' +
          avatarHtml(m, 18) +
          '<span style="color:' + color + '">' + esc(name) + '</span>' +
          '<span>·</span>' +
          '<span>' + esc(fmtDateTime(t.createdAt)) + '</span>' +
          (t.done && t.doneAt ? '<span>· 完成于 ' + esc(fmtDateTime(t.doneAt)) + '</span>' : '') +
        '</div>' +
      '</div>' +
      '<div class="todo-actions">' +
        '<button class="icon-btn" data-action="edit-todo" data-id="' + esc(t.id) + '" aria-label="编辑待办" title="编辑待办">' + icon('edit') + '</button>' +
        '<button class="icon-btn" data-action="del-todo" data-id="' + esc(t.id) + '" aria-label="删除待办" title="删除待办">' + icon('trash') + '</button>' +
      '</div>' +
    '</div>';
}
function todoListHtml() {
  var all = (state.todos || []).slice().sort(function (a, b) {
    if (!!a.done !== !!b.done) return a.done ? 1 : -1;
    return Date.parse(b.createdAt) - Date.parse(a.createdAt);
  });
  if (!all.length) {
    return '<p class="card-text" style="text-align:center;padding:14px 0">还没有待办。添加一条，并在「分配给」里指定成员。</p>';
  }
  return '<div class="todo-list">' + all.map(todoItemHtml).join('') + '</div>';
}
function todoSectionHtml() {
  var members = state.members.slice().sort(function (a, b) { return Date.parse(a.createdAt) - Date.parse(b.createdAt); });
  var fm = frontingMember();
  var selected = ui.todoMemberId;
  if (selected && !memberById(selected)) selected = '';
  if (!selected && fm) selected = fm.id;
  var options = '<option value="">未分配</option>' + members.map(function (m) {
    return '<option value="' + esc(m.id) + '"' + (selected === m.id ? ' selected' : '') + '>' + esc(m.name) + '</option>';
  }).join('');
  return '<div class="card">' +
      '<div class="todo-add">' +
        '<label class="field field-grow"><span>新待办</span>' +
          '<input type="text" id="todoInput" maxlength="200" value="' + esc(ui.todoText || '') + '" placeholder="要做什么？回车或点添加"></label>' +
        '<label class="field field-fixed"><span>分配给</span>' +
          '<select id="todoMember">' + options + '</select></label>' +
        '<button class="btn btn-accent" data-action="add-todo">' + icon('plus') + '添加</button>' +
      '</div>' +
      todoListHtml() +
    '</div>';
}
