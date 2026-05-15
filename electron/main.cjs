const { app, BrowserWindow, Tray, globalShortcut, Menu, nativeImage, ipcMain, clipboard } = require('electron');
const path = require('path');

let mainWindow = null;
let tray = null;
let isQuitting = false;
let monitoringPaused = false;

// ========== 模块加载 ==========

const database = require('./database.cjs');
const imageStore = require('./image-store.cjs');
const monitor = require('./clipboard-monitor.cjs');
const autoLaunch = require('./auto-launch.cjs');

// ========== 窗口管理 ==========

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 380,
    height: 520,
    show: false,
    frame: false,
    resizable: true,
    minWidth: 320,
    minHeight: 360,
    skipTaskbar: true,
    alwaysOnTop: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));

  mainWindow.on('blur', () => {
    mainWindow.hide();
  });

  mainWindow.on('close', (e) => {
    if (!isQuitting) {
      e.preventDefault();
      mainWindow.hide();
    }
  });
}

// ========== 系统托盘 ==========

function createTrayIcon() {
  const size = 32;
  const buffer = Buffer.alloc(size * size * 4);
  const cx = size / 2;
  const cy = size / 2;
  const r = size / 2 - 1;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      const dx = x - cx;
      const dy = y - cy;
      const dist = Math.sqrt(dx * dx + dy * dy);

      if (dist <= r) {
        // 主体淡蓝色圆形
        buffer[i] = 91;       // R
        buffer[i + 1] = 155;  // G
        buffer[i + 2] = 213;  // B
        buffer[i + 3] = 255;  // A
      } else {
        // 透明
        buffer[i] = 0;
        buffer[i + 1] = 0;
        buffer[i + 2] = 0;
        buffer[i + 3] = 0;
      }
    }
  }

  return nativeImage.createFromBuffer(buffer, { width: size, height: size });
}

function createTray() {
  tray = new Tray(createTrayIcon());
  tray.setToolTip('ClipMemo - 剪贴板历史');
  updateTrayMenu();

  tray.on('click', () => {
    toggleWindow();
  });
}

function updateTrayMenu() {
  const contextMenu = Menu.buildFromTemplate([
    {
      label: '显示面板',
      click: () => showWindow(),
    },
    { type: 'separator' },
    {
      label: '暂停记录',
      type: 'checkbox',
      checked: monitoringPaused,
      click: (menuItem) => {
        monitoringPaused = menuItem.checked;
        if (monitoringPaused) {
          monitor.pause();
        } else {
          monitor.resume();
        }
        mainWindow.webContents.send('monitor:status', monitoringPaused);
      },
    },
    { type: 'separator' },
    {
      label: '退出',
      click: () => {
        isQuitting = true;
        app.quit();
      },
    },
  ]);
  tray.setContextMenu(contextMenu);
}

// ========== 窗口定位 ==========

function toggleWindow() {
  if (mainWindow.isVisible()) {
    mainWindow.hide();
  } else {
    showWindow();
  }
}

function showWindow() {
  const trayBounds = tray.getBounds();
  const windowBounds = mainWindow.getBounds();

  let x = Math.round(trayBounds.x + trayBounds.width / 2 - windowBounds.width / 2);
  let y = Math.round(trayBounds.y - windowBounds.height - 8);

  const { screen } = require('electron');
  const display = screen.getDisplayNearestPoint({ x: trayBounds.x, y: trayBounds.y });
  const workArea = display.workArea;

  if (x < workArea.x) x = workArea.x;
  if (x + windowBounds.width > workArea.x + workArea.width) {
    x = workArea.x + workArea.width - windowBounds.width;
  }
  if (y < workArea.y) {
    y = Math.round(trayBounds.y + trayBounds.height + 8);
  }

  mainWindow.setPosition(x, y);
  mainWindow.show();
  mainWindow.focus();
}

// ========== 新内容处理 ==========

function handleNewClip(clipData) {
  let savedId = null;

  if (clipData.type === 'text') {
    savedId = database.addClip('text', clipData.data, null, clipData.hash);
    mainWindow.webContents.send('clipboard:new-item', {
      id: savedId,
      type: 'text',
      content: clipData.data,
      hash: clipData.hash,
      created_at: new Date().toISOString(),
      is_pinned: 0,
    });
  } else if (clipData.type === 'image') {
    const { path: imagePath, hash } = imageStore.saveImage(clipData.data);
    savedId = database.addClip('image', null, imagePath, hash);
    mainWindow.webContents.send('clipboard:new-item', {
      id: savedId,
      type: 'image',
      image_path: imagePath,
      hash: hash,
      created_at: new Date().toISOString(),
      is_pinned: 0,
    });
  }

  // 清理检查（每新增一条检查一次）
  if (savedId) {
    runCleanup();
  }
}

