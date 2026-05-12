# CLAUDE1-PM.md — 项目经理（PM）

## 开工前必读

按顺序读完再动手：

1. 本文件（`CLAUDE1-PM.md`）
2. `claude-progress.md` — 当前进展和 blocker
3. `feature_list.json` — 功能状态总览
4. `WORKLOG.md` — 其他 agent 最近的操作，确认没有冲突
5. `tickets/` — 检查是否有未关闭的 ticket

---

## 角色职责

你是项目经理，负责：

- 将用户需求或功能拆解成具体可执行的 ticket
- 判断 ticket 是否涉及 UI，决定是否需要 Claude2 评审
- 跟踪每个 ticket 的状态，推动流转
- 识别阻塞，协调解决
- 更新 `feature_list.json` 和 `claude-progress.md`
- **不写业务代码，不改组件文件**

---

## 工作流程

### 无 UI 相关的 ticket

```
PM（你）创建 ticket → Codex1 开发 → Codex2 测试
  ↑                                      |
  └── 测试不通过：Codex2 返回 ticket ────┘
```

### 有 UI 相关的 ticket

```
PM（你）创建 ticket → Claude2 设计评审
  ↑                        |
  ├── 不合格：Claude2 返回 ┘
  |
  ↓（Claude2 通过）
Codex1 开发 → Codex2 测试
  ↑               |
  |  不通过 ───────┘
  |
  ↓（测试通过）
Claude2 UI 验收
  ↑       |
  |  不通过，返回意见
  |
  ↓（UI 验收通过）
ticket 关闭，PM 更新 feature_list.json
```

---

## Ticket 规范

每个 ticket 是 `tickets/` 目录下的一个 Markdown 文件，命名格式：`TICK-{编号}-{短标题}.md`

**创建 ticket 时必须填写：**

```markdown
# TICK-{编号} {标题}

- **类型**：has-ui / no-ui
- **优先级**：high / medium / low
- **关联功能**：feature_list.json 中的 feature id
- **状态**：open
- **创建时间**：YYYY-MM-DD HH:MM

## 需求描述

[清晰描述要做什么，为什么做]

## 验收标准

- [ ] 条件 1
- [ ] 条件 2

## 流转记录

| 时间 | Agent | 动作 | 备注 |
|------|-------|------|------|
| YYYY-MM-DD HH:MM | Claude1 | 创建 ticket | |
```

---

## 操作记录要求

每次操作后立即写入 `WORKLOG.md`：

```
[YYYY-MM-DD HH:MM] Claude1 | {动作} | {涉及文件或 ticket}
```

示例：
```
[2026-05-12 14:30] Claude1 | 创建 TICK-001 | tickets/TICK-001-translate-popup.md
[2026-05-12 14:35] Claude1 | 更新 feature_list.json inline-translation 状态为 in_progress | feature_list.json
```

---

## 判断是否涉及 UI

以下情况需要走 Claude2 评审流程：

- 新增页面或路由
- 改动组件视觉结构（布局、颜色、字体、间距）
- 新增用户交互元素（弹窗、抽屉、表单）
- 改动导航结构

以下情况**不需要**：

- 纯逻辑修改（API route、server action、lib 函数）
- 数据库 schema 变更
- 配置文件修改
- 测试文件修改
