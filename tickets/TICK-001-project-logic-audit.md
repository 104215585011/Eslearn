# TICK-001 项目逻辑梳理

- **类型**: no-ui
- **优先级**: high
- **关联功能**: `textbook-viewer`, `inline-translation`
- **状态**: closed
- **创建时间**: 2026-05-12 14:35

## 需求描述

梳理以下三件事：

1. Supabase Storage 里的 PDF 到底能不能被前端读取
2. PDF 到底能不能划词，文本层是否存在、是否可选
3. 整个教材阅读流程从打开页面到划词翻译是怎么跑的

## 验收标准

- [x] 明确 PDF URL 的构造方式和 Storage 权限要求
- [x] 明确 PDF 文本层的存在条件和当前状态
- [x] 输出完整的数据流说明
- [x] 列出当前存在的问题和阻塞点

## 调查报告

### 一、PDF 能不能从 Supabase 读到

结论：**从代码和迁移设计上可以读到，但是否能成功读取真实教材，仍取决于目标 Supabase 环境里的 `units.pdf_path` 实际值和 bucket 内容。**

直接证据：

- [`003_storage_buckets.sql`](</C:/Users/wang/Documents/New project 2/eslearn/supabase/migrations/003_storage_buckets.sql>)
  - 创建 `textbooks` bucket，`public = true`
  - 建了 `Public read textbooks` 的 `select` policy
- [`004_storage_file_size_limits.sql`](</C:/Users/wang/Documents/New project 2/eslearn/supabase/migrations/004_storage_file_size_limits.sql>)
  - `textbooks` bucket 限制为 500MB
- [`007_auth_rls.sql`](</C:/Users/wang/Documents/New project 2/eslearn/supabase/migrations/007_auth_rls.sql>)
  - `units` 表开启 RLS，但有 `Units are public read` policy，所以前端可以读 `units`

当前教材页和 admin marker 页都已经接上 `unit.pdf_path`：

- [`eslearn/app/textbook/[unitId]/[pageNum]/page.tsx`](</C:/Users/wang/Documents/New project 2/eslearn/app/textbook/[unitId]/[pageNum]/page.tsx>)
- [`eslearn/app/admin/markers/[unitId]/page.tsx`](</C:/Users/wang/Documents/New project 2/eslearn/app/admin/markers/[unitId]/page.tsx>)

当前 `buildPdfUrl(pdfPath)` 的真实规则：

1. `pdfPath` 为空：
   - 用 `NEXT_PUBLIC_TEST_PDF_URL`
   - 否则兜底到本地 `/textbooks/aula-internacional-1-a1.pdf`
2. `pdfPath` 以 `http` 或 `/` 开头：
   - 直接返回，不拼 Supabase URL
3. 其他情况：
   - 拼成  
     `{NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/textbooks/{pdf_path}`

这说明：

- **旧结论“教材页永远只加载测试 PDF”已经过时**
- `TICK-003` 修复后，代码已经会优先走 `unit.pdf_path`
- 仍需人工确认真实数据库里 `pdf_path` 的格式

补充：

- 本地兜底 PDF 存在：[`eslearn/public/textbooks/aula-internacional-1-a1.pdf`](</C:/Users/wang/Documents/New project 2/eslearn/public/textbooks/aula-internacional-1-a1.pdf>)
- 如果数据库里把 `pdf_path` 存成 `/foo/bar.pdf` 这种前导斜杠路径，当前逻辑会把它当成站内静态路径，不会走 Supabase public URL

### 二、PDF 能不能划词

结论：**代码层已经把文本层和选区逻辑都接好了，但是否真的能划词，最终仍取决于目标 PDF 自身有没有可提取文本层。**

直接证据：

- [`eslearn/components/PdfViewer/PdfViewer.tsx`](</C:/Users/wang/Documents/New project 2/eslearn/components/PdfViewer/PdfViewer.tsx>)
  - 引入了 `react-pdf/dist/Page/TextLayer.css`
- [`eslearn/components/PdfViewer/PdfPage.tsx`](</C:/Users/wang/Documents/New project 2/eslearn/components/PdfViewer/PdfPage.tsx>)
  - `<Page renderTextLayer={true} />`
  - `handleMouseUp()` 直接读 `window.getSelection()`
- [`eslearn/components/PdfViewer/AnnotationLayer.tsx`](</C:/Users/wang/Documents/New project 2/eslearn/components/PdfViewer/AnnotationLayer.tsx>)
  - 监听 `selectionchange`
  - 用 `Range.getClientRects()` 序列化选区并做高亮/标注

这说明当前划词能力依赖：

1. `react-pdf` 成功渲染文本层
2. PDF 本身有真实 text layer
3. 浏览器能从该 text layer 中选中文本

