# AI 组件聚合平台 — 设计文档

## 概述

一个纯 Web 应用平台，用户通过自然语言描述需求，LLM 自动生成 React 组件代码，经过 Codegen Pipeline 校验后，在仪表盘网格中以沙箱形式运行。组件之间通过事件总线互联互通，实现「学习规划」→「视频播放」等多组件智能联动。

---

## 1. 架构总览

四层架构：UI 层 → AI 层 → Codegen Pipeline 层 → Core 层

```
┌──────────────────────────────────────┐
│               UI 层                   │
│  ┌──────────┐ ┌──────┐ ┌──────────┐ │
│  │ 仪表盘   │ │ 设置  │ │ 组件管理 │ │
│  └──────────┘ └──────┘ └──────────┘ │
├──────────────────────────────────────┤
│               AI 层                   │
│  ┌──────────┐ ┌──────────────────┐   │
│  │ 模型路由器│ │ 上下文编排器     │   │
│  └──────────┘ └──────────────────┘   │
├──────────────────────────────────────┤
│          Codegen Pipeline 层          │
│  ┌────────┐ ┌────────┐ ┌──────────┐ │
│  │ Prompt │ │ 代码   │ │ 代码校验 │  │
│  │ 模板   │ │ 提取器 │ │ 沙箱适配 │  │
│  └────────┘ └────────┘ └──────────┘ │
├──────────────────────────────────────┤
│              Core 层                  │
│  ┌────────┐ ┌───────┐ ┌──────────┐  │
│  │ 事件总线│ │ 沙箱  │ │ 存储引擎 │  │
│  └────────┘ └───────┘ └──────────┘  │
│  ┌──────────┐ ┌─────────────────┐    │
│  │ 布局引擎 │ │ 组件注册/生命周期│    │
│  └──────────┘ └─────────────────┘    │
└──────────────────────────────────────┘
```

### 各模块职责

| 模块 | 层 | 职责 |
|------|----|------|
| Dashboard | UI | 网格布局展示，拖拽调整组件位置/大小 |
| Component Manager | UI | 组件创建、删除、搜索、分组 |
| Settings | UI | 模型配置、API Key、主题、存储选项 |
| Model Router | AI | 统一模型调用入口，根据用户配置路由到不同提供商 |
| Context Orchestrator | AI | 组装组件上下文（现有组件的能力、事件声明等），提供给 Prompt 模板 |
| Prompt Template | Pipeline | 根据组件类型组装 system/user prompt，注入事件总线 API 文档、沙箱能力说明 |
| Code Extractor | Pipeline | 从 LLM 原始输出中提取纯代码（处理 markdown 围栏、多文件、不完整代码） |
| Code Validator & Sandbox Adapter | Pipeline | 语法校验、import 白名单检查、注入沙箱通信 shim、打包为 Sandpack 文件结构 |
| Event Bus | Core | 轻量发布/订阅，命名空间隔离，通配符支持，调用追溯 |
| Sandbox | Core | 基于 Sandpack，注入事件总线和存储接口，隔离执行组件代码 |
| Storage Engine | Core | IndexedDB 封装，三层数据分离（组件定义/运行时数据/用户配置） |
| Layout Engine | Core | 基于 react-grid-layout，管理组件网格增删改移 |
| Registry | Core | 维护所有组件的元信息（ID、名称、事件声明、依赖关系） |

---

## 2. 事件总线

组件间互联的核心机制。沙箱内的组件通过注入的接口访问事件总线。

### 事件格式

```ts
// 发布
bus.emit("study:topic-selected", {
  topic: "线性代数",
  keywords: ["矩阵", "特征值"],
  timestamp: Date.now()
});

// 订阅
bus.on("study:topic-selected", (payload) => {
  // 视频组件收到事件后搜索相关视频
});
```

### 命名规范

`{领域}:{动作}` 格式，如 `study:topic-selected`、`video:playback-started`、`finance:bill-added`。

### 特性

| 特性 | 说明 |
|------|------|
| 命名空间隔离 | 每个组件只能看到自己订阅的事件类型 |
| 通配符订阅 | `study:*` 可订阅该领域下所有事件 |
| 调用追溯 | 每次事件传递记录到总线日志，用户可查看触发链 |
| 沙箱接口 | 组件只能调用 `bus.emit()` 和 `bus.on()`，无法访问总线内部 |

### 互联发现

创建新组件时，平台扫描已有组件发布的事件，自动建议可响应的订阅关系。

---

## 3. 组件生命周期 & 沙箱执行

```
用户输入需求
    ↓
[Prompt 组装] → [LLM 生成] → [代码提取 & 校验] → [组件注册]
    ↓
[沙箱实例化] → [布局引擎分配位置] → [组件运行]
    ↓
[用户删除] → [注销事件 + 清理沙箱 + 级联清除运行时数据]
```

### 沙箱注入的能力边界

| 可访问 | 不可访问 |
|--------|----------|
| `bus.emit(event, payload)` | 直接 DOM 操作 |
| `bus.on(event, handler)` | 外部网络 fetch() |
| `storage.set(key, value, mimeType?)` | 直接访问 localStorage/IndexedDB |
| `storage.get(key)` / `storage.getBlob(key)` | eval() / new Function() |
| React / 白名单组件库 | Node.js API |

### 失败处理

- 语法错误 → 自动回传 LLM 修正一次，仍失败则展示代码和错误位置
- 运行时错误 → Error Boundary 捕获，不影响其他组件
- 生成超时（10秒）→ 提示超时，允许重试

---

## 4. 数据存储

