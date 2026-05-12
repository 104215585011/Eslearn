# claude-progress.md �?EsLearn 项目进度日志

## 当前已验证状�?
| 字段 | �?|
|------|-----|
| 仓库根目�?| `C:\Users\wang\Documents\New project 2` |
| 项目目录 | `C:\Users\wang\Documents\New project 2\eslearn` |
| 标准启动路径 | `cd eslearn && npm run dev` |
| 标准验证路径 | `cd eslearn && npm run lint && npx tsc --noEmit && npm run build` |
| 当前最高优先级未完成事�?| 手动验收真实 Supabase/Auth/Storage 流程 |
| 当前 blocker | 无自动化 blocker；手动验收尚未执�?|

## 当前自动化验证结果（2026-05-12�?
�?`eslearn/` 目录执行�?
| 命令 | 结果 |
|------|------|
| `node tests\adminTools.test.mjs` | 通过�? tests |
| `node tests\authRoutes.test.mjs` | 通过�? tests |
| `node tests\homeProgress.test.mjs` | 通过�? tests |
| `node tests\phonicsPractice.test.mjs` | 通过�? tests |
| `node tests\localNotebookStore.test.mjs` | 通过�? tests |
| `npm run build` | 通过 |
| `npm run lint` | 通过 |
| `npx tsc --noEmit` | 通过 |

## 已知可用功能（代码与自动化层面）

- `/auth/login`、`/auth/register`、`/auth/callback` �?Supabase Auth 页面与回调已实现�?- `/` �?首页学习进度、继续学习入口、单元卡片已实现�?- `/phonics`、`/phonics/alphabet`、`/phonics/syllables`、`/phonics/practice` �?语音入门模块已实现�?- `/vocabulary` �?生词本搜索、筛选、排序、详情面板已实现�?- `/notes/[unitId]` �?康奈尔笔记页面已实现，保存走 Supabase�?- `/textbook/[unitId]/[pageNum]` �?PDF 阅读、音频触发点、标注和阅读进度记录已实现�?- `/admin`、`/admin/units`、`/admin/audio`、`/admin/markers/[unitId]` �?管理后台已实现�?- `/api/translate`、`TranslationPopup`、`app/actions/vocabulary.ts` �?当前工作区新增划词翻�?加入生词能力，已通过 build/lint/tsc，但未提交�?
## 会话记录

### 会话 0 �?项目规范初始化（2026-05-12�?
| 字段 | 内容 |
|------|------|
| 本轮目标 | 创建项目管理/交接文档 |
| 已完�?| `AGENTS.md`, `init.sh`, `claude-progress.md`, `feature_list.json`, `session-handoff.md`, `clean-state-checklist.md`, `evaluator-rubric.md`, `quality-document.md` |
| 运行过的验证 | 无，文档初始�?|
| 提交记录 | 待提�?|
| 风险 | 初始文档基于结构推断，未反映最新测试进�?|
| 下一�?| 按实际测试结果更新管理文�?|

### 会话 1 �?根据测试进度更新管理文档�?026-05-12�?
| 字段 | 内容 |
|------|------|
| 本轮目标 | 按当前自动化测试进度补充管理文档，不改业务逻辑 |
| 已完�?| 更新 `feature_list.json`、`claude-progress.md`、`quality-document.md`、`session-handoff.md`、`clean-state-checklist.md` |
| 运行过的验证 | 5 �?Node 测试文件全通过；`npm run build`、`npm run lint`、`npx tsc --noEmit` 全通过 |
| 提交记录 | 待提�?|
| 风险 | 浏览器手动验收、真�?Supabase Auth/Storage/RLS 流程尚未执行 |
| 下一�?| 用真实账号和 Storage 文件手动验收，并按结果把功能状态从 `implemented_pending_manual` 推进�?`passing` 或记录具体缺�?|
## Ticket ���£�2026-05-12��

- TICK-003-fix-pdf-url ����� Codex1 ������ Codex2 ���ԣ�״̬�Ѹ���Ϊ closed��
- �޸��㣺�̲�ҳ�� /admin/markers/[unitId] ��������ʹ�ò��� PDF����Ϊ������ unit.pdf_path�����ڿ�ֵʱ���׵����� PDF��
- Codex2 ��֤��npx tsc --noEmit��npm run lint��npm run build ȫͨ����
- TICK-001-project-logic-audit �Ѱ���ǰ������Ǩ�����º˶ԣ�״̬�Ѹ���Ϊ closed��
- ���۸��£��̲�ҳ�� admin marker ҳ�����Ѿ����� unit.pdf_path����ǰ��Ҫ����ת�Ƶ���ʵ PDF �ı��㡢��ʵ pdf_path ���ݸ�ʽ���Լ����ʷ��뱣����·�� RLS/user_id��
- TICK-002-ui-review ����� UI ���󲢹رգ���ǰ������ȼ�ǰ���������û��ɼ����롢���� test-id �����Ӻ����Բ�ͳһ��
