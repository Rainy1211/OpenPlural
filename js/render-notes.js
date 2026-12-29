'use strict';

/* ============================================================
 * 渲染：笔记
 * ========================================================== */
function diarySort(a, b) {
  if (a.date !== b.date) return a.date < b.date ? 1 : -1;
  var ta = Date.parse(a.updatedAt || a.createdAt) || 0;
  var tb = Date.parse(b.updatedAt || b.createdAt) || 0;
  return tb - ta;
}
function frontingMember() {
  var list = frontingMembers();
  return list.length ? list[0] : null;
}
function diaryFiltered() {
  var list = (state.diary || []).slice().sort(diarySort);
  var fids = frontingIds();
  if (fids.length) {
    list = list.filter(function (d) { return fids.indexOf(d.authorId) >= 0; });
  } else {
    var author = ui.diaryAuthor;
    if (author === '__removed__') list = list.filter(function (d) { return !memberById(d.authorId); });
    else if (author) list = list.filter(function (d) { return d.authorId === author; });
  }
  var q = String(ui.diaryQuery || '').trim().toLowerCase();
  if (q) {
    list = list.filter(function (d) {
      return String(d.title || '').toLowerCase().indexOf(q) >= 0 ||
        String(d.content || '').toLowerCase().indexOf(q) >= 0;
    });
  }
  return list;
}
function diarySubText() {
  var total = state.diary.length;
  var shown = diaryFiltered().length;
  var fm = frontingMember();
  if (fm) {
    return '前台：' + frontingNamesText() + ' · 已强制筛选前台成员的笔记（' + shown + ' / ' + total + ' 篇）';
  }
  var filtered = !!(ui.diaryAuthor || String(ui.diaryQuery || '').trim());
  if (!filtered) return '共 ' + total + ' 篇笔记';
  return '筛选结果 ' + shown + ' / ' + total + ' 篇笔记';
}
function diaryItemHtml(d) {
  var m = memberById(d.authorId);
  var content = String(d.content || '');
  return '<div class="diary-item">' +
      '<div class="diary-head">' +
        avatarHtml(m, 28) +
        '<span class="diary-author" style="color:' + (m ? normColor(m.color) : 'var(--muted)') + '">' + esc(m ? m.name : '已移除成员') + '</span>' +
        '<span class="diary-date">' + esc(d.date) + '</span>' +
        '<div class="diary-actions">' +
          '<button class="btn btn-sm" data-action="edit-diary" data-id="' + esc(d.id) + '">' + icon('edit') + '编辑</button>' +
          '<button class="btn btn-sm btn-danger" data-action="del-diary" data-id="' + esc(d.id) + '">' + icon('trash') + '删除</button>' +
        '</div>' +
      '</div>' +
      (d.title ? '<h3 class="diary-title">' + esc(d.title) + '</h3>' : '') +
      (content ? '<div class="diary-content">' + esc(content) + '</div>' : '<div class="diary-content muted">（无正文）</div>') +
      '<div class="diary-meta">创建 ' + esc(fmtDateTime(d.createdAt)) +
        (d.updatedAt && d.updatedAt !== d.createdAt ? ' · 最后修改 ' + esc(fmtDateTime(d.updatedAt)) : '') +
      '</div>' +
    '</div>';
}
function diaryListHtml() {
  var list = diaryFiltered();
  if (!state.diary.length) {
    return '<div class="card"><div class="empty" style="margin:24px auto">' +
        '<div class="empty-icon">' + icon('book') + '</div>' +
        '<h2>还没有笔记</h2>' +
        '<p>记下今天发生的事，内容只会保存在这台设备的浏览器里。</p>' +
        '<button class="btn btn-accent" data-action="add-diary">' + icon('plus') + '写笔记</button>' +
      '</div></div>';
  }
  if (!list.length) {
    return '<div class="card"><p class="card-text" style="text-align:center;padding:16px 0">没有符合当前筛选条件的笔记。</p></div>';
  }
  return list.map(diaryItemHtml).join('');
}
function refreshDiaryList() {
  var box = document.getElementById('diaryList');
  if (box) box.innerHTML = diaryListHtml();
  var sub = document.getElementById('diarySub');
  if (sub) sub.textContent = diarySubText();
}
/* 笔记 tab 的内容（含页头） */
function notesTabHtml() {
  if (ui.diaryAuthor && ui.diaryAuthor !== '__removed__' && !memberById(ui.diaryAuthor)) ui.diaryAuthor = '';
  var members = state.members.slice().sort(function (a, b) { return Date.parse(a.createdAt) - Date.parse(b.createdAt); });
  var hasRemoved = state.diary.some(function (d) { return !memberById(d.authorId); });
  var fm = frontingMember();
  var options;
  if (fm) {
    options = '<option value="' + esc(fm.id) + '" selected>' + esc(frontingNamesText()) + '（前台）</option>';
  } else {
    options = '<option value="">全部成员</option>' + members.map(function (m) {
      return '<option value="' + esc(m.id) + '"' + (ui.diaryAuthor === m.id ? ' selected' : '') + '>' + esc(m.name) + '</option>';
    }).join('') +
      (hasRemoved ? '<option value="__removed__"' + (ui.diaryAuthor === '__removed__' ? ' selected' : '') + '>已移除成员</option>' : '');
  }

  return '<div class="page-head">' +
      '<div><h2>笔记和日记</h2><p class="page-sub" id="diarySub">' + esc(diarySubText()) + '</p></div>' +
      '<button class="btn btn-accent" data-action="add-diary">' + icon('plus') + '写笔记</button>' +
    '</div>' +
    '<div class="card">' +
      '<div class="diary-toolbar">' +
        '<label class="field field-fixed"><span>按成员筛选' + (fm ? '（已锁定为前台）' : '') + '</span>' +
          '<select id="diaryAuthorFilter"' + (fm ? ' disabled title="有人在前台时笔记会强制筛选到前台成员"' : '') + '>' + options + '</select></label>' +
        '<label class="field field-grow"><span>搜索标题 / 正文</span>' +
          '<input type="text" id="diarySearch" maxlength="60" value="' + esc(ui.diaryQuery || '') + '" placeholder="输入关键词…"></label>' +
      '</div>' +
      (fm ? '<p class="hint">' + icon('zap') + '<span>' + esc(frontingNamesText()) + ' 正在前台，笔记已强制筛选为前台成员；结束后台后恢复自定义筛选。</span></p>' : '') +
    '</div>' +
    '<div class="diary-list" id="diaryList">' + diaryListHtml() + '</div>';
}

