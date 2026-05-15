# 执行计划

## 总览

项目分 5 个阶段推进，每个阶段聚焦一个清晰的目标，完成并验证后再进入下一阶段。

---

## 阶段 1 — 项目脚手架搭建

**目标**：跑通 Electron + React + TypeScript 基础架构

**任务**：
- [ ] 初始化 npm 项目，安装 Electron、React、TypeScript、Vite 依赖
- [ ] 配置 tsconfig.json
- [ ] 配置 Vite（渲染进程）
- [ ] 编写 electron/main.ts 入口（创建窗口、系统托盘）
- [ ] 编写 src/main.tsx React 入口
- [ ] 编写 src/App.tsx 基础组件
- [ ] 配置 electron-builder（Windows 打包）
- [ ] 验证：npm run dev 能启动窗口、系统托盘有图标

**产出文件**：
- package.json, tsconfig.json, vite.config.ts
- electron/main.ts
- src/main.tsx, src/App.tsx
- src/styles/global.css

---

## 阶段 2 — 剪贴板监控与数据存储

**目标**：捕获剪贴板内容并存入 SQLite

**任务**：
- [ ] 实现 SQLite 数据库初始化与表创建（electron/database.ts）
- [ ] 实现剪贴板轮询监控（electron/clipboard-monitor.ts）
- [ ] 实现图片存储管理（electron/image-store.ts）
- [ ] 实现 IPC 通信桥接
- [ ] 定义共享类型（shared/types.ts）
- [ ] 验证：复制文字和图片，确认数据写入数据库

**产出文件**：
- electron/database.ts
- electron/clipboard-monitor.ts
- electron/image-store.ts
- shared/types.ts

---

## 阶段 3 — 主界面开发

**目标**：实现历史面板的所有 UI 和交互

**任务**：
- [ ] 实现 CardList 组件（时间降序排列，虚拟滚动预留）
- [ ] 实现 ClipCard 组件（文字卡片 + 图片卡片）
- [ ] 实现 SearchBar 组件（实时搜索）
- [ ] 实现 ImageViewer 组件（大图查看）
- [ ] 实现置顶功能（UI + IPC）
- [ ] 实现删除功能（UI + 确认 + IPC）
- [ ] 实现一键复制功能
- [ ] 实现空状态展示
- [ ] 应用设计规范中的所有样式
- [ ] 验证：完整走通 复制→查看→搜索→置顶→删除 流程

**产出文件**：
- src/components/CardList.tsx
- src/components/ClipCard.tsx
- src/components/SearchBar.tsx
- src/components/ImageViewer.tsx
- src/hooks/useClipboard.ts
- src/hooks/useSearch.ts
- src/styles/global.css（完善）

---

## 阶段 4 — 高级功能

**目标**：系统集成和设置功能

**任务**：
- [ ] 实现全局快捷键（Ctrl+Shift+V 呼出面板）
- [ ] 实现面板失焦自动隐藏
- [ ] 实现开机自启动管理（electron/auto-launch.ts）
- [ ] 实现过期清理机制（按天 + 按数量）
- [ ] 实现暂停/恢复监控开关
- [ ] 实现设置面板 UI（SettingsPanel.tsx）
- [ ] 托盘右键菜单（暂停/恢复、显示面板、退出）
- [ ] 验证：快捷键、自启、过期清理、暂停开关全部可用

**产出文件**：
- electron/auto-launch.ts
- src/components/SettingsPanel.tsx

---

## 阶段 5 — 打包与测试

**目标**：生成可用的 Windows 安装包

**任务**：
- [ ] 配置 electron-builder 打包参数
- [ ] 设置应用图标
- [ ] 端到端流程测试
- [ ] 边界情况测试（空状态、大量数据、超大图片）
- [ ] 修复发现的问题
- [ ] 生成 Windows 安装包（.exe）
- [ ] 写 README.md（安装和使用说明）

**产出**：
- release/ClipMemo-Setup-1.0.0.exe
- README.md

---

## 开发规范

- 每个阶段开始前，检查是否已完成上一阶段
- 每个阶段完成后，更新开发日志
- 遇到阻塞立即记录到开发日志
- 代码风格：简洁优先，不过度设计
