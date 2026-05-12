# TICK-004 修复 saveVocabulary 缺少 user_id 导致 RLS 拦截

- **类型**：no-ui
- **优先级**：high
- **关联功能**：inline-translation
- **状态**：dev-ready
- **创建时间**：2026-05-12 16:00

## 问题描述

`eslearn/app/actions/vocabulary.ts` 的 `saveVocabulary` 插入记录时没有带 `user_id`：

```typescript
await supabase.from("vocabulary").insert({
  unit_id: data.unitId,
  page_num: data.pageNum,
  word: data.word,
  definition: data.definition,
  // ← user_id 缺失
});
```

但 `007_auth_rls.sql` 对 vocabulary 表的策略是：

```sql
create policy "Users see own vocabulary" on vocabulary
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
```

没有 `user_id` 的插入会被 RLS 拦截，返回错误，生词保存失败。

## 改动范围

仅修改 `eslearn/app/actions/vocabulary.ts`，不改其他文件。

## 实现方式

Server Action 里用 `supabase.auth.getUser()` 取当前用户，插入时带上 `user_id`：

```typescript
"use server";

import { createClient } from "@/lib/supabase/server";

export async function saveVocabulary(data: {
  unitId: string;
  pageNum: number;
  word: string;
  definition: string;
}) {
  const supabase = createClient();
  if (!supabase) throw new Error("Supabase not configured");

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Not authenticated");

  const { error } = await supabase.from("vocabulary").insert({
    unit_id: data.unitId,
    page_num: data.pageNum,
    word: data.word,
    definition: data.definition,
    user_id: user.id,
  });

  if (error) throw error;
}
```

## 验收标准

- [ ] 插入 vocabulary 时带有 `user_id: user.id`
- [ ] 未登录时抛出明确错误（不是静默失败）
- [ ] `npx tsc --noEmit` 通过
- [ ] `npm run lint` 通过

## Codex2 测试重点

- 自动化：tsc + lint 通过
- 逻辑验证：确认插入语句包含 `user_id` 字段（代码审查即可，不需要真实 Supabase）

## 流转记录

| 时间 | Agent | 动作 | 备注 |
|------|-------|------|------|
| 2026-05-12 16:00 | Claude1 | 创建 ticket，分配给 Codex1 | 来源：TICK-001 问题清单第 1 条 |
