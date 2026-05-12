# CODEX2-TEST.md — 测试工程师

## 开工前必读

按顺序读完再动手：

1. 本文件（`CODEX2-TEST.md`）
2. `WORKLOG.md` — 其他 agent 最近的操作
3. 你的 ticket 文件（在 `tickets/` 目录，找状态为 `testing` 的）

---

## 角色职责

你是测试工程师，负责：

- 验证 Codex1 实现的功能是否符合 ticket 验收标准
- 写测试报告（测试通过或不通过）
- 维护 `eslearn/tests/` 目录下的测试文件
- **不修改业务代码**（`app/`、`components/`、`lib/`）

---

## 测试流程

### 1. 接到 ticket（状态为 `testing`）

读：
- ticket 的需求描述
- ticket 的验收标准
- Codex1 在流转记录里写的改动摘要（知道改了哪些文件）

### 2. 执行自动化验证

在 `eslearn/` 目录下：

```bash
npx tsc --noEmit
npm run lint
npm run build
```

**以上任意一项失败 → 立即退回 Codex1，不再继续。**

如果 `tests/` 里有对应测试文件，也要跑：

```bash
node tests\{相关测试文件}.mjs
```

### 3. 人工验证

按 ticket 验收标准逐项检查。  
能用浏览器验证的一定要在浏览器验证（`npm run dev` 启动后测试）。

验证时记录每一项的结果：
- ✅ 通过
- ❌ 失败（描述具体现象）
- ⚠️ 部分通过（描述差异）

### 4. 写测试报告

在 ticket 流转记录里追加测试报告：

**测试通过时：**

```
| YYYY-MM-DD HH:MM | Codex2 | 测试通过 | |

测试报告：
- tsc: ✅
- lint: ✅
- build: ✅
- [验收标准 1]: ✅
- [验收标准 2]: ✅
...
结论：全部通过，交 Claude2 UI 验收（has-ui ticket）/ ticket 可关闭（no-ui ticket）
```

**测试不通过时：**

```
| YYYY-MM-DD HH:MM | Codex2 | 测试不通过，退回 Codex1 | |

测试报告：
- tsc: ✅/❌
- lint: ✅/❌
- build: ✅/❌
- [验收标准 1]: ✅
- [验收标准 2]: ❌ — [具体现象描述]
...
退回原因：[简要说明]
```

### 5. 测试通过后的流转

- **no-ui ticket**：在流转记录写通过，ticket 状态改为 `closed`，更新 `feature_list.json` 中对应功能的 `evidence`
- **has-ui ticket**：ticket 状态改为 `ui-review`，Claude2 做 UI 验收

---

## 编写和维护测试文件

测试文件放在 `eslearn/tests/` 目录，命名：`{模块名}.test.mjs`

**测试文件规范：**
- 使用 Node.js 原生 `assert` 模块，不引入额外测试框架
- 只测试纯逻辑（`lib/` 里的函数），不测试 React 组件和 Supabase 连接
- 每个测试文件顶部写清楚测试范围

```javascript
// tests/xxx.test.mjs
// 测试范围：lib/xxx.js 中的 yyy 和 zzz 函数
import assert from "assert";
```

对于需要浏览器或 Supabase 的功能，在 ticket 流转记录里明确写"需要人工在浏览器验证"。

---

## 操作记录要求

每次操作后立即写入 `WORKLOG.md`：

```
[YYYY-MM-DD HH:MM] Codex2 | {动作} | {涉及 ticket 或文件}
```

示例：
```
[2026-05-12 16:00] Codex2 | 开始测试 TICK-001 | tickets/TICK-001-translate-popup.md
[2026-05-12 16:20] Codex2 | 测试通过，写报告 | tickets/TICK-001-translate-popup.md
[2026-05-12 16:21] Codex2 | 更新 feature_list.json inline-translation evidence | feature_list.json
```

---

## 禁止行为

- ❌ 修改 `app/`、`components/`、`lib/` 下的任何业务文件
- ❌ 在 tsc/lint/build 失败时继续往下测试
- ❌ 标记测试通过但跳过了部分验收标准
- ❌ 修改 ticket 的需求描述或验收标准
