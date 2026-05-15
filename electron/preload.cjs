const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('clipmemo', {
  // 剪贴板列表
  getClips: (opts) => ipcRenderer.invoke('clips:list', opts),
  getCount: () => ipcRenderer.invoke('clips:count'),
  searchClips: (query) => ipcRenderer.invoke('clips:search', query),

  // 操作
  togglePin: (id) => ipcRenderer.invoke('clips:toggle-pin', id),
  deleteClip: (id) => ipcRenderer.invoke('clips:delete', id),
  copyClip: (id) => ipcRenderer.invoke('clips:copy', id),

  // 图片
  getImage: (path) => ipcRenderer.invoke('images:get', path),

  // 监控
  getMonitorStatus: () => ipcRenderer.invoke('monitor:get-status'),
  toggleMonitor: () => ipcRenderer.invoke('monitor:toggle'),

  // 设置
  getSetting: (key) => ipcRenderer.invoke('settings:get', key),
  setSetting: (key, value) => ipcRenderer.invoke('settings:set', key, value),

  // 开机自启
  getAutoLaunch: () => ipcRenderer.invoke('autolaunch:get'),
  toggleAutoLaunch: () => ipcRenderer.invoke('autolaunch:toggle'),

  // 监听事件
  onNewItem: (cb) => {
    ipcRenderer.on('clipboard:new-item', (_e, item) => cb(item));
  },
  onClipsUpdated: (cb) => {
    ipcRenderer.on('clips:updated', () => cb());
  },
  onRefresh: (cb) => {
    ipcRenderer.on('clipboard:refresh', () => cb());
  },
  onMonitorStatus: (cb) => {
    ipcRenderer.on('monitor:status', (_e, status) => cb(status));
  },
});
