'use strict';

/* ============================================================
 * 渲染：欢迎
 * ========================================================== */
function welcomeHtml() {
  return '<div class="welcome"><div class="welcome-card">' +
      '<div class="brand-lg">' + icon('layers') + '<span>OpenPlural</span></div>' +
      '<p class="welcome-lead">本地优先的多体（Tulpa）记录工具。成员、聊天、前台记录与笔记全部保存在这台设备的浏览器里，离线可用；需要时可导出 JSON，或备份到自己的 GitHub Gist。</p>' +
      '<form id="welcomeForm" class="form">' +
        '<label class="field"><span>系统名称</span><input type="text" id="wSystem" maxlength="40" value="OpenPlural" placeholder="给你的系统起个名字"></label>' +
        '<label class="field"><span>第一位成员（可选，稍后也可以添加）</span><input type="text" id="wMember" maxlength="30" placeholder="例如：Aster"></label>' +
        '<label class="field"><span>主密码（可选，设置后每次打开需解锁）</span>' +
          '<input type="password" id="wPass" maxlength="64" autocomplete="new-password" placeholder="留空则暂不设置"></label>' +
        '<button class="btn btn-accent btn-block" type="submit">' + icon('check') + '创建系统</button>' +
      '</form>' +
      '<div class="welcome-or"><span>或</span></div>' +
      '<button class="btn btn-block" data-action="import">' + icon('upload') + '从 JSON 备份导入</button>' +
      '<button class="btn btn-block" data-action="welcome-gist" style="margin-top:9px">' + icon('cloud') + '从 GitHub 导入</button>' +
      '<ul class="welcome-points">' +
        '<li>' + icon('chat') + '多成员聊天，点占位头像即可切换发言身份</li>' +
        '<li>' + icon('zap') + '记录前台切换，自动生成时间线</li>' +
        '<li>' + icon('book') + '按成员署名的笔记，支持筛选与搜索</li>' +
        '<li>' + icon('download') + '整包 JSON 导出与导入（schemaVersion ' + SCHEMA_VERSION + '，兼容 v1 / v2）</li>' +
        '<li>' + icon('cloud') + 'GitHub Gist 手动备份与恢复，支持 AES-GCM 可选加密</li>' +
        '<li>' + icon('lock') + '主密码锁屏，密码只以加盐哈希存在本机</li>' +
      '</ul>' +
    '</div></div>';
}

/* ============================================================
 * 渲染：解锁页
 * ========================================================== */
function lockHtml(errorText) {
  return '<div class="welcome"><div class="welcome-card lock-card">' +
      '<div class="lock-badge">' + icon('lock') + '</div>' +
      '<div class="lock-title">已锁定</div>' +
      '<div class="lock-sub">' + (state ? esc(state.settings.systemName) : 'OpenPlural') + '</div>' +
      '<form id="unlockForm" class="form">' +
        '<label class="field"><span>主密码</span>' +
          '<input type="password" id="unlockPass" maxlength="64" autocomplete="current-password" placeholder="输入主密码"></label>' +
        '<div class="lock-error" role="alert"></div>' +
        '<button class="btn btn-accent btn-block" type="submit">' + icon('key') + '解锁</button>' +
      '</form>' +
      '<p class="lock-foot">密码哈希保存在本浏览器中（' + (auth ? esc(auth.algo) + ' · ' + auth.iter + ' 次迭代' : '') + '）。' +
        'OpenPlural 不加密本地数据，忘记主密码只能通过浏览器清除本站数据后重新开始。</p>' +
    '</div></div>';
}
