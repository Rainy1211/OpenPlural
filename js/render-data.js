'use strict';

/* ============================================================
 * 渲染：设置
 * ========================================================== */
function viewData() {
  return '<div class="page">' +
      '<div class="page-head"><div><h2>设置</h2><p class="page-sub">全部内容只保存在这台设备的浏览器里；除了你主动触发的 Gist 备份，不会上传到任何服务器。</p></div></div>' +
      '<div class="grid two">' +
        '<div class="card">' +
          '<h3 class="card-title">系统</h3>' +
          '<form id="systemForm" class="form">' +
            '<label class="field"><span>系统名称</span><input type="text" id="systemName" maxlength="40" value="' + esc(state.settings.systemName) + '"></label>' +
            '<button class="btn btn-primary" type="submit">' + icon('check') + '保存</button>' +
          '</form>' +
        '</div>' +
        '<div class="card">' +
          '<h3 class="card-title">概览</h3>' +
          '<dl class="stats">' +
            '<div><dt>成员</dt><dd>' + state.members.length + '</dd></div>' +
            '<div><dt>消息</dt><dd>' + state.messages.length + '</dd></div>' +
            '<div><dt>前台记录</dt><dd>' + state.frontingLogs.length + '</dd></div>' +
            '<div><dt>笔记</dt><dd>' + state.diary.length + '</dd></div>' +
            '<div><dt>待办</dt><dd>' + state.todos.length + '</dd></div>' +
            '<div><dt>占用</dt><dd>' + esc(storageSizeText()) + '</dd></div>' +
          '</dl>' +
        '</div>' +
      '</div>' +
      '<div class="card">' +
        '<h3 class="card-title">主密码</h3>' +
        (auth
          ? '<p class="card-text">已开启主密码。打开页面与手动锁定后需解锁。</p>' +
            '<p class="hint">主密码只用于控制访问，本机保存的内容不会被加密。</p>' +
            '<div class="row">' +
              '<button class="btn btn-accent" data-action="change-password">' + icon('key') + '修改主密码</button>' +
              '<button class="btn" data-action="lock">' + icon('lock') + '立即锁定</button>' +
              '<button class="btn btn-danger" data-action="confirm-disable-password">关闭主密码</button>' +
            '</div>'
          : '<p class="card-text">尚未设置主密码。设置后，每次打开页面及手动锁定后都需要输入密码解锁。</p>' +
            '<p class="hint">密码只在本机校验，不会以明文保存，也不会离开这台设备。</p>' +
            '<div class="row"><button class="btn btn-accent" data-action="set-password">' + icon('lock') + '开启主密码</button></div>') +
      '</div>' +
      '<div class="card">' +
        '<h3 class="card-title">导出</h3>' +
        '<p class="card-text">导出为单个 JSON 文件，包含成员、聊天记录、前台记录、笔记与待办。导出前会自动检查数据完整性，检查不通过则不会生成文件。</p>' +
        '<div class="row"><button class="btn btn-accent" data-action="export">' + icon('download') + '导出 JSON</button>' +
        '<span class="muted" id="exportStatus" style="font-size:12.5px">校验状态：待校验</span></div>' +
      '</div>' +
      '<div class="card">' +
        '<h3 class="card-title">导入</h3>' +
        '<p class="card-text">支持「合并」与「覆盖」两种方式。导入前会检查备份文件并要求二次确认；旧版本备份同样可以导入（早期备份里没有的内容视为空），文件不兼容时会给出提示并中止导入。</p>' +
        '<div class="row"><button class="btn" data-action="import">' + icon('upload') + '选择 JSON 文件…</button></div>' +
      '</div>' +
      gistCardHtml() +
      '<div class="card danger-card">' +
        '<h3 class="card-title">危险操作</h3>' +
        '<p class="card-text">清空会删除这台设备上的全部 OpenPlural 数据且无法撤销，同时清除本机保存的 GitHub token 与 Gist 绑定。建议先导出备份。</p>' +
        '<div class="row"><button class="btn btn-danger" data-action="wipe">' + icon('trash') + '清空所有数据</button></div>' +
      '</div>' +
      aboutCardHtml() +
    '</div>';
}