三层数据分离，基于 IndexedDB（Dexie.js 封装）。

### ComponentDefinition（组件定义）

| 字段 | 类型 | 说明 |
|------|------|------|
| id | string (uuid) | 唯一标识 |
| name | string | 组件名称 |
| description | string | 用户输入的需求描述 |
| code | string | React JSX/TSX 源代码 |
| declaredEvents | string[] | 声明发布的事件名 |
| subscribedEvents | string[] | 订阅的外部事件名 |
| position | {x, y, w, h} | 网格布局坐标和尺寸 |
| enabled | boolean | 启用状态 |
| createdAt | Date | 创建时间 |
| updatedAt | Date | 最后更新时间 |

### ComponentRuntimeData（组件运行时数据）

| 字段 | 类型 | 说明 |
|------|------|------|
| id | string (uuid) | 唯一标识 |
| componentId | string | 所属组件 ID |
| key | string | 键名 |
| value | any 或 Blob | 值（JSON 或二进制） |
| mimeType | string | 数据类型标记 |
| createdAt | Date | 创建时间 |
| updatedAt | Date | 最后更新时间 |

### UserConfig（用户配置）

| 字段 | 类型 | 说明 |
|------|------|------|
| activeModel | string | 当前使用的模型 |
| modelKeys | Record<string, string> | 各提供商的 API Key |
| theme | 'light' | 'dark' | 主题 |
| language | string | 语言偏好 |
| layout | {cols, gap} | 网格布局参数 |

### 删除级联规则

组件定义被删除 → 该组件的所有运行时数据级联清除 → 事件订阅全部注销。

---

## 5. Codegen Pipeline

LLM 输出到可运行组件之间的处理管道。

### 执行流程

```
LLM 原始输出
    ↓
[代码提取] → 正则 + AST 提取纯 JSX/TSX 代码
    ↓
[语法校验] → @babel/parser 校验 → 失败 → [LLM 二次修正]（最多一次）
    ↓ 通过
[导入白名单检查] → 拦截 fs、child_process 等危险 import
    ↓
[沙箱适配] → 注入事件总线 shim + storage shim → 打包 Sandpack 文件结构
    ↓
交付 Sandbox 运行
```

### 各环节技术选型

| 环节 | 技术 | 说明 |
|------|------|------|
| 代码提取 | 自定义解析器 | 处理 markdown 围栏、多文件输出、注释包裹 |
| 语法校验 | @babel/parser + @babel/traverse | 校验 JSX 语法，不执行代码 |
| 导入检查 | 自定义规则引擎 | 仅允许 react、react-dom 和白名单组件库 |
| 沙箱适配 | 模板引擎 | 包装为 Sandpack files |
| 错误修复 | LLM 二次修正 | 错误信息 + 原始代码回传，单次自动修复 |

---

## 6. 技术选型

| 维度 | 选择 | 理由 |
|------|------|------|
| 框架 | Next.js 14 (App Router) | React 生态，API Routes 可做模型代理 |
| 语言 | TypeScript | 强类型保障事件、存储、组件定义的接口安全 |
| 样式 | Tailwind CSS + shadcn/ui | 快速 UI，暗色模式内置 |
| 网格布局 | react-grid-layout | 拖拽调整，成熟稳定 |
| 沙箱 | Sandpack | 浏览器端运行 React 代码，iframe 隔离 |
| 本地存储 | Dexie.js | IndexedDB 封装，支持 Blob |
| 状态管理 | Zustand | 轻量跨层状态传递 |
| 大模型 SDK | Vercel AI SDK | 统一接口，内置流式 |
| 测试 | Vitest + Playwright | 单元 + E2E |

---

## 7. MVP 功能清单

### P0（MVP 必须完成）

| # | 功能 | 验收标准 |
|---|------|---------|
| 1 | 仪表盘网格界面 | 空画布，可看到组件布局区域 |
| 2 | 创建组件 | 输入自然语言 → LLM 生成 → Pipeline 校验 → 组件出现在网格中 |
| 3 | 组件卡片渲染 | 组件在 Sandpack 沙箱中正常显示和交互 |
| 4 | 拖拽布局 | 拖拽移动位置、调整大小，刷新后保留 |
| 5 | 事件总线互联 | 组件 A emit → 组件 B 收到并响应 |
| 6 | 组件删除 | 删除 → 清理沙箱、注销事件、清除数据 |
| 7 | 模型配置 | 可填入至少一个模型提供商的 API Key |
| 8 | 持久化 | 关闭再打开，组件和布局完全恢复 |

### P1（紧随其后）

| # | 功能 |
|---|------|
| 9 | 多模型切换（至少两个提供商） |
| 10 | 事件日志面板 |
| 11 | 互联发现提示 |
| 12 | 暗色模式 |

### 明确排除

- 用户账号 & 云端同步
- 组件市场/分享
- 多页面/多仪表盘
- 移动端适配
- 离线 AI

---

## 8. 错误处理

| 场景 | 处理 |
|------|------|
| LLM API 失败 | 提示「模型暂时不可用」，可切换模型或重试 |
| 生成代码语法错误 | Pipeline 自动回传 LLM 修正一次，仍失败展示代码 + 错误位置 |
| 沙箱运行时错误 | Error Boundary 捕获，仅影响该组件 |
| 存储空间不足 | 接近 IndexedDB 配额时提示清理或导出 |
| 事件回调异常 | 不中断其他订阅者，错误记录到日志 |
| 网络断开 | 已生成组件正常运行，仅在调用 LLM 时提示离线 |
