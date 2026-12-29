'use strict';

/* ============================================================
 * 常量
 * ========================================================== */
var STORE_KEY = 'openplural.data.v1';
var BACKUP_KEY = 'openplural.data.v1.corrupt';
var AUTH_KEY = 'openplural.auth.v1';
var GIST_META_KEY = 'openplural.gist.v1';
var GIST_ENC_KEY = 'openplural.gist.enc.v1';
var GIST_TOKEN_COOKIE = 'openplural_gist_token';
var GIST_TOKEN_FALLBACK_KEY = 'openplural.gist.token.v1';
var GIST_TOKEN_MAX_AGE = 30 * 24 * 3600;
var SCHEMA_VERSION = 4;
var APP_ID = 'OpenPlural';
var PALETTE = ['#4998e3', '#4f7fd6', '#6f6ad6', '#8b6bd9', '#3a8fbf', '#3f9e94', '#4f9d6b', '#64748b'];
/* 代词预设：kind -> 显示文本；custom 用成员自填的 subject / object */
var PRONOUNS = [
  { kind: 'none', label: '（不指定）' },
  { kind: 'hehim', label: 'he/him' },
  { kind: 'sheher', label: 'she/her' },
  { kind: 'theythem', label: 'they/them' },
  { kind: 'custom', label: '自定义…' }
];
var NAV = [
  { key: 'chat', label: '聊天', icon: 'chat' },
  { key: 'members', label: '成员', icon: 'users' },
  { key: 'fronting', label: '前台', icon: 'zap' },
  { key: 'tools', label: '工具', icon: 'book' },
  { key: 'data', label: '设置', icon: 'sliders' }
];
var TITLES = { chat: '聊天', members: '成员', fronting: '前台', tools: '工具', data: '设置' };
var TOOL_TABS = [
  { key: 'notes', label: '笔记和日记', icon: 'book' },
  { key: 'todos', label: '待办', icon: 'list' }
];

/* 「关于」卡片用：作者与仓库链接 */
var APP_REPO_URL = 'https://github.com/Rainy1211/OpenPlural';
var APP_AUTHORS = [
  { name: 'JohnChiao75', url: 'https://github.com/JohnChiao75' },
  { name: 'Rainy1211', url: 'https://github.com/Rainy1211' }
];

var ICONS = {
  layers: '<circle cx="9" cy="12" r="5.2"/><circle cx="15" cy="12" r="5.2"/>',
  chat: '<path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8z"/>',
  users: '<path d="M16 20v-1.6a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4V20"/><circle cx="9" cy="7" r="3.6"/><path d="M22 20v-1.6a4 4 0 0 0-3-3.9"/><path d="M16.5 3.4a4 4 0 0 1 0 7.2"/>',
  zap: '<path d="M13 2.5 3.5 13.5H11l-1 8L20 10.5h-7l1-8z"/>',
  sliders: '<path d="M4 21v-6M4 11V3M12 21v-9M12 8V3M20 21v-4M20 13V3"/><path d="M1.5 15h5M9.5 8h5M17.5 17h5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  edit: '<path d="M12 20h9"/><path d="M16.6 3.4a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4 12.6-12.6z"/>',
  trash: '<path d="M3 6h18"/><path d="M8 6V4.5A1.5 1.5 0 0 1 9.5 3h5A1.5 1.5 0 0 1 16 4.5V6"/><path d="M18.5 6 17.5 20a2 2 0 0 1-2 1.9h-7A2 2 0 0 1 6.5 20L5.5 6"/><path d="M10 11v6M14 11v6"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M7 10l5 5 5-5"/><path d="M12 15V3"/>',
  upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M17 8l-5-5-5 5"/><path d="M12 3v12"/>',
  send: '<path d="M21.5 2.5 11 13"/><path d="M21.5 2.5 15 21.5l-4-8.5-8.5-4 19-6.5z"/>',
  close: '<path d="M18 6 6 18M6 6l12 12"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  stop: '<circle cx="12" cy="12" r="9"/><path d="M9 9h6v6H9z"/>',
  shield: '<path d="M12 2.5 4.5 5.5v6c0 5 3.2 8.6 7.5 10 4.3-1.4 7.5-5 7.5-10v-6L12 2.5z"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5.2l3.4 1.9"/>',
  alert: '<path d="M12 3 2.5 20h19L12 3z"/><path d="M12 9v5M12 17h.01"/>',
  merge: '<path d="M7 3v6a4 4 0 0 0 4 4h6"/><path d="M17 21v-6a4 4 0 0 0-4-4H7"/><path d="M6 1 3 4l3 3M18 20l3-3-3-3"/>',
  lock: '<rect x="4.5" y="10.5" width="15" height="10" rx="2.4"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/>',
  key: '<circle cx="7.5" cy="15.5" r="3.6"/><path d="M10.2 12.8 20 3M16.8 6.2l2.4 2.4M14.2 8.8l2.1 2.1"/>',
  book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v14.5H6.5A2.5 2.5 0 0 0 4 20V5.5z"/><path d="M4 20a2.5 2.5 0 0 1 2.5-2.5H20V21H6.5A2.5 2.5 0 0 1 4 20z"/>',
  refresh: '<path d="M21 3v6h-6"/><path d="M3 12a9 9 0 0 1 15.3-6.4L21 9"/><path d="M3 21v-6h6"/><path d="M21 12a9 9 0 0 1-15.3 6.4L3 15"/>',
  cloud: '<path d="M18 19a4 4 0 0 0 .7-7.9A6.5 6.5 0 0 0 6 9.4 4.5 4.5 0 0 0 6.5 19H18z"/>',
  list: '<path d="M8.5 6h12.5M8.5 12h12.5M8.5 18h12.5"/><path d="M3.5 6h.01M3.5 12h.01M3.5 18h.01"/>',
  menu: '<path d="M3.5 6.5h17M3.5 12h17M3.5 17.5h17"/>'
};
