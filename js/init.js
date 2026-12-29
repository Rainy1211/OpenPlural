'use strict';

/* ============================================================
 * 启动
 * ========================================================== */
auth = loadAuth();
locked = !!auth;
ui.gistEncrypt = loadGistEncPref() && hasAesGcm();
loadState();
if (state && state.members.length && !ui.speakerId) {
  ui.speakerId = state.fronting.memberId || state.members[0].id;
}
ui.pendingScroll = !!state;
render();
