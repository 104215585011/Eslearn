# AGENTS.md — EsLearn 多 Agent 协作入口

> 读完本文件后，立即读你对应的角色文件，再做任何事。

---

## 两个对话窗口的角色分工

本项目由两个对话窗口协作：

### Claude 窗口（本窗口）
同时承担两个角色，根据当前 ticket 状态切换：

| 角色 | 何时切换到这个角色 | 读哪个文件 |
|------|-------------------|-----------|
| **Claude1 — PM** | 需要拆需求、创建 ticket、跟踪进度 | `CLAUDE1-PM.md` |
| **Claude2 — UI 总监** | ticket 状态为 `ui-pending` 或 `ui-review` | `CLAUDE2-UI.md` |

### Codex 窗口（另一个对话框）
同时承担两个角色，根据当前 ticket 状态切换：

| 角色 | 何时切换到这个角色 | 读哪个文件 |
|------|-------------------|-----------|
| **Codex1 — 开发** | ticket 状态为 `dev-ready` 或 `dev-revision` | `CODEX1-DEV.md` |
| **Codex2 — 测试** | ticket 状态为 `testing` | `CODEX2-TEST.md` |

---

## 如何判断现在该做什么

**看 `tickets/` 目录里的 ticket 状态：**

| ticket 状态 | 该谁动 | 用哪个角色 |
|-------------|--------|-----------|
| `open` | Claude 窗口 | Claude1（PM） |
| `ui-pending` | Claude 窗口 | Claude2（UI 总监） |
| `review-rejected` | Claude 窗口 | Claude1（PM） |
| `dev-ready` | Codex 窗口 | Codex1（开发） |
| `dev-revision` | Codex 窗口 | Codex1（开发） |
| `dev-blocked` | Claude 窗口 | Claude1（PM） |
| `testing` | Codex 窗口 | Codex2（测试） |
| `ui-review` | Claude 窗口 | Claude2（UI 总监） |
| `closed` | 无需操作 | — |

---

## 开工前必读顺序

1. 本文件（`AGENTS.md`）
2. 当前 ticket（`tickets/` 目录，找状态匹配你的那个）
3. 对应角色文件（根据上表）
4. `WORKLOG.md`（确认没有冲突）

---

## 项目概况

- **项目名**：EsLearn — 西语学习平台
- **技术栈**：Next.js 14 App Router + Supabase + Tailwind CSS v4
- **代码目录**：`eslearn/`
- **任务看板**：`tickets/`
- **操作日志**：`WORKLOG.md`

## 协作三条规则

1. **操作前看 `WORKLOG.md`**，确认没有其他窗口在改你要改的文件
2. **操作后立即写 `WORKLOG.md`**，格式：`[YYYY-MM-DD HH:MM] {角色ID} | {动作} | {文件}`
3. **只做 ticket 要求的事**，不自行扩展范围
