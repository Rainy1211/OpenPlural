'use strict';

/* ============================================================
 * 业务：笔记
 * ========================================================== */
function diaryById(id) {
  for (var i = 0; i < state.diary.length; i++) if (state.diary[i].id === id) return state.diary[i];
  return null;
}

function openDiaryEditor(id) {
  var d = id ? diaryById(id) : null;
  if (id && !d) return;
  var members = state.members.slice().sort(function (a, b) { return Date.parse(a.createdAt) - Date.parse(b.createdAt); });
  if (!d && !members.length) {
    toast('请先添加成员，笔记需要署名', 'warn');
    return;
  }
  var authorId = d ? d.authorId : '';
  if (!d) {
    var fm = frontingMember();
    if (fm) {
      authorId = fm.id;
    } else {
      var sp = currentSpeaker();
      authorId = sp ? sp.id : (members[0] ? members[0].id : '');
    }
  }
  var removedAuthor = !!d && !memberById(authorId);
  var opts = '';
  if (removedAuthor) {
    opts += '<option value="' + esc(authorId) + '" selected>已移除成员（保留原署名）</option>';
  }
  opts += members.map(function (m) {
    return '<option value="' + esc(m.id) + '"' + (m.id === authorId ? ' selected' : '') + '>' + esc(m.name) + '</option>';
  }).join('');

  showModal({
    title: d ? '编辑笔记' : '写笔记',
    body:
      '<form class="form" onsubmit="return false">' +
        '<div class="grid two" style="gap:12px">' +
          '<label class="field"><span>日期 *</span><input type="date" id="dDate" value="' + esc(d ? d.date : todayYmd()) + '"></label>' +
          '<label class="field"><span>署名成员 *</span><select id="dAuthor">' + opts + '</select></label>' +
        '</div>' +
        '<label class="field"><span>标题（可选）</span><input type="text" id="dTitle" maxlength="80" value="' + esc(d ? d.title || '' : '') + '" placeholder="给这篇笔记起个标题"></label>' +
        '<label class="field"><span>正文 *</span><textarea id="dContent" rows="9" maxlength="20000" placeholder="今天…">' + esc(d ? d.content || '' : '') + '</textarea></label>' +
      '</form>',
    footer:
      '<button class="btn" data-action="modal-close">取消</button>' +
      '<button class="btn btn-accent" data-action="save-diary" data-id="' + (d ? esc(d.id) : '') + '">' + icon('check') + '保存</button>'
  });
}

function saveDiary(id) {
  var dateEl = document.getElementById('dDate');
  var authorEl = document.getElementById('dAuthor');
  var titleEl = document.getElementById('dTitle');
  var contentEl = document.getElementById('dContent');
  var date = dateEl ? String(dateEl.value || '').trim() : '';
  var authorId = authorEl ? String(authorEl.value || '') : '';
  var title = titleEl ? String(titleEl.value || '').trim().slice(0, 80) : '';
  var content = contentEl ? String(contentEl.value || '').trim().slice(0, 20000) : '';
  if (!isYmd(date)) { toast('请选择有效日期', 'warn'); if (dateEl) dateEl.focus(); return; }
  if (!authorId) { toast('请选择署名成员', 'warn'); if (authorEl) authorEl.focus(); return; }
  if (!content) { toast('请填写笔记正文', 'warn'); if (contentEl) contentEl.focus(); return; }
  if (id) {
    var d = diaryById(id);
    if (!d) { closeModal(); return; }
    d.date = date;
    d.authorId = authorId;
    d.title = title;
    d.content = content;
    d.updatedAt = nowIso();
    toast('已保存笔记', 'ok');
  } else {
    var now = nowIso();
    state.diary.push({
      id: uid(),
      authorId: authorId,
      date: date,
      title: title,
      content: content,
      createdAt: now,
      updatedAt: now
    });
    toast('已添加笔记', 'ok');
  }
  persist();
  closeModal();
  render();
}

function confirmDeleteDiary(id) {
  var d = diaryById(id);
  if (!d) return;
  var expected = d.date;
  var preview = String(d.content || '');
  if (preview.length > 220) preview = preview.slice(0, 220) + '…';
  showModal({
    title: '删除笔记',
    body:
      '<p class="card-text">确定删除 <b>' + esc(d.title ? d.title : d.date) + '</b> 这篇笔记？删除后无法恢复。</p>' +
      '<div class="quote" style="margin-top:12px">' + esc(preview) + '</div>' +
      '<label class="field" style="margin-top:14px"><span>输入日期「' + esc(expected) + '」以确认</span>' +
        '<input type="text" id="confirmNameInput" maxlength="20" autocomplete="off" placeholder="' + esc(expected) + '"></label>',
    footer:
      '<button class="btn" data-action="modal-close">取消</button>' +
      '<button class="btn btn-danger" id="confirmNameBtn" disabled>删除</button>'
  });
  bindNameConfirm(expected, function () { deleteDiary(id); });
}

function deleteDiary(id) {
  state.diary = state.diary.filter(function (x) { return x.id !== id; });
  persist();
  closeModal();
  render();
  toast('已删除笔记', 'ok');
}
