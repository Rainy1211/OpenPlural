'use strict';

/* ============================================================
 * 全局状态
 * ========================================================== */
var state = null;
var auth = null;
var locked = false;
var ui = {
  view: 'chat',
  speakerId: null,
  draft: '',
  modal: null,
  dialog: null,
  focusComposer: false,
  pendingScroll: false,
  import: null,
  diaryAuthor: '',
  diaryQuery: '',
  todoText: '',
  todoMemberId: '',
  toolsTab: 'notes',
  sidebarOpen: false,
  gistList: null,
  gistBusy: false,
  gistEncrypt: false,
  gistPass: ''
};

var appEl = document.getElementById('app');
var modalRoot = document.getElementById('modalRoot');
var toastRoot = document.getElementById('toastRoot');
var fileInput = document.getElementById('importFile');