function runCleanup() {
  const retentionDays = parseInt(database.getSetting('retention_days'), 10) || 3;
  const maxItems = parseInt(database.getSetting('max_items'), 10) || 500;

  const expiredCount = database.cleanupExpired(retentionDays);
  const excessCount = database.cleanupExcess(maxItems);

  if (expiredCount > 0 || excessCount > 0) {
    mainWindow.webContents.send('clipboard:refresh');
  }
}

// ========== IPC 通信 ==========

// 获取历史列表
ipcMain.handle('clips:list', (_event, { search, limit, offset } = {}) => {
  return database.getClips({ search, limit: limit || 100, offset: offset || 0 });
});

// 获取总数
ipcMain.handle('clips:count', () => {
  return database.getClipCount();
});

// 搜索
ipcMain.handle('clips:search', (_event, query) => {
  if (!query || query.trim().length === 0) {
    return database.getClips({ limit: 100 });
  }
  return database.searchClips(query);
});

// 切换置顶
ipcMain.handle('clips:toggle-pin', (_event, id) => {
  const newPin = database.togglePin(id);
  if (newPin !== null) {
    mainWindow.webContents.send('clips:updated');
  }
  return newPin;
});

// 删除
ipcMain.handle('clips:delete', (_event, id) => {
  const clip = database.deleteClip(id);
  if (clip && clip.image_path) {
    imageStore.deleteImage(clip.image_path);
  }
  if (clip) {
    mainWindow.webContents.send('clips:updated');
  }
  return !!clip;
});

// 复制到剪贴板
ipcMain.handle('clips:copy', (_event, id) => {
  const clip = database.getClipById(id);
  if (!clip) return false;

  if (clip.type === 'text') {
    clipboard.writeText(clip.content);
  } else if (clip.type === 'image' && clip.image_path) {
    const img = nativeImage.createFromPath(clip.image_path);
    clipboard.writeImage(img);
  }
  return true;
});

// 获取图片数据（用于 UI 显示）
ipcMain.handle('images:get', (_event, imagePath) => {
  const fs = require('fs');
  try {
    if (fs.existsSync(imagePath)) {
      const buffer = fs.readFileSync(imagePath);
      return `data:image/png;base64,${buffer.toString('base64')}`;
    }
  } catch (_) {}
  return null;
});

// 监控状态
ipcMain.handle('monitor:get-status', () => {
  return monitor.getPaused();
});

ipcMain.handle('monitor:toggle', () => {
  if (monitor.getPaused()) {
    monitor.resume();
  } else {
    monitor.pause();
  }
  monitoringPaused = monitor.getPaused();
  updateTrayMenu();
  return monitoringPaused;
});

// 设置
ipcMain.handle('settings:get', (_event, key) => {
  return database.getSetting(key);
});

ipcMain.handle('settings:set', (_event, key, value) => {
  database.setSetting(key, value);
  return true;
});

// 开机自启
ipcMain.handle('autolaunch:get', () => {
  return autoLaunch.isEnabled();
});

ipcMain.handle('autolaunch:toggle', () => {
  const enabled = autoLaunch.toggle();
  database.setSetting('auto_launch', String(enabled));
  return enabled;
});

// ========== 应用生命周期 ==========

app.whenReady().then(async () => {
  // 初始化数据库
  await database.init();

  // 创建窗口和托盘
  createWindow();
  createTray();

  // 全局快捷键
  globalShortcut.register('CommandOrControl+Shift+V', () => {
    toggleWindow();
  });

  // 启动剪贴板监控
  monitor.start(handleNewClip);

  // 启动时同步暂停状态
  const wasPaused = database.getSetting('monitoring_paused');
  if (wasPaused === 'true') {
    monitor.pause();
    monitoringPaused = true;
    updateTrayMenu();
  }

  // 启动时同步开机自启状态
  const autoLaunchSetting = database.getSetting('auto_launch');
  if (autoLaunchSetting === 'true' && !autoLaunch.isEnabled()) {
    autoLaunch.enable();
  } else if (autoLaunchSetting === 'false' && autoLaunch.isEnabled()) {
    autoLaunch.disable();
  }
});

app.on('will-quit', () => {
  globalShortcut.unregisterAll();
  monitor.stop();
  database.close();
});

app.on('window-all-closed', () => {
  // 不退出，保持在系统托盘
});
