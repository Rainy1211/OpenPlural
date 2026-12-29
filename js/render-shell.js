'use strict';

/* ============================================================
 * 渲染：外壳
 * ========================================================== */
function avatarHtml(m, size, extraClass) {
  var sz = size || 36;
  if (!m) {
    return '<span class="avatar avatar-empty ' + (extraClass || '') + '" style="--sz:' + sz + 'px">' + icon('users') + '</span>';
  }
  var color = normColor(m.color);
  return '<span class="avatar ' + (extraClass || '') + '" style="--sz:' + sz + 'px;background:' + color + '26;color:' + color + ';border-color:' + color + '59">' +
    '<span>' + esc(initial(m.name)) + '</span>' +
    (m.avatar ? '<img src="' + esc(m.avatar) + '" alt="" loading="lazy" onerror="this.style.display=\'none\'">' : '') +
    '</span>';
}

function frontingChipHtml() {
  var f = state.fronting;
  var list = frontingMembers();
  if (!list.length) {
    return '<button class="chip" data-action="go" data-view="fronting" title="前台"><span class="dot"></span>无人在前台</button>';
  }
  return '<button class="chip chip-on" data-action="go" data-view="fronting" title="当前前台">' +
    avatarHtml(list[0], 20) +
    '<span class="chip-name">' + esc(list.map(function (m) { return m.name; }).join('、')) + '</span>' +
    '<span class="chip-time" data-live-since="' + esc(f.startTime) + '">' + esc(durationText(Date.now() - Date.parse(f.startTime))) + '</span>' +
    '</button>';
}

/* 顶栏：已分配待办（未完成）的头像 + 数量 */
function todoChipHtml() {
  var pending = pendingTodos().filter(function (t) {
    return !!t.memberId;
  });
  if (!pending.length) return '';
  var byMember = todoCountByMember(pending);
  var stack = byMember.slice(0, 3).map(function (item) {
    return avatarHtml(item.member, 20);
  }).join('');
  var more = byMember.length > 3 ? '\u002b' + (byMember.length - 3) : '';
  var tip = byMember.map(function (item) {
    return (item.member ? item.member.name : '已移除成员') + ' ' + item.count + ' 条';
  }).join('、');
  return '<button class="chip chip-todo" data-action="go" data-view="tools" data-tab="todos" title="已分配待办：' + esc(tip) + '">' +
    '<span class="avatar-stack">' + stack + '</span>' +
    '<span class="chip-todo-count">' + pending.length + '</span>' +
    (more ? '<span class="chip-time">' + esc(more) + '</span>' : '') +
    '</button>';
}

function shellHtml() {
  var navHtml = NAV.map(function (n) {
    return '<button class="nav-item ' + (ui.view === n.key ? 'active' : '') + '" data-action="go" data-view="' + n.key + '">' +
      icon(n.icon) + '<span>' + n.label + '</span></button>';
  }).join('');

  return '<div class="app' + (ui.sidebarOpen ? ' sidebar-open' : '') + '">' +
    '<aside class="sidebar" id="sidebar">' +
      '<div class="brand">' +
        '<div class="brand-mark">' + icon('layers') + '</div>' +
        '<div><div class="brand-name">' + esc(state.settings.systemName) + '</div><div class="brand-sub">本地 · 离线 · 私密</div></div>' +
        '<button class="icon-btn sidebar-close" data-action="sidebar-close" aria-label="关闭导航" title="关闭导航">' + icon('close') + '</button>' +
      '</div>' +
      '<nav class="nav">' + navHtml + '</nav>' +
      sideFootHtml() +
    '</aside>' +
    '<div class="sidebar-mask" data-action="sidebar-close" aria-hidden="true"></div>' +
    '<div class="main">' +
      '<header class="topbar">' +
        '<button class="icon-btn topbar-menu" data-action="sidebar-open" aria-label="打开导航" title="导航">' + icon('menu') + '</button>' +
        '<h1 class="topbar-title">' + TITLES[ui.view] + '</h1>' +
        frontingChipHtml() +
        todoChipHtml() +
        '<div class="topbar-spacer"></div>' +
        (auth ? '<button class="btn btn-sm" data-action="lock" title="锁定" aria-label="锁定">' + icon('lock') + '</button>' : '') +
      '</header>' +
      '<div class="view ' + (ui.view === 'chat' ? 'view--chat' : '') + '" id="viewContent">' + viewHtml() + '</div>' +
    '</div>' +
  '</div>';
}

function sideFootHtml() {
  var meta = loadGistMeta();
  var bound = !!(meta && meta.gistId);
  var label;
  var sub = '';
  if (bound) {
    var changed = dataSignature() !== meta.signature;
    if (!changed) {
      label = '已备份 · 与 Gist 一致';
    } else {
      var counts = currentCounts();
      var prev = (meta.counts && typeof meta.counts.total === 'number') ? meta.counts.total : 0;
      var diff = counts.total - prev;
      label = diff === 0 ? '已备份 · 内容有变更' : '已备份 · 变更 ' + (diff > 0 ? '+' + diff : String(diff)) + ' 条';
    }
    sub = meta.savedAt ? fmtDateTime(meta.savedAt) : '';
  } else {
    label = '仅保存在本地';
  }
  return '<div class="side-foot">' +
      '<div class="side-foot-status">' + icon('shield') + '<span>' + esc(label) + '</span></div>' +
      (sub ? '<div class="side-foot-sub">' + esc(sub) + '</div>' : '') +
      (bound
        ? '<button class="btn btn-sm btn-block" data-action="gist-sync"' + (ui.gistBusy ? ' disabled' : '') + ' title="从 Gist 拉取并回传">' + icon('refresh') + '同步</button>'
        : '') +
    '</div>';
}

function viewHtml() {
  if (ui.view === 'members') return viewMembers();
  if (ui.view === 'fronting') return viewFronting();
  if (ui.view === 'tools') return viewTools();
  if (ui.view === 'data') return viewData();
  return viewChat();
}
