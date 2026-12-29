'use strict';

/* ============================================================
 * 锁定与解锁
 * ========================================================== */
function focusLockInput() {
  var el = document.getElementById('unlockPass');
  if (el) el.focus();
}

function setLockError(msg) {
  var box = document.querySelector('.lock-error');
  if (box) box.textContent = msg || '';
}

function lockNow() {
  if (!auth) return;
  locked = true;
  ui.draft = '';
  closeModal();
  render();
  toast('已锁定', 'ok');
}

async function unlockNow() {
  var el = document.getElementById('unlockPass');
  var pw = el ? el.value : '';
  if (!pw) { setLockError('请输入主密码'); if (el) el.focus(); return; }
  var btn = document.querySelector('#unlockForm button[type=submit]');
  if (btn) btn.disabled = true;
  try {
    var ok = await verifyPassword(pw);
    if (!ok) {
      setLockError('主密码不正确');
      if (el) { el.value = ''; el.focus(); }
      if (btn) btn.disabled = false;
      return;
    }
    locked = false;
    render();
    toast('已解锁', 'ok');
  } catch (err) {
    setLockError('校验失败：' + (err && err.message ? err.message : '未知错误'));
    if (btn) btn.disabled = false;
  }
}

function openSetPassword() {
  showModal({
    title: auth ? '设置主密码' : '开启主密码',
    body:
      '<p class="card-text">设置后，每次打开页面以及手动锁定后都需要输入主密码解锁。密码只以加盐哈希形式保存在本浏览器。</p>' +
      '<form class="form" id="pwForm" style="margin-top:14px">' +
        '<label class="field"><span>主密码（至少 6 位）</span><input type="password" id="pwNew" maxlength="64" autocomplete="new-password"></label>' +
        '<label class="field"><span>再次输入</span><input type="password" id="pwNew2" maxlength="64" autocomplete="new-password"></label>' +
      '</form>' +
      '<p class="hint">注意：主密码只控制界面访问，不加密 localStorage 里的内容。</p>',
    footer:
      '<button class="btn" data-action="modal-close">取消</button>' +
      '<button class="btn btn-accent" data-action="save-password-new">' + icon('key') + '确认设置</button>'
  });
}

async function saveNewPassword() {
  var a = document.getElementById('pwNew');
  var b = document.getElementById('pwNew2');
  var p1 = a ? a.value : '';
  var p2 = b ? b.value : '';
  if (p1.length < 6) { toast('主密码至少 6 位', 'warn'); if (a) a.focus(); return; }
  if (p1 !== p2) { toast('两次输入不一致', 'warn'); if (b) { b.value = ''; b.focus(); } return; }
  try {
    auth = await createAuthRecord(p1);
    saveAuth(auth);
    locked = false;
    closeModal();
    render();
    toast('主密码已设置', 'ok');
  } catch (err) {
    toast('设置失败：' + (err && err.message ? err.message : '未知错误'), 'error');
  }
}

function openChangePassword() {
  showModal({
    title: '修改主密码',
    body:
      '<form class="form" id="pwChangeForm">' +
        '<label class="field"><span>当前主密码</span><input type="password" id="pwOld" maxlength="64" autocomplete="current-password"></label>' +
        '<label class="field"><span>新主密码（至少 6 位）</span><input type="password" id="pwNew" maxlength="64" autocomplete="new-password"></label>' +
        '<label class="field"><span>再次输入新主密码</span><input type="password" id="pwNew2" maxlength="64" autocomplete="new-password"></label>' +
      '</form>',
    footer:
      '<button class="btn" data-action="modal-close">取消</button>' +
      '<button class="btn btn-accent" data-action="save-password-change">' + icon('check') + '确认修改</button>'
  });
}

async function changePassword() {
  var oldEl = document.getElementById('pwOld');
  var a = document.getElementById('pwNew');
  var b = document.getElementById('pwNew2');
  var pOld = oldEl ? oldEl.value : '';
  var p1 = a ? a.value : '';
  var p2 = b ? b.value : '';
  if (!pOld) { toast('请输入当前主密码', 'warn'); if (oldEl) oldEl.focus(); return; }
  if (p1.length < 6) { toast('新主密码至少 6 位', 'warn'); if (a) a.focus(); return; }
  if (p1 !== p2) { toast('两次输入不一致', 'warn'); if (b) { b.value = ''; b.focus(); } return; }
  try {
    var ok = await verifyPassword(pOld);
    if (!ok) { toast('当前主密码不正确', 'error'); if (oldEl) { oldEl.value = ''; oldEl.focus(); } return; }
    var rec = await createAuthRecord(p1);
    if (auth && auth.createdAt) rec.createdAt = auth.createdAt;
    auth = rec;
    saveAuth(auth);
    closeModal();
    render();
    toast('主密码已修改', 'ok');
  } catch (err) {
    toast('修改失败：' + (err && err.message ? err.message : '未知错误'), 'error');
  }
}

function confirmDisablePassword() {
  showModal({
    title: '关闭主密码',
    body: '<div class="alert warn">' + icon('alert') + '<div>关闭后将不再需要解锁，任何人打开这个页面都能直接看到全部内容。</div></div>',
    footer:
      '<button class="btn" data-action="modal-close">取消</button>' +
      '<button class="btn btn-danger" data-action="disable-password">确认关闭</button>'
  });
}

function disablePassword() {
  clearAuth();
  auth = null;
  locked = false;
  closeModal();
  render();
  toast('已关闭主密码', 'ok');
}