代码里没有 OCR fallback，也没有 canvas 文本识别逻辑。所以：

- 如果 PDF 是纯图片扫描版，没有文本层：
  - `getSelection()` 会拿不到有效文本
  - 翻译弹窗不会可靠出现
  - 标注菜单也不会可靠出现

当前状态：

- 代码接线完整
- 是否能在真实教材上稳定划词，**尚未浏览器实测**

### 三、完整数据流

当前教材阅读到划词翻译的真实链路如下：

```text
用户访问 /textbook/{unitId}/{pageNum}
  -> page.tsx 解析页码
  -> 并行读取:
     - units(id, total_pages, pdf_path)
     - 当前页 page_markers
  -> 若已登录:
     - upsert reading_progress(user_id, unit_id, last_page, total_pages)
  -> buildPdfUrl(unit.pdf_path)
  -> PdfViewer(Document)
  -> PdfPage(Page renderTextLayer=true)
  -> 页面渲染成功后读取 canvas 尺寸
  -> InteractionLayer 显示音频触发点
  -> AnnotationLayer 渲染已有标注高亮

用户选中文本后会触发两条并行 UI:

  A. PdfPage.onMouseUp
     -> window.getSelection()
     -> TranslationPopup
     -> POST /api/translate
     -> 百度翻译 API
     -> 点击保存
     -> server action saveVocabulary()
     -> 插入 vocabulary

  B. AnnotationLayer.selectionchange
     -> serializeSelection()
     -> 浮出菜单: + Vocab / Mark sentence
     -> + Vocab:
        -> VocabularyDrawer
        -> client Supabase insert vocabulary
     -> Mark sentence:
        -> client Supabase insert page_markers(annotation)
```

### 四、当前问题和阻塞点

1. **翻译弹窗保存生词存在真实 RLS 风险**
   - [`eslearn/app/actions/vocabulary.ts`](</C:/Users/wang/Documents/New project 2/eslearn/app/actions/vocabulary.ts>) 插入 `vocabulary` 时没有带 `user_id`
   - [`007_auth_rls.sql`](</C:/Users/wang/Documents/New project 2/eslearn/supabase/migrations/007_auth_rls.sql>) 对 `vocabulary` 的 policy 要求 `auth.uid() = user_id`
   - 如果没有数据库 trigger 自动补 `user_id`，真实写入大概率失败

2. **翻译弹窗和 AnnotationLayer 菜单会竞争**
   - 同一次选区，`PdfPage.onMouseUp` 和 `AnnotationLayer.selectionchange` 都会响应
   - 当前看不到互斥逻辑

3. **两条保存生词链路的数据结构不一致**
   - 翻译弹窗只写 `unit_id/page_num/word/definition`
   - `VocabularyDrawer` 还写 `user_id/context_sentence/notes/selection_data`

4. **翻译接口依赖百度环境变量**
   - 如果没配 `BAIDU_TRANSLATE_APPID` / `BAIDU_TRANSLATE_KEY`
   - `/api/translate` 会返回 500

5. **翻译弹窗定位有潜在偏移**
   - [`TranslationPopup.tsx`](</C:/Users/wang/Documents/New project 2/eslearn/components/PdfViewer/TranslationPopup.tsx>) 用 `position: fixed`
   - 但 `top` 又叠加了 `window.scrollY`
   - 页面滚动后可能偏位

6. **真实 Supabase 环境仍需人工核对**
   - `textbooks` bucket 里到底有哪些对象
   - `units.pdf_path` 实际是什么格式
   - 迁移是否真的都执行到目标库
   - 真实教材 PDF 是否有文本层

## 结论

`TICK-001` 的旧调查结论里，关于“教材页永远不会使用 `unit.pdf_path`”的部分已经失效，因为这件事已在 `TICK-003` 修复。

当前更准确的结论是：

- **PDF 读取路径已经接上 `unit.pdf_path`**
- **文本层渲染链路也已经接上**
- **真实风险已经转移到环境与数据层**
  - `pdf_path` 实际内容
  - bucket 实际文件
  - 真实 PDF 是否可划词
  - 翻译弹窗保存生词是否被 RLS 拦住

## 流转记录

| 时间 | Agent | 动作 | 备注 |
|------|-------|------|------|
| 2026-05-12 14:35 | Claude1 | 创建 ticket | |
| 2026-05-12 14:35 | Claude1 | 开始调查 | |
| 2026-05-12 14:50 | Claude1 | 输出第一版调查报告 | 其中 PDF URL 部分基于修复前状态 |
| 2026-05-12 15:40 | Codex1 + Codex2 | 复核代码与迁移 | 确认 `TICK-003` 后 PDF URL 逻辑已更新 |
| 2026-05-12 15:48 | Codex2 | 重写调查结论并关闭 ticket | 当前结论与最新代码一致 |
