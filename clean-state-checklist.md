# clean-state-checklist.md — 收尾检查清单

> 每次会话结束前逐项确认。没有手动验收的功能不要标记为 `passing`。

## 代码质量

- [x] `npm run lint` 在 `eslearn/` 目录通过，无 ESLint 报错。
- [x] `npx tsc --noEmit` 在 `eslearn/` 目录通过，无 TypeScript 报错。
- [x] `npm run build` 在 `eslearn/` 目录通过。
- [x] Node 测试通过：
  - [x] `node tests\adminTools.test.mjs`
  - [x] `node tests\authRoutes.test.mjs`
  - [x] `node tests\homeProgress.test.mjs`
  - [x] `node tests\phonicsPractice.test.mjs`
  - [x] `node tests\localNotebookStore.test.mjs`

## 功能状态真实性

- [x] `feature_list.json` 没有假 `passing`；未手动验收的功能标为 `implemented_pending_manual`。
- [x] 每个已实现功能的 `evidence` 字段写入了自动化验证结果。
- [x] 当前 `in_progress` 功能数量为 0。
- [x] 当前没有 `blocked` 功能；未验收事项写在 `notes` 中。

## 进度文档

- [x] `claude-progress.md` 已添加本轮记录。
- [x] `session-handoff.md` 已更新当前验证、风险和下一步。
- [x] `quality-document.md` 已根据自动化验证更新评级。
- [x] `feature_list.json` 已根据测试进度更新。

## Git 状态

- [ ] 本轮文档改动尚未提交。
- [ ] 当前工作区有用户新增/修改文件，提交前需要确认是否一起提交：
  - `eslearn/components/PdfViewer/PdfPage.tsx`
  - `eslearn/components/PdfViewer/TranslationPopup.tsx`
  - `eslearn/app/actions/`
  - `eslearn/app/api/`
  - 根目录管理文档
- [ ] `git status` 尚未干净。

## 下一轮可接手性

- [x] 新会话读 `AGENTS.md`、`claude-progress.md`、`session-handoff.md`、`feature_list.json` 可以理解当前状态。
- [x] 未完成的人工验收项已记录，不依赖隐含上下文。

## 当前结论

自动化状态干净；手动验收未完成；Git 工作区未干净。
