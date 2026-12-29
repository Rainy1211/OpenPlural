'use strict';

/* ============================================================
 * 通用 UI：toast / modal
 * ========================================================== */
function toast(msg, kind) {
  var el = document.createElement('div');
  el.className = 'toast ' + (kind || '');
  el.textContent = msg;
  toastRoot.appendChild(el);
  setTimeout(function () {
    el.style.transition = 'opacity .2s,transform .2s';
    el.style.opacity = '0';
    el.style.transform = 'translateY(6px)';
    setTimeout(function () { el.remove(); }, 220);
  }, 3400);
}

function showModal(cfg) {
  ui.modal = cfg;
  modalRoot.innerHTML =
    '<div class="modal-mask" data-action="modal-mask">' +
      '<div class="modal" role="dialog" aria-modal="true" aria-label="' + esc(cfg.title) + '">' +
        '<header><h3>' + esc(cfg.title) + '</h3>' +
          '<button class="icon-btn" data-action="modal-close" aria-label="关闭">' + icon('close') + '</button>' +
        '</header>' +
        '<div class="modal-body">' + cfg.body + '</div>' +
        (cfg.footer ? '<footer>' + cfg.footer + '</footer>' : '') +
      '</div>' +
    '</div>';
  var focusTarget = modalRoot.querySelector('input[type=text], input[type=url], input[type=password], textarea');
  if (focusTarget) {
    setTimeout(function () {
      focusTarget.focus();
      if (focusTarget.setSelectionRange && focusTarget.value) {
        var n = focusTarget.value.length;
        focusTarget.setSelectionRange(n, n);
      }
    }, 30);
  }
}
function closeModal() {
  if (ui.dialog) {
    var d = ui.dialog;
    ui.dialog = null;
    d.resolve(d.kind === 'prompt' ? null : false);
  }
  ui.modal = null;
  modalRoot.innerHTML = '';
}
function showAlert(title, text, extraHtml, tone) {
  showModal({
    title: title,
    body: '<div class="alert ' + (tone || 'warn') + '">' + icon('alert') + '<div>' + esc(text) + '</div></div>' + (extraHtml || ''),
    footer: '<button class="btn btn-primary" data-action="modal-close">知道了</button>'
  });
}

function confirmDialog(title, message, okLabel, tone) {
  return new Promise(function (resolve) {
    showModal({
      title: title,
      body: '<p class="card-text">' + esc(message) + '</p>',
      footer: '<button class="btn" data-action="dlg-cancel">取消</button>' +
        '<button class="btn ' + (tone === 'danger' ? 'btn-danger' : 'btn-accent') + '" data-action="dlg-ok">' + esc(okLabel || '确认') + '</button>'
    });
    ui.dialog = { kind: 'confirm', resolve: resolve };
  });
}

function promptDialog(title, hint) {
  return new Promise(function (resolve) {
    showModal({
      title: title,
      body: '<p class="card-text">' + esc(hint) + '</p>' +
        '<label class="field" style="margin-top:12px"><span>主密码</span>' +
        '<input type="password" id="dlgInput" maxlength="200" autocomplete="off"></label>',
      footer: '<button class="btn" data-action="dlg-cancel">取消</button>' +
        '<button class="btn btn-accent" data-action="dlg-ok">确定</button>'
    });
    ui.dialog = { kind: 'prompt', resolve: resolve };
  });
}
