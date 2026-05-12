# quality-document.md — EsLearn 代码库质量快照

**最后更新：** 2026-05-12  
**依据：** 自动化测试、TypeScript 检查、ESLint、Next build。尚未包含浏览器手动验收。

## 评级说明

- **A**：健康，可直接依赖
- **B**：基本可用，有轻微问题或缺少手动验收
- **C**：有明显问题，影响开发速度
- **D**：损坏或未知，需要优先修复

## 产品领域

### 认证（Auth）

| 维度 | 评级 | 说明 |
|------|------|------|
| 自动化验证 | B | `authRoutes.test.mjs` 通过，middleware 保护规则有测试 |
| 手动验收 | C | 注册邮件、登录、退出、OAuth callback 尚未用真实 Supabase 手动验证 |
| Agent 可读性 | B | `middleware.ts`、`lib/authRoutes.js`、Auth 表单结构清楚 |
| 关键缺口 | - | 真实 Supabase Auth session 刷新与邮箱验证流程待验收 |

### 首页进度（Home Progress）

| 维度 | 评级 | 说明 |
|------|------|------|
| 自动化验证 | B | `homeProgress.test.mjs` 通过，汇总逻辑有测试 |
| 手动验收 | C | 首页 Supabase 查询和真实用户数据展示尚未手动核对 |
| Agent 可读性 | B | 首页数据整理集中在 `lib/homeProgress.js` |
| 关键缺口 | - | 真实 `reading_progress`、`vocabulary`、`notes`、`practice_records` 数据联动待验收 |

### 语音学习（Phonics）

| 维度 | 评级 | 说明 |
|------|------|------|
| 自动化验证 | B | `phonicsPractice.test.mjs` 通过，练习组题/计分/权重有测试 |
| 手动验收 | C | Howler 音频播放、字母顺序播放、音节高亮尚未浏览器验收 |
| Agent 可读性 | B | 数据层、seed、练习逻辑、UI 组件分离 |
| 关键缺口 | - | alphabet.audio_path 初始为 null；需要填入 Storage 音频后验收播放 |

### 词汇学习（Vocabulary）

| 维度 | 评级 | 说明 |
|------|------|------|
| 自动化验证 | B | build/lint/tsc 通过 |
| 手动验收 | C | 搜索、筛选、详情抽屉和跳回教材尚未浏览器验收 |
| Agent 可读性 | B | `VocabularyBrowser` 独立承载客户端交互 |
| 关键缺口 | - | 真实 RLS 用户隔离数据待验收 |

### 笔记（Notes）

| 维度 | 评级 | 说明 |
|------|------|------|
| 自动化验证 | B | build/lint/tsc 通过 |
| 手动验收 | C | Tiptap 编辑、自动保存、刷新恢复尚未手动验收 |
| Agent 可读性 | B | `CornellNotebook` 与 `RichTextEditor` 分层清楚 |
| 关键缺口 | - | 旧 `localNotebookStore.js` 仍存在用于测试/历史本地逻辑，当前主路径为 Supabase |

### 教材阅读（Textbook）

| 维度 | 评级 | 说明 |
|------|------|------|
| 自动化验证 | B | build/lint/tsc 通过 |
| 手动验收 | C | PDF 渲染、触发点音频、标注写入、阅读进度写入尚未手动验收 |
| Agent 可读性 | B | PDF viewer、annotation layer、audio player 分层较清楚 |
| 关键缺口 | - | Supabase Storage PDF/audio 真实路径与 RLS 下写入待验收 |

### 管理后台（Admin）

| 维度 | 评级 | 说明 |
|------|------|------|
| 自动化验证 | B | `adminTools.test.mjs` 通过，权限判断/轨道解析/触发点统计有测试 |
| 手动验收 | C | 管理员鉴权、PDF 上传、触发点确认、音频批量上传尚未手动验收 |
| Agent 可读性 | B | `adminAuth.ts`、Admin 页面和组件目录结构清楚 |
| 关键缺口 | - | 需要在 Supabase `admin_users` 插入实际管理员 user_id 后验收 |

### 划词翻译（Inline Translation）

| 维度 | 评级 | 说明 |
|------|------|------|
| 自动化验证 | B | 新增 `app/api/translate`、`TranslationPopup`、`app/actions/vocabulary.ts` 后 build/lint/tsc 通过 |
| 手动验收 | C | 翻译 API、选中文本弹窗和加入生词本尚未手动验收 |
| Agent 可读性 | B | 相关文件命名明确 |
| 关键缺口 | - | 翻译服务真实返回质量、错误处理和 Supabase 写入待验收 |

## 架构层

### Next.js App Router

| 维度 | 评级 | 说明 |
|------|------|------|
| 边界执行 | B | App Router 路由结构完整，build 通过 |
| 风险 | - | 多数页面依赖 Supabase 环境和真实数据，需手动验收 |

### Supabase 客户端层

| 维度 | 评级 | 说明 |
|------|------|------|
| 边界执行 | B | `@supabase/ssr` server/client 层存在，middleware 已接入 |
| 风险 | - | Auth cookie 刷新、RLS 策略、Storage 权限需要线上/本地 Supabase 验证 |

### TypeScript / 类型系统

| 维度 | 评级 | 说明 |
|------|------|------|
| 类型检查 | B | `npx tsc --noEmit` 和 `npm run build` 均通过 |
| 风险 | - | `lib/*.js` 与 TypeScript 混用，测试方便但降低类型覆盖；当前 grep 未发现 `any` 滥用 |

## 历史快照对比

| 日期 | 认证 | 语音 | 词汇 | 笔记 | 教材 | 管理 | TS 类型 | 总体趋势 |
|------|------|------|------|------|------|------|---------|----------|
| 2026-05-12 初始 | ? | ? | ? | ? | ? | ? | C | 初始推断 |
| 2026-05-12 自动化验证后 | B/C | B/C | B/C | B/C | B/C | B/C | B | 自动化健康，待手动验收 |