/* 工具页：笔记和日记 / 待办 两个 tab（桌面 tab 条，窄屏为纵向列表） */
function toolsTabsHtml() {
  var cur = ui.toolsTab === 'todos' ? 'todos' : 'notes';
  return '<div class="tools-tabs" role="tablist">' + TOOL_TABS.map(function (t) {
    var active = t.key === cur;
    return '<button class="tools-tab' + (active ? ' active' : '') + '" role="tab" aria-selected="' + (active ? 'true' : 'false') + '"' +
      ' data-action="tools-tab" data-tab="' + t.key + '">' + icon(t.icon) + '<span>' + esc(t.label) +
      (t.key === 'todos' ? '<span class="tools-tab-count">' + state.todos.length + '</span>' : '') +
      '</span></button>';
  }).join('') + '</div>';
}

function viewTools() {
  var cur = ui.toolsTab === 'todos' ? 'todos' : 'notes';
  return '<div class="page">' +
      '<div class="page-head">' +
        '<div><h2>工具</h2><p class="page-sub">笔记、日记与待办，按 tab 切换。</p></div>' +
      '</div>' +
      toolsTabsHtml() +
      '<div class="tools-pane">' +
        (cur === 'todos' ? todoSectionHtml() : notesTabHtml()) +
      '</div>' +
    '</div>';
}
