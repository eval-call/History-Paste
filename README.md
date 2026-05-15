# ClipMemo

Windows 历史剪贴板管理器 — 自动记录文字和图片复制内容，支持搜索、置顶、删除，可按设定天数自动清理过期记录。

## 功能

- **自动记录** — 后台监控剪贴板，自动捕获文字和图片（PNG/JPG/BMP/GIF）
- **历史查看** — 卡片式展示，按时间降序排列，文字预览 + 图片缩略图
- **搜索过滤** — 对文字内容实时模糊搜索
- **置顶功能** — 重要内容置顶，不受过期清理影响
- **存储管理** — 可设 1/3/5 天过期清理，上限 500 条，单图不超过 10MB
- **隐私保护** — 一键暂停记录，防止敏感内容被记录
- **系统集成** — 系统托盘常驻、全局快捷键 `Ctrl+Shift+V` 呼出面板、开机自启

## 技术栈

| 层级 | 技术 |
|------|------|
| 桌面框架 | Electron |
| 前端 | React + TypeScript |
| 构建 | Vite |
| 数据库 | SQLite (sql.js) |
| 打包 | electron-builder |
| 样式 | 手写 CSS（无 UI 框架） |

## 快速开始

```bash
# 安装依赖
npm install

# 开发模式运行
npm run dev

# 打包 Windows 安装程序
npm run package:win
```

## 目录结构

```
aidome-one/
├── electron/           # Electron 主进程
│   ├── main.cjs        # 窗口管理、托盘、快捷键
│   ├── database.cjs    # SQLite 数据库操作
│   ├── clipboard-monitor.cjs  # 剪贴板轮询监控
│   ├── image-store.cjs # 图片文件存储
│   ├── preload.cjs     # 预加载脚本
│   └── auto-launch.cjs # 开机自启
├── src/                # React 渲染进程
│   ├── App.tsx         # 根组件
│   ├── components/     # UI 组件
│   ├── styles/         # 全局样式
│   └── main.tsx        # 入口
├── docs/               # 项目规范文档
└── 开发日志/            # 开发日志
```

## 系统要求

- Windows 10 及以上
- 支持高 DPI 显示

## AI 生成声明

本项目代码由 AI（Claude Code）辅助生成。使用者请注意：AI 生成代码的版权归属在各国法律下尚无明确界定，可能存在潜在风险。若用于商业用途，建议自行评估法律风险或咨询专业人士。

## License

MIT
