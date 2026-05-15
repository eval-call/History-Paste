# 技术规范

## 技术栈

| 层级 | 技术 | 版本 | 说明 |
|------|------|------|------|
| 框架 | Electron | ^30.x | 桌面应用壳 |
| 前端 | React | ^18.x | UI 渲染 |
| 语言 | TypeScript | ^5.x | 类型安全 |
| 构建 | Vite | ^5.x | 快速开发构建 |
| 数据 | better-sqlite3 | ^11.x | 本地数据库 |
| 打包 | electron-builder | ^24.x | Windows 安装包 |
| UI组件 | 无框架，手写 CSS | — | 保持轻量简洁 |

## 项目架构

```
aidome-one/
├── electron/                  # Electron 主进程
│   ├── main.ts                # 入口：窗口管理、托盘、快捷键
│   ├── clipboard-monitor.ts   # 剪贴板轮询监控
│   ├── database.ts            # SQLite 数据库操作
│   ├── image-store.ts         # 图片文件存储管理
│   └── auto-launch.ts         # 开机自启管理
├── src/                       # React 渲染进程
│   ├── App.tsx                # 根组件
│   ├── components/
│   │   ├── CardList.tsx       # 卡片列表
│   │   ├── ClipCard.tsx       # 单条记录卡片
│   │   ├── SearchBar.tsx      # 搜索框
│   │   ├── SettingsPanel.tsx  # 设置面板
│   │   └── ImageViewer.tsx    # 图片大图查看
│   ├── hooks/
│   │   ├── useClipboard.ts    # 剪贴板数据 hook
│   │   └── useSearch.ts       # 搜索 hook
│   ├── styles/
│   │   └── global.css         # 全局样式
│   └── main.tsx               # React 入口
├── shared/                    # 主进程/渲染进程共享
│   └── types.ts               # 类型定义
├── docs/                      # 项目文档
├── 开发日志/                   # 开发日志
└── package.json
```

## 数据存储方案

### SQLite 数据库

数据库文件：`%APPDATA%/ClipMemo/clipboard.db`

#### clips 表

| 字段 | 类型 | 说明 |
|------|------|------|
| id | INTEGER PK | 自增主键 |
| type | TEXT | 'text' 或 'image' |
| content | TEXT | 文字内容（type=text时） |
| image_path | TEXT | 图片文件路径（type=image时） |
| image_thumbnail | TEXT | 缩略图路径（type=image时） |
| created_at | TEXT | 复制时间 ISO8601 |
| is_pinned | INTEGER | 0/1 是否置顶 |
| source_app | TEXT | 复制来源应用名（可为空） |

#### settings 表

| 字段 | 类型 | 说明 |
|------|------|------|
| key | TEXT PK | 设置键 |
| value | TEXT | 设置值 |

默认设置：
- `retention_days`: `3`
- `max_items`: `500`
- `auto_launch`: `true`
- `monitoring_paused`: `false`

### 图片存储

- 目录：`%APPDATA%/ClipMemo/images/`
- 原图命名：`{id}_{timestamp}.png`
- 缩略图命名：`{id}_{timestamp}_thumb.png`
- 缩略图尺寸：200x200 以内

## 剪贴板监控方案

使用轮询方式，每 500ms 读取一次系统剪贴板：

1. 获取当前剪贴板内容
2. 与上次记录的内容哈希比较
3. 若不同，识别类型（文字/图片）
4. 写入数据库，存储图片文件
5. 通过 IPC 通知渲染进程更新列表

不使用原生剪贴板事件（不同 Windows 版本兼容性不稳定），轮询是最可靠的方式。

## IPC 通信

主进程与渲染进程通过 Electron IPC 通信：

| 通道 | 方向 | 说明 |
|------|------|------|
| `clipboard:new-item` | main → renderer | 推送新记录 |
| `clipboard:get-list` | renderer → main | 获取历史列表 |
| `clipboard:search` | renderer → main | 搜索 |
| `clipboard:pin` | renderer → main | 置顶/取消置顶 |
| `clipboard:delete` | renderer → main | 删除记录 |
| `clipboard:copy` | renderer → main | 复制到剪贴板 |
| `settings:get` / `settings:set` | 双向 | 读写设置 |
| `monitor:toggle` | renderer → main | 暂停/恢复监控 |

## 构建与打包

- 开发模式：`npm run dev`（Vite + Electron 并行启动）
- 生产构建：`npm run build`
- Windows 打包：`npm run package:win` → 生成 `.exe` 安装程序
- 输出目录：`release/`
