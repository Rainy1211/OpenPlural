'use strict';

/* ============================================================
 * 渲染主入口
 * ========================================================== */
function render() {
  var prevView = document.getElementById('viewContent');
  var prevScroll = prevView ? prevView.scrollTop : 0;
  var prevLog = document.getElementById('chatLog');
  var prevLogScroll = prevLog ? prevLog.scrollTop : 0;

  if (locked && auth) {
    appEl.innerHTML = lockHtml();
    focusLockInput();
    return;
  }
  if (!state) {
    appEl.innerHTML = welcomeHtml();
    return;
  }
  appEl.innerHTML = shellHtml();

  var log = document.getElementById('chatLog');
  if (log) log.scrollTop = ui.pendingScroll ? log.scrollHeight : prevLogScroll;
  if (!ui.pendingScroll) {
    var view = document.getElementById('viewContent');
    if (view) view.scrollTop = prevScroll;
  }
  ui.pendingScroll = false;

  if (ui.focusComposer) {
    var ta = document.getElementById('composerInput');
    if (ta) {
      ta.focus();
      var v = ta.value;
      try { ta.setSelectionRange(v.length, v.length); } catch (e) {}
    }
    ui.focusComposer = false;
  }
  var box = document.getElementById('composerInput');
  if (box) {
    box.style.height = 'auto';
    box.style.height = Math.min(box.scrollHeight, 140) + 'px';
  }
}
