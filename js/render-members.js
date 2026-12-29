'use strict';

/* ============================================================
 * 渲染：成员
 * ========================================================== */
function memberCardHtml(m) {
  var isFront = isFronting(m.id);
  var pr = memberPronounsText(m);
  var grp = memberGroupText(m);
  return '<div class="card member-card">' +
      avatarHtml(m, 48) +
      '<div class="member-main">' +
        '<div class="member-top">' +
          '<span class="member-name" style="color:' + normColor(m.color) + '">' + esc(m.name) + '</span>' +
          (pr ? '<span class="tag tag-meta" title="代词">' + esc(pr) + '</span>' : '') +
          (grp ? '<span class="tag tag-group" title="分组">' + esc(grp) + '</span>' : '') +
          (isFront ? '<span class="tag tag-front">前台</span>' : '') +
        '</div>' +
        '<p class="member-role">' + (m.role ? esc(m.role) : '<span class="muted">未填写描述</span>') + '</p>' +
        '<div class="member-meta">创建于 ' + esc(fmtDateShort(m.createdAt)) + '</div>' +
        '<div class="member-actions">' +
          '<button class="btn btn-sm" data-action="quick-front" data-id="' + esc(m.id) + '">' + icon('zap') + (isFront ? '移出前台' : '加入前台') + '</button>' +
          '<button class="btn btn-sm" data-action="edit-member" data-id="' + esc(m.id) + '">' + icon('edit') + '编辑</button>' +
          '<button class="btn btn-sm btn-danger" data-action="del-member" data-id="' + esc(m.id) + '">' + icon('trash') + '删除</button>' +
        '</div>' +
      '</div>' +
    '</div>';
}

function viewMembers() {
  var list = state.members.slice().sort(function (a, b) { return Date.parse(a.createdAt) - Date.parse(b.createdAt); });
  var frontName = frontingNamesText();
  return '<div class="page">' +
      '<div class="page-head">' +
        '<div><h2>成员</h2><p class="page-sub">共 ' + list.length + ' 位' + (frontName ? ' · 当前前台：' + esc(frontName) : '') + '</p></div>' +
        '<button class="btn btn-accent" data-action="add-member">' + icon('plus') + '添加成员</button>' +
      '</div>' +
      (list.length
        ? '<div class="grid">' + list.map(memberCardHtml).join('') + '</div>'
        : '<div class="card"><div class="empty" style="margin:24px auto"><div class="empty-icon">' + icon('users') + '</div><h2>还没有成员</h2><p>添加成员后即可在聊天与前台里使用。</p></div></div>') +
    '</div>';
}
