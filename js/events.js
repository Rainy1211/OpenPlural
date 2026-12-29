'use strict';

/* ============================================================
 * 事件
 * ========================================================== */
function handleAction(action, el, e) {
  switch (action) {
    case 'go': {
      var nextView = el.dataset.view;
      var nextTab = el.dataset.tab;
      var changed = ui.view !== nextView;
      if (nextTab && nextView === 'tools') {
        var tab = nextTab === 'todos' ? 'todos' : 'notes';
        if (ui.toolsTab !== tab) { ui.toolsTab = tab; changed = true; }
      }
      if (changed) {
        ui.view = nextView;
        if (ui.view === 'chat') ui.pendingScroll = true;
      }
      ui.sidebarOpen = false;
      render();
      break;
    }
    case 'tools-tab':
      ui.toolsTab = el.dataset.tab === 'todos' ? 'todos' : 'notes';
      render();
      break;
    case 'sidebar-open':
      ui.sidebarOpen = true;
      render();
      break;
    case 'sidebar-close':
      if (!ui.sidebarOpen) break;
      ui.sidebarOpen = false;
      render();
      break;
    case 'add-member':
      openMemberEditor();
      break;
    case 'edit-member':
      openMemberEditor(el.dataset.id);
      break;
    case 'del-member':
      confirmDeleteMember(el.dataset.id);
      break;
    case 'add-diary':
      openDiaryEditor();
      break;
    case 'edit-diary':
      openDiaryEditor(el.dataset.id);
      break;
    case 'save-diary':
      saveDiary(el.dataset.id || '');
      break;
    case 'del-diary':
      confirmDeleteDiary(el.dataset.id);
      break;
    case 'confirm-del-diary':
      deleteDiary(el.dataset.id);
      break;
    case 'add-todo':
      addTodo();
      break;
    case 'toggle-todo':
      toggleTodo(el.dataset.id);
      break;
    case 'edit-todo':
      openTodoEditor(el.dataset.id);
      break;
    case 'save-todo':
      saveTodo(el.dataset.id || '');
      break;
    case 'del-todo':
      confirmDeleteTodo(el.dataset.id);
      break;
    case 'gist-push':
      doGistPush();
      break;
    case 'gist-sync':
      doGistSync();
      break;
    case 'gist-list':
      doGistList();
      break;
    case 'gist-restore':
      doGistRestore(el.dataset.id);
      break;
    case 'gist-restore-id': {
      var gidInput = document.getElementById('gistIdInput');
      doGistRestore(gidInput ? gidInput.value : '');
      break;
    }
    case 'gist-clear-token':
      clearToken();
      render();
      toast('已清除 GitHub token', 'ok');
      break;
    case 'gist-unlink':
      confirmGistUnlink();
      break;
    case 'dlg-ok': {
      var dlg = ui.dialog;
      if (!dlg) { closeModal(); break; }
      if (dlg.kind === 'prompt') {
        var dlgInput = document.getElementById('dlgInput');
        var dlgVal = dlgInput ? String(dlgInput.value || '') : '';
        if (!dlgVal) { toast('请输入内容', 'warn'); if (dlgInput) dlgInput.focus(); break; }
        ui.dialog = null;
        ui.modal = null;
        modalRoot.innerHTML = '';
        dlg.resolve(dlgVal);
      } else {
        ui.dialog = null;
        ui.modal = null;
        modalRoot.innerHTML = '';
        dlg.resolve(true);
      }
      break;
    }
    case 'dlg-cancel':
      closeModal();
      break;
    case 'lock':
      lockNow();
      break;
    case 'set-password':
      openSetPassword();
      break;
    case 'save-password-new':
      saveNewPassword();
      break;
    case 'change-password':
      openChangePassword();
      break;
    case 'save-password-change':
      changePassword();
      break;
    case 'confirm-disable-password':
      confirmDisablePassword();
      break;
    case 'disable-password':
      disablePassword();
      break;
    case 'save-member':
      saveMember(el.dataset.id || '');
      break;
    case 'pick-color': {
      var colorInput = document.getElementById('mColor');
      if (colorInput) colorInput.value = el.dataset.color;
      var group = el.parentNode;
      if (group) {
        Array.prototype.forEach.call(group.querySelectorAll('.swatch'), function (s) { s.classList.remove('active'); });
      }
      el.classList.add('active');
      break;
    }
    case 'select-speaker':
      ui.speakerId = el.dataset.id;
      ui.focusComposer = true;
      render();
      break;
    case 'send':
      sendMessage();
      break;
    case 'del-msg':
      confirmDeleteMessage(el.dataset.id);
      break;
    case 'confirm-del-msg':
      deleteMessage(el.dataset.id);
      break;
    case 'quick-front':
      openStartFronting(el.dataset.id);
      break;
    case 'front-tile':
      if (e && (e.ctrlKey || e.metaKey)) addFrontingKeepingRecord(el.dataset.id);
      else toggleFronting(el.dataset.id);
      break;
    case 'start-front': {
      var noteEl = document.getElementById('frontNote');
      toggleFronting(el.dataset.id, noteEl ? (noteEl.value || '').trim() : '');
      break;
    }
    case 'end-front':
      endFronting();
      persist();
      render();
      toast('已结束前台', 'ok');
      break;
    case 'del-log':
      confirmDeleteLog(el.dataset.id);
      break;
    case 'confirm-del-log':
      deleteLog(el.dataset.id);
      break;
    case 'export':
      doExport();
      break;
    case 'import':
      pickImportFile();
      break;
    case 'welcome-gist':
      openWelcomeGistImport();
      break;
    case 'welcome-gist-fetch': {
      var widEl = document.getElementById('welcomeGistId');
      doWelcomeGistFetch(el.dataset.id || (widEl ? widEl.value : ''));
      break;
    }
    case 'welcome-gist-list':
      doWelcomeGistList();
      break;
    case 'import-next':
      openImportStep2();
      break;
    case 'import-back':
      if (ui.import) openImportStep1(ui.import.bundle, ui.import.fileName, ui.import.mode);
      break;
    case 'import-confirm':
      applyImport(ui.import ? ui.import.mode : 'merge');
      break;
    case 'wipe':
      confirmWipe();
      break;
    case 'modal-close':
      closeModal();
      break;
    case 'modal-mask':
      if (e.target === el) closeModal();
      break;
    default:
      break;
  }
}

