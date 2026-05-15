const { clipboard, nativeImage } = require('electron');
const crypto = require('crypto');

let pollingInterval = null;
let lastHash = null;
let isPaused = false;
let onNewClip = null; // 回调函数

const POLL_INTERVAL = 500; // 毫秒
const MAX_IMAGE_SIZE = 10 * 1024 * 1024; // 10MB

// ========== 哈希计算 ==========

function hashContent(type, data) {
  const input = type === 'text' ? data : data.slice(0, 4096).toString('base64');
  return crypto.createHash('md5').update(type + ':' + input).digest('hex');
}

// ========== 剪贴板读取 ==========

function readClipboard() {
  // 检查图片
  const image = clipboard.readImage();
  if (!image.isEmpty()) {
    const pngBuffer = image.toPNG();
    const sizeMB = pngBuffer.length / (1024 * 1024);

    if (sizeMB > 10) {
      return { type: 'image', data: null, error: `图片过大 (${sizeMB.toFixed(1)}MB > 10MB)` };
    }

    return { type: 'image', data: pngBuffer, hash: hashContent('image', pngBuffer) };
  }

  // 检查文字
  const text = clipboard.readText();
  if (text && text.trim().length > 0) {
    return { type: 'text', data: text, hash: hashContent('text', text) };
  }

  return null;
}

// ========== 轮询循环 ==========

function poll() {
  if (isPaused) return;

  try {
    const result = readClipboard();
    if (!result) return;

    // 去重：与上一次记录的哈希比较
    if (lastHash === result.hash) return;
    lastHash = result.hash;

    if (result.error) {
      // 图片过大，通知但不记录
      if (onNewClip) {
        onNewClip({ type: 'error', message: result.error });
      }
      return;
    }

    // 通知外部处理（存储 + 推送）
    if (onNewClip) {
      onNewClip(result);
    }
  } catch (_) {
    // 剪贴板读取失败，忽略
  }
}

// ========== 控制 ==========

function start(callback) {
  onNewClip = callback;
  // 记录当前剪贴板内容哈希，避免启动时重复记录
  const current = readClipboard();
  if (current) {
    lastHash = current.hash;
  }

  pollingInterval = setInterval(poll, POLL_INTERVAL);
}

function stop() {
  if (pollingInterval) {
    clearInterval(pollingInterval);
    pollingInterval = null;
  }
  onNewClip = null;
}

function pause() {
  isPaused = true;
}

function resume() {
  isPaused = false;
  // 暂停期间剪贴板可能变了，重置哈希
  const current = readClipboard();
  if (current) {
    lastHash = current.hash;
  }
}

function getPaused() {
  return isPaused;
}

module.exports = {
  start,
  stop,
  pause,
  resume,
  getPaused,
  readClipboard,
  hashContent,
};