/* ---------- 关于 ---------- */
function aboutCardHtml() {
  var authors = APP_AUTHORS.map(function (a, i) {
    var link = '<a class="about-link" href="' + esc(a.url) + '" target="_blank" rel="noopener noreferrer">' + esc(a.name) + '</a>';
    return (i ? '<span class="about-sep">&amp;</span>' : '') + link;
  }).join('');
  return '<div class="card about-card">' +
      '<div class="about-head">' +
        '<div class="brand-mark about-mark">' + icon('layers') + '</div>' +
        '<div>' +
          '<div class="about-name">OpenPlural</div>' +
          '<div class="about-tag">本地优先的多体（Tulpa / Plural）记录工具</div>' +
        '</div>' +
      '</div>' +
      '<dl class="about-meta">' +
        '<div><dt>作者</dt><dd>' + authors + '</dd></div>' +
        '<div><dt>仓库</dt><dd><a class="about-link" href="' + esc(APP_REPO_URL) + '" target="_blank" rel="noopener noreferrer">' + esc(APP_REPO_URL.replace(/^https:\/\//, '')) + '</a></dd></div>' +
        '<div><dt>许可</dt><dd>MIT License · 开源，可自由使用、修改与分发</dd></div>' +
        '<div><dt>数据</dt><dd>全部内容只保存在本机浏览器</dd></div>' +
      '</dl>' +
      '<p class="hint">页面不加载任何第三方脚本、字体或追踪代码；只有你手动触发 Gist 备份时才会访问 GitHub。</p>' +
    '</div>';
}

function gistCardHtml() {
  var enc = hasAesGcm();
  var tokenSrc = tokenSource();
  var meta = loadGistMeta();
  var disabled = ui.gistBusy ? ' disabled' : '';
  var tokenState = tokenSrc
    ? '已保存在本机'
    : '未设置';
  return '<div class="card" id="gistCard">' +
      '<h3 class="card-title">Gist 备份（GitHub，手动触发）</h3>' +
      '<p class="card-text">把当前整包数据备份到你自己账号下的 <b>secret gist</b>。需要 GitHub Personal Access Token（推荐 fine-grained，仅授予 <b>Gists: Read and write</b>；classic token 仅勾选 <b>gist</b>）。不做后台自动同步，每次都由你手动触发。</p>' +
      '<div class="alert warn" style="margin-top:12px">' + icon('alert') + '<div><b>安全提示：</b>secret gist 只是不会被公开搜索或列在你的主页上，<b>不是绝对保险箱</b>——任何拿到链接或 token 的人都能读取内容。token 只保存在本机，不会写进导出文件，可随时清除。</div></div>' +
      (enc ? '' :
        '<div class="alert warn">' + icon('alert') + '<div>当前打开方式不支持加密备份（例如直接双击打开本地文件）。备份仍然可用，但上传内容不会被加密。若需要加密，请通过 http(s) 地址访问本页面。</div></div>') +
      '<form id="gistTokenForm" class="form" style="margin-top:12px">' +
        '<label class="field"><span>GitHub Token（保存后不回显）</span>' +
          '<input type="password" id="gistToken" maxlength="255" autocomplete="off" spellcheck="false" placeholder="' +
            (tokenSrc ? '已保存，留空表示不修改' : 'ghp_… 或 github_pat_…') + '"></label>' +
        '<div class="row">' +
          '<button class="btn btn-primary" type="submit">' + icon('key') + '保存 Token</button>' +
          '<button class="btn btn-ghost" type="button" data-action="gist-clear-token">清除 Token</button>' +
          '<span class="muted" id="gistTokenState" style="font-size:12.5px">状态：' + esc(tokenState) + '</span>' +
        '</div>' +
      '</form>' +
      (enc
        ? '<label class="mode" style="margin-top:12px">' +
            '<input type="checkbox" id="gistEncrypt"' + (ui.gistEncrypt ? ' checked' : '') + '>' +
            '<div><b>用主密码加密备份（可选）</b><span>每次上传或恢复时在弹窗里输入主密码，密码不会被保存；恢复加密备份时必须输入同一个主密码。</span></div>' +
          '</label>'
        : '') +
      '<div class="row">' +
        '<button class="btn btn-accent" data-action="gist-push"' + disabled + '>' + icon('upload') + (meta ? '更新备份' : '上传备份') + '</button>' +
        '<button class="btn" data-action="gist-sync"' + disabled + '>' + icon('refresh') + '同步（拉取并回传）</button>' +
        '<button class="btn" data-action="gist-list"' + disabled + '>' + icon('cloud') + '列出我的备份</button>' +
        (meta ? '<button class="btn btn-ghost" data-action="gist-unlink">解除绑定</button>' : '') +
      '</div>' +
      '<div class="row">' +
        '<input type="text" id="gistIdInput" style="flex:1;min-width:200px" maxlength="200" placeholder="输入 Gist ID 或 https://gist.github.com/… 链接">' +
        '<button class="btn" data-action="gist-restore-id"' + disabled + '>' + icon('download') + '从 Gist ID 恢复</button>' +
      '</div>' +
      gistStatusHtml() +
      '<div id="gistListBox">' + gistListHtml() + '</div>' +
    '</div>';
}

function gistStatusHtml() {
  var meta = loadGistMeta();
  if (!meta) return '<p class="hint" style="margin-top:12px">尚未绑定 Gist：点击「上传备份」会创建一个新的 secret gist。</p>';
  var changed = dataSignature() !== meta.signature;
  var counts = currentCounts();
  var prev = (meta.counts && typeof meta.counts.total === 'number') ? meta.counts.total : 0;
  var diff = counts.total - prev;
  var statusText = changed ? '有未备份更改（' + (diff > 0 ? '+' + diff : String(diff)) + ' 条）' : '已备份';
  if (changed && diff === 0) statusText = '内容有改动，尚未备份';
  return '<dl class="stats" style="margin-top:12px">' +
      '<div><dt>Gist ID</dt><dd style="font-size:12px;word-break:break-all">' + esc(maskGistId(meta.gistId)) + '</dd></div>' +
      '<div><dt>最近备份</dt><dd style="font-size:12px">' + esc(fmtDateTime(meta.savedAt)) + '</dd></div>' +
      '<div><dt>状态</dt><dd style="font-size:12px">' + esc(statusText) + '</dd></div>' +
      '<div><dt>备份方式</dt><dd style="font-size:12px">' + (meta.encrypted ? '主密码加密' : '未加密') + '</dd></div>' +
      '<div><dt>可见性</dt><dd style="font-size:12px">' + (meta.isPublic ? '公开（public，任何人可见）' : 'secret（不公开搜索）') + '</dd></div>' +
    '</dl>';
}

function gistListHtml() {
  if (!ui.gistList) return '';
  if (!ui.gistList.length) {
    return '<p class="hint" style="margin-top:12px">没有找到包含 OpenPlural 备份文件的 gist。</p>';
  }
  return '<div class="gist-list">' + ui.gistList.map(function (g) {
    var desc = g.description ? ' · ' + esc(String(g.description).slice(0, 80)) : '';
    return '<div class="gist-row">' +
        '<div class="gist-row-main">' +
          '<div class="gist-row-name">' + esc(g.filename || maskGistId(g.id)) + (g.isPublic ? ' <span class="tag tag-live">公开</span>' : '') + '</div>' +
          '<div class="gist-row-meta">' + esc(maskGistId(g.id)) + ' · 更新于 ' + esc(fmtDateTime(g.updatedAt)) + desc + '</div>' +
        '</div>' +
        '<button class="btn btn-sm" data-action="gist-restore" data-id="' + esc(g.id) + '">' + icon('download') + '恢复</button>' +
      '</div>';
  }).join('') + '</div>';
}