document.addEventListener('click', function (e) {
  var el = e.target.closest ? e.target.closest('[data-action]') : null;
  if (!el) return;
  handleAction(el.dataset.action, el, e);
});

document.addEventListener('change', function (e) {
  var t = e.target;
  if (!t) return;
  if (t.id === 'diaryAuthorFilter') {
    ui.diaryAuthor = t.value;
    refreshDiaryList();
    return;
  }
  if (t.id === 'todoMember') {
    ui.todoMemberId = t.value;
    return;
  }
  if (t.classList && t.classList.contains('todo-check')) {
    var todoId = t.getAttribute('data-todo-id');
    if (todoId) toggleTodo(todoId);
    return;
  }
  if (t.id === 'gistEncrypt') {
    ui.gistEncrypt = !!t.checked && hasAesGcm();
    saveGistEncPref(ui.gistEncrypt);
    return;
  }
  if (t.name === 'importMode' && ui.import) {
    ui.import.mode = t.value;
    var modes = modalRoot.querySelectorAll('.mode');
    Array.prototype.forEach.call(modes, function (label) {
      var input = label.querySelector('input');
      label.classList.toggle('active', !!(input && input.checked));
    });
    return;
  }
  if (t.id === 'mPronouns') {
    var customBox = document.getElementById('mPronounsCustom');
    if (customBox) customBox.style.display = t.value === 'custom' ? '' : 'none';
    if (t.value === 'custom') {
      var subInput = document.getElementById('mPronounSub');
      if (subInput) subInput.focus();
    }
    return;
  }
  if (t.id === 'mColor') {
    var swatchWrap = document.getElementById('swatches');
    if (!swatchWrap) return;
    Array.prototype.forEach.call(swatchWrap.querySelectorAll('.swatch'), function (s) {
      s.classList.toggle('active', s.dataset.color === t.value);
    });
  }
});

