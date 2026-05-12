# tickets/ — Ticket 目录

由 Claude1（PM）创建和管理。每个 ticket 是一个独立 Markdown 文件。

## 命名规则

```
TICK-{三位编号}-{短标题}.md
```

示例：`TICK-001-translate-popup.md`、`TICK-002-vocab-search.md`

## Ticket 状态流转

```
open（PM创建）
  │
  ├─ no-ui → dev-ready → testing → closed
  │
  └─ has-ui → ui-pending（等Claude2评审）
                  │
                  ├─ review-rejected → open（PM修改后重提）
                  │
                  └─ dev-ready → testing
                                   │
                                   ├─ 测试不通过 → dev-revision → testing
                                   │
                                   └─ 测试通过（has-ui）→ ui-review
                                                              │
                                                              ├─ UI不通过 → dev-revision → testing
                                                              │
                                                              └─ UI通过 → closed
```

## 状态说明

| 状态 | 含义 | 当前负责人 |
|------|------|-----------|
| `open` | 新建，待评审或待分配 | Claude1 |
| `ui-pending` | 等待 Claude2 设计评审 | Claude2 |
| `review-rejected` | Claude2 评审不通过，退回 | Claude1 |
| `dev-ready` | 可以开发 | Codex1 |
| `dev-blocked` | 开发遇到阻塞 | Claude1 |
| `dev-revision` | 测试或UI验收退回，需要修改 | Codex1 |
| `testing` | 等待 Codex2 测试 | Codex2 |
| `ui-review` | 等待 Claude2 UI 验收 | Claude2 |
| `closed` | 完成 | — |
