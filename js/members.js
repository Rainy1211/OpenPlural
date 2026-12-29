'use strict';

/* ============================================================
 * 业务：成员
 * ========================================================== */
function pronounOptionsHtml(selected) {
  return PRONOUNS.map(function (p) {
    return '<option value="' + esc(p.kind) + '"' + (p.kind === selected ? ' selected' : '') + '>' + esc(p.label) + '</option>';
  }).join('');
}

function openMemberEditor(memberId) {
  var m = memberId ? memberById(memberId) : null;
  var color = m ? normColor(m.color) : PALETTE[state.members.length % PALETTE.length];
  var pr = normPronouns(m ? m.pronouns : null);
  var groupList = groupNames();
  var groupValue = m ? (m.group || '') : '';
  var swatches = PALETTE.map(function (c) {
    return '<button type="button" class="swatch ' + (c === color ? 'active' : '') + '" data-action="pick-color" data-color="' + c + '" style="background:' + c + '" aria-label="选择颜色 ' + c + '"></button>';
  }).join('');

  showModal({
    title: m ? '编辑成员' : '添加成员',
    body:
      '<form class="form" onsubmit="return false">' +
        '<label class="field"><span>名称 *</span><input type="text" id="mName" maxlength="30" value="' + esc(m ? m.name : '') + '" placeholder="例如：Aster"></label>' +
        '<div class="field"><span>主题色</span><div class="swatches" id="swatches">' + swatches +
          '<label class="swatch-custom" title="自定义颜色"><input type="color" id="mColor" value="' + esc(color) + '"><span>自定义</span></label>' +
        '</div></div>' +
        '<label class="field"><span>头像 URL（可选，留空则用主题色 + 名字首字）</span><input type="text" id="mAvatar" placeholder="https://…" value="' + esc(m ? m.avatar || '' : '') + '"></label>' +
        '<div class="grid two" style="gap:12px">' +
          '<label class="field"><span>代词</span><select id="mPronouns">' + pronounOptionsHtml(pr.kind) + '</select></label>' +
          '<label class="field"><span>分组（可选）</span><input type="text" id="mGroup" maxlength="40" list="mGroupList" placeholder="例如：核心 / 新人" value="' + esc(groupValue) + '">' +
            '<datalist id="mGroupList">' + groupList.map(function (g) {
              return '<option value="' + esc(g) + '"></option>';
            }).join('') + '</datalist></label>' +
        '</div>' +
        '<div class="grid two" id="mPronounsCustom" style="gap:12px;' + (pr.kind === 'custom' ? '' : 'display:none') + '">' +
          '<label class="field"><span>主格（如 xe）</span><input type="text" id="mPronounSub" maxlength="24" placeholder="he / she / they / xe…" value="' + esc(pr.subject) + '"></label>' +
          '<label class="field"><span>宾格（如 xem）</span><input type="text" id="mPronounObj" maxlength="24" placeholder="him / her / them / xem…" value="' + esc(pr.object) + '"></label>' +
        '</div>' +
        '<label class="field"><span>角色 / 备注</span><textarea id="mRole" rows="3" maxlength="500" placeholder="性格、职责、出现方式…">' + esc(m ? m.role || '' : '') + '</textarea></label>' +
      '</form>',
    footer:
      '<button class="btn" data-action="modal-close">取消</button>' +
      '<button class="btn btn-accent" data-action="save-member" data-id="' + (m ? esc(m.id) : '') + '">' + icon('check') + '保存</button>'
  });
}

function saveMember(id) {
  var nameEl = document.getElementById('mName');
  var colorEl = document.getElementById('mColor');
  var avatarEl = document.getElementById('mAvatar');
  var roleEl = document.getElementById('mRole');
  var name = (nameEl && nameEl.value || '').trim();
  if (!name) {
    toast('请填写成员名称', 'warn');
    if (nameEl) nameEl.focus();
    return;
  }
  var color = normColor(colorEl ? colorEl.value : PALETTE[0]);
  var avatar = (avatarEl ? avatarEl.value || '' : '').trim();
  var role = (roleEl ? roleEl.value || '' : '').trim();
  var pronounEl = document.getElementById('mPronouns');
  var subEl = document.getElementById('mPronounSub');
  var objEl = document.getElementById('mPronounObj');
  var groupEl = document.getElementById('mGroup');
  var pronounKind = pronounEl ? String(pronounEl.value || 'none') : 'none';
  if (PRONOUN_KINDS.indexOf(pronounKind) < 0) pronounKind = 'none';
  var pronouns = normPronouns({
    kind: pronounKind,
    subject: subEl ? String(subEl.value || '') : '',
    object: objEl ? String(objEl.value || '') : ''
  });
  if (pronouns.kind === 'custom' && !pronouns.subject && !pronouns.object) {
    toast('自定义代词请至少填写主格或宾格', 'warn');
    if (subEl) subEl.focus();
    return;
  }
  var group = normGroup(groupEl ? groupEl.value : '');

  if (id) {
    var m = memberById(id);
    if (!m) { closeModal(); return; }
    m.name = name;
    m.color = color;
    m.avatar = avatar;
    m.role = role;
    m.pronouns = pronouns;
    m.group = group;
    toast('已保存', 'ok');
  } else {
    var created = { id: uid(), name: name, color: color, avatar: avatar, role: role, pronouns: pronouns, group: group, createdAt: nowIso() };
    state.members.push(created);
    if (!ui.speakerId) ui.speakerId = created.id;
    toast('已添加成员', 'ok');
  }
  persist();
  closeModal();
  render();
}

function bindNameConfirm(expected, onOk) {
  var input = document.getElementById('confirmNameInput');
  var btn = document.getElementById('confirmNameBtn');
  if (!input || !btn) return;
  var sync = function () {
    btn.disabled = input.value.trim() !== expected;
  };
  input.addEventListener('input', sync);
  btn.addEventListener('click', function () {
    if (input.value.trim() !== expected) { sync(); return; }
    onOk();
  });
  sync();
  setTimeout(function () { input.focus(); }, 30);
}

function confirmDeleteMember(id) {
  var m = memberById(id);
  if (!m) return;
  var isFront = isFronting(m.id);
  showModal({
    title: '删除成员',
    body:
      '<p class="card-text">确定删除 <b>' + esc(m.name) + '</b>？</p>' +
      '<p class="card-text" style="margin-top:8px">该成员已产生的聊天记录与前台记录会保留，并显示为「已移除成员」。</p>' +
      (isFront ? '<div class="alert warn" style="margin-top:14px">' + icon('alert') + '<div>该成员正在前台，删除后会将其移出前台（若没有其他前台成员则结束后台）。</div></div>' : '') +
      '<label class="field" style="margin-top:14px"><span>输入成员名称「' + esc(m.name) + '」以确认</span>' +
        '<input type="text" id="confirmNameInput" maxlength="30" autocomplete="off" placeholder="' + esc(m.name) + '"></label>',
    footer:
      '<button class="btn" data-action="modal-close">取消</button>' +
      '<button class="btn btn-danger" id="confirmNameBtn" disabled>删除</button>'
  });
  bindNameConfirm(m.name, function () { deleteMember(id); });
}

function deleteMember(id) {
  var m = memberById(id);
  if (!m) return;
  if (isFronting(id)) dropFrontingMember(id);
  state.members = state.members.filter(function (x) { return x.id !== id; });
  if (ui.speakerId === id) ui.speakerId = null;
  sanitizeState();
  persist();
  closeModal();
  render();
  toast('已删除成员', 'ok');
}