document.addEventListener('submit', function (e) {
  var t = e.target;
  if (!t) return;
  if (t.id === 'welcomeForm') {
    e.preventDefault();
    createSystem();
    return;
  }
  if (t.id === 'unlockForm') {
    e.preventDefault();
    unlockNow();
    return;
  }
  if (t.id === 'systemForm') {
    e.preventDefault();
    var input = document.getElementById('systemName');
    var v = (input && input.value || '').trim();
    if (!v) { toast('系统名称不能为空', 'warn'); if (input) input.focus(); return; }
    state.settings.systemName = v;
    persist();
    render();
    toast('已保存', 'ok');
    return;
  }
  if (t.id === 'gistTokenForm') {
    e.preventDefault();
    var tokEl = document.getElementById('gistToken');
    var tok = tokEl ? String(tokEl.value || '').trim() : '';
    if (!tok) {
      if (loadToken()) { toast('留空：保留已保存的 token', 'ok'); return; }
      toast('请输入 GitHub token', 'warn');
      return;
    }
    if (/\s/.test(tok) || tok.length < 20) {
      toast('token 格式看起来不正确（不应含空白，长度通常 ≥ 20）', 'warn');
      return;
    }
    var where = saveToken(tok);
    render();
    toast(where === 'cookie'
      ? 'Token 已保存在本机，可随时清除'
      : 'Token 已保存在本机，但当前打开方式可能记不住它，下次可能需要重新输入', where === 'cookie' ? 'ok' : 'warn');
    return;
  }
});

document.addEventListener('input', function (e) {
  var t = e.target;
  if (!t) return;
  if (t.id === 'composerInput') {
    ui.draft = t.value;
    t.style.height = 'auto';
    t.style.height = Math.min(t.scrollHeight, 140) + 'px';
    return;
  }
  if (t.id === 'diarySearch') {
    ui.diaryQuery = t.value;
    refreshDiaryList();
    return;
  }
  if (t.id === 'todoInput') {
    ui.todoText = t.value;
  }
});

document.addEventListener('keydown', function (e) {
  var t = e.target;
  if (e.key === 'Escape' && ui.modal) {
    closeModal();
    return;
  }
  if (t && t.id === 'dlgInput' && e.key === 'Enter') {
    if (e.isComposing) return;
    e.preventDefault();
    var okBtn = modalRoot.querySelector('[data-action="dlg-ok"]');
    if (okBtn) okBtn.click();
    return;
  }
  if (t && t.id === 'todoInput' && e.key === 'Enter') {
    if (e.isComposing) return;
    e.preventDefault();
    addTodo();
    return;
  }
  if (t && t.id === 'composerInput' && e.key === 'Enter' && !e.shiftKey) {
    if (e.isComposing) return;
    e.preventDefault();
    sendMessage();
  }
});

fileInput.addEventListener('change', handleImportFile);

// 计时刷新（前台时长）
setInterval(function () {
  var nodes = document.querySelectorAll('[data-live-since]');
  Array.prototype.forEach.call(nodes, function (el) {
    var since = Date.parse(el.getAttribute('data-live-since'));
    if (!isNaN(since)) el.textContent = durationText(Date.now() - since);
  });
}, 1000);

// 多标签页同步
window.addEventListener('storage', function (e) {
  if (e.key === AUTH_KEY) {
    auth = loadAuth();
    if (!auth) locked = false;
    render();
    return;
  }
  if (e.key !== STORE_KEY) return;
  if (!e.newValue) { state = null; closeModal(); render(); return; }
  try {
    var parsed = JSON.parse(e.newValue);
    if (parsed && isSupportedVersion(parsed.schemaVersion)) {
      if (parsed.schemaVersion < 2) parsed.diary = [];
      if (parsed.schemaVersion < 3) parsed.todos = [];
      parsed.schemaVersion = SCHEMA_VERSION;
      state = parsed;
      sanitizeState();
      render();
    }
  } catch (err) {}
});
