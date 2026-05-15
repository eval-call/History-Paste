# CLAUDE.md — ClipMemo 项目指引

## 项目简介

ClipMemo 是一款 Windows 历史剪贴板管理工具。自动记录文字和图片复制内容，支持搜索、置顶、删除，可按设定天数自动清理过期记录。

- **技术栈**：Electron + React + TypeScript + SQLite (better-sqlite3)
- **构建工具**：Vite + electron-builder
- **运行平台**：Windows 10+

---

## 标准文档路径

所有开发规范文档在 `docs/` 目录下，每次开发前务必阅读：

| 文档 | 路径 | 用途 |
|------|------|------|
| 开发需求 | [docs/requirements.md](docs/requirements.md) | 功能需求 + 非功能需求 + 已确认决策 |
| 技术规范 | [docs/tech-spec.md](docs/tech-spec.md) | 技术栈、架构、数据库表结构、IPC 通信 |
| 设计规范 | [docs/design-spec.md](docs/design-spec.md) | 色彩、布局、交互、动画、字体 |
| 执行计划 | [docs/execution-plan.md](docs/execution-plan.md) | 分 5 阶段执行，每阶段任务清单 |

---

## 工作规范

### 每次开发前
1. 阅读 [docs/execution-plan.md](docs/execution-plan.md)，确认当前阶段和任务
2. 阅读相关规范文档（改 UI 看 design-spec，改数据看 tech-spec）
3. 明确本次要完成的具体任务，写入 TodoWrite 列表

### 开发过程中
1. 先规划再编码，复杂任务先写计划文件
2. 保持代码简洁，不过度设计，不加不需要的抽象
3. 一个阶段完成后再进入下一阶段，不要跳步
4. 改动涉及多个文件时，先列出受影响文件清单

### 每次开发结束后
1. 更新 `开发日志/YYYY-MM-DD.md`，记录：
   - 今日完成的事项
   - 新的待办事项
   - 遇到的问题或阻塞
2. 如果执行计划有变更，同步更新 docs/execution-plan.md

---

## 开发日志规范

- 位置：[开发日志/](开发日志/)
- 命名格式：`YYYY-MM-DD.md`
- 模板：[开发日志/template.md](开发日志/template.md)
- 每条记录简洁明了，用项目列表
- 阻塞问题要写清楚原因和可能的解决方案

---

## 目录结构速查

```
aidome-one/
├── CLAUDE.md                  ← 本文件
├── docs/                      ← 项目标准文档
│   ├── requirements.md
│   ├── tech-spec.md
│   ├── design-spec.md
│   └── execution-plan.md
├── 开发日志/                   ← 每日开发记录
├── electron/                  ← Electron 主进程（阶段1创建）
├── src/                       ← React 渲染进程（阶段1创建）
├── shared/                    ← 共享类型定义
└── package.json
```

---

## 关键决策备忘

- 系统托盘方式运行
- 全局快捷键 `Ctrl+Shift+V`
- 默认开机自启
- 隐私开关：暂停记录
- 存储上限：时间（1/3/5天）+ 数量（500条）
- 图片上限：单张 10MB
