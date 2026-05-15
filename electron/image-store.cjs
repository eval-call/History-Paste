const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const { app } = require('electron');

// ========== 路径 ==========

function getImageDir() {
  const dir = path.join(app.getPath('userData'), 'images');
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  return dir;
}

// ========== 图片操作 ==========

function saveImage(buffer) {
  const hash = crypto.createHash('md5').update(buffer).digest('hex');
  const filename = `${hash}.png`;
  const filepath = path.join(getImageDir(), filename);

  // 如果已存在不重复存储
  if (!fs.existsSync(filepath)) {
    fs.writeFileSync(filepath, buffer);
  }

  return { path: filepath, hash };
}

function deleteImage(imagePath) {
  if (!imagePath) return;
  try {
    if (fs.existsSync(imagePath)) {
      fs.unlinkSync(imagePath);
    }
  } catch (_) {
    // 忽略删除失败
  }
}

function getImageSize(imagePath) {
  if (!imagePath || !fs.existsSync(imagePath)) return 0;
  return fs.statSync(imagePath).size;
}

function cleanupOrphanedImages(validPaths) {
  const dir = getImageDir();
  const files = fs.readdirSync(dir);
  const validSet = new Set(validPaths.filter(Boolean).map((p) => path.basename(p)));

  for (const file of files) {
    if (!validSet.has(file)) {
      try {
        fs.unlinkSync(path.join(dir, file));
      } catch (_) {
        // 忽略
      }
    }
  }
}

module.exports = {
  saveImage,
  deleteImage,
  getImageSize,
  cleanupOrphanedImages,
  getImageDir,
};
