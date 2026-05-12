# TICK-005 修复导航栏假链接

- **类型**：no-ui
- **优先级**：high
- **关联功能**：全局导航
- **状态**：dev-ready
- **创建时间**：2026-05-12 17:20

## 问题描述

`eslearn/components/layout/NavbarClient.tsx` 第 10、12 行，导航链接写死了测试占位 id：

```typescript
{ href: "/textbook/test-id/1", label: "教材" },
{ href: "/notes/test-id",     label: "我的笔记" },
```

登录用户点击后会进入不存在的内容页，损伤信任感。

## 改动范围

仅修改 `eslearn/components/layout/NavbarClient.tsx` 的 `LINKS` 数组，不改其他文件。

## 实现方式

教材和笔记都是按单元（unitId）进入的，全局导航没有上下文，正确做法是指向首页：

```typescript
const LINKS = [
  { href: "/",          label: "首页" },
  { href: "/phonics",   label: "语音入门" },
  { href: "/vocabulary", label: "生词本" },
];
```

说明：
- "教材"和"我的笔记"从全局导航移除，因为它们需要 unitId 上下文
- 用户在首页的单元卡片上点"继续学习"或"笔记"进入对应页，这才是正确入口
- 如果后续要加"最近学习"功能，再做动态链接，现在不要硬塞假 id

## 验收标准

- [ ] `LINKS` 数组里不再有 `test-id` 字样
- [ ] 导航只保留有真实落地页的链接
- [ ] `npx tsc --noEmit` 通过
- [ ] `npm run lint` 通过

## 流转记录

| 时间 | Agent | 动作 | 备注 |
|------|-------|------|------|
| 2026-05-12 17:20 | Claude1 | 创建 ticket，分配给 Codex1 | 来源：TICK-002 P1 问题 |
