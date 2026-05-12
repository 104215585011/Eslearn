# TICK-002 前端 UI 全面评审

- **类型**: has-ui
- **优先级**: low
- **关联功能**: 全部前端页面
- **状态**: closed
- **创建时间**: 2026-05-12 14:35

## 需求描述

整体评审前端 UI 质量，找出视觉和交互上的主要问题，输出按优先级排序的改进清单。

## 验收标准

- [x] 输出各主要页面的评审意见
- [x] 问题按严重程度分级
- [x] 给出改进方向建议

## 评审范围与方法

本次评审覆盖：

- `/`
- `/phonics`
- `/phonics/alphabet`
- `/phonics/syllables`
- `/auth/login`
- `/auth/register`
- `/vocabulary` 的未登录跳转表现
- 共享导航 `Navbar`

评审依据：

1. 生产构建后的真实页面返回内容
2. 页面组件与共享组件代码
3. 路由跳转与空状态表现

说明：

- 本机 Chromium 无头截图受 GPU/沙箱问题影响，未成功产出截图
- 但页面 HTML 返回、路由状态和组件代码都已核对，足以做结构与交互层评审

## 总体结论

当前 UI 的结构骨架是成立的：

- 导航、首页、语音模块、认证页、词汇页的页面层次都已经搭起来
- 配色、边框、卡片、间距总体保持了统一的 `stone + blue` 体系
- 空状态和基础表单交互也已经存在

但目前最突出的不是“布局不漂亮”，而是 **内容层可读性和导航可信度** 有明显问题。  
尤其是大面积中文乱码，以及导航里仍然存在 `test-id` 这类占位链接，会直接损伤用户信任感。

## 主要问题

### P1 - 大面积中文文案乱码，直接影响可用性

影响页面包括但不限于：

- [`eslearn/app/page.tsx`](</C:/Users/wang/Documents/New project 2/eslearn/app/page.tsx>)
- [`eslearn/components/layout/NavbarClient.tsx`](</C:/Users/wang/Documents/New project 2/eslearn/components/layout/NavbarClient.tsx>)
- [`eslearn/app/phonics/page.tsx`](</C:/Users/wang/Documents/New project 2/eslearn/app/phonics/page.tsx>)
- [`eslearn/app/phonics/alphabet/page.tsx`](</C:/Users/wang/Documents/New project 2/eslearn/app/phonics/alphabet/page.tsx>)
- [`eslearn/app/phonics/syllables/page.tsx`](</C:/Users/wang/Documents/New project 2/eslearn/app/phonics/syllables/page.tsx>)
- [`eslearn/app/auth/login/page.tsx`](</C:/Users/wang/Documents/New project 2/eslearn/app/auth/login/page.tsx>)
- [`eslearn/components/Auth/LoginForm.tsx`](</C:/Users/wang/Documents/New project 2/eslearn/components/Auth/LoginForm.tsx>)
- [`eslearn/components/Auth/RegisterForm.tsx`](</C:/Users/wang/Documents/New project 2/eslearn/components/Auth/RegisterForm.tsx>)
- [`eslearn/app/vocabulary/page.tsx`](</C:/Users/wang/Documents/New project 2/eslearn/app/vocabulary/page.tsx>)
- [`eslearn/components/Vocabulary/VocabularyBrowser.tsx`](</C:/Users/wang/Documents/New project 2/eslearn/components/Vocabulary/VocabularyBrowser.tsx>)

这是当前最高优先级问题，因为它不是审美问题，而是：

- 用户读不懂按钮和说明
- 页面显得像坏数据或坏编码
- 会让“平台是否可用”本身产生怀疑

改进方向：

- 先统一修正所有用户可见中文字符串编码
- 再做文案统一，不要在乱码状态上继续调样式

### P1 - 顶部导航里仍有占位路由，真实用户会被带去假地址

问题位置：

- [`eslearn/components/layout/NavbarClient.tsx`](</C:/Users/wang/Documents/New project 2/eslearn/components/layout/NavbarClient.tsx>)

当前导航写死了：

- `/textbook/test-id/1`
- `/notes/test-id`

这意味着：

- 未登录用户会先被中间件重定向，问题被暂时遮住
- 登录用户点击后，很可能进入不存在或无意义的内容页
- 导航作为全局主入口，不应该依赖假 id

这是 UI 层非常伤信任的一类问题，因为用户会觉得“主导航都不是真的”。

改进方向：

- `教材` 应跳到首页或最近学习单元
- `我的笔记` 应跳到笔记索引页，或在没有上下文时给出可理解的空页
- 全局导航不要出现测试占位数据

### P2 - 信息架构语言不统一，中英混用削弱成品感

典型例子：

- 首页和导航是中文语境
- 但页面里又出现 `Phonics`、`Back to phonics`、`Vocabulary`、`Play`

问题位置：

- [`eslearn/app/phonics/page.tsx`](</C:/Users/wang/Documents/New project 2/eslearn/app/phonics/page.tsx>)
- [`eslearn/app/phonics/alphabet/page.tsx`](</C:/Users/wang/Documents/New project 2/eslearn/app/phonics/alphabet/page.tsx>)
- [`eslearn/components/Phonics/SyllableRulesView.tsx`](</C:/Users/wang/Documents/New project 2/eslearn/components/Phonics/SyllableRulesView.tsx>)
- [`eslearn/app/vocabulary/page.tsx`](</C:/Users/wang/Documents/New project 2/eslearn/app/vocabulary/page.tsx>)

这会让界面像“数据页已中文化，但组件还停在开发占位阶段”。

改进方向：

- 明确产品语言主轴
- 如果主要面向中文学习者，就把导航词、按钮词、模块名统一到中文
- 西语内容保留在学习内容层，不要和系统导航语言混在一起

### P2 - 首页和语音首页的空状态过于“数据缺失感”，缺少引导动作

当前首页在没有数据时会显示：

- `0/0 已学单元`
- `0 生词总数`
- `暂无单元`
- `连接 Supabase 并添加 units 数据后...`

语音页也会出现“准备开始 / 0 / 27 已掌握”这种很像后台未初始化的状态。

从实现角度这没错，但从体验上更像：

- 系统还没配置好
- 用户不是在开始学习，而是在看一个空壳应用

改进方向：

- 首页空状态给一个明确第一动作，比如“从语音入门开始”
- 没有教材单元时，把 CTA 放得更明显
- 把“缺数据”的提示改成“下一步怎么开始”

### P2 - 移动端缺少首页快捷入口替代

首页右侧快捷入口只在 `lg` 及以上显示：

- [`eslearn/app/page.tsx`](</C:/Users/wang/Documents/New project 2/eslearn/app/page.tsx>)

也就是说在移动端：

- `语音入门`
- `我的生词本`
- `我的笔记`

这些快捷入口会直接消失，只剩顶部导航。

这不是致命问题，但会让首页在手机上少掉一个清晰的“下一步动作区”。

改进方向：

- 给移动端补一个简化版快捷入口区
- 可以是三枚横排按钮，也可以是首页卡片区下方的轻量列表

### P3 - 字母页和音节页基础结构不错，但控件文案仍偏开发态

优点：

- 字母页网格和卡片结构清楚
- 音节页左右分栏也适合规则学习
- `LetterCard` 的静音状态、播放态、示例词位置都合理

问题：

- `No audio yet`
- `Back to phonics`
- `Play`

这类词仍然像开发占位，不像正式学习产品文案。

改进方向：

- 统一把系统提示翻成产品语言
- 静音提示、返回入口、播放提示都可更自然

### P3 - 词汇页的列表/详情结构合理，但默认状态偏冷

优点：

- 搜索、筛选、排序和右侧详情结构是成立的
- 桌面端两栏布局适合复习

问题：

- 默认未选中状态只有一小段说明，视觉支撑偏弱
- 列表项信息密度不低，但来源单元和页码的可扫读性一般

改进方向：

- 右侧默认态可以更像一个“复习面板”
- 来源、页码、备注层级再拉开一点

## 页面级结论

### 首页 `/`

- 骨架清楚，Hero + 继续学习 + 单元卡片 + 快捷入口这个顺序是对的
- 当前最大问题是乱码和空状态过冷

### 语音首页 `/phonics`

- 模块卡片结构清晰
- 适合做新手入口
- 但语言统一性不足，进度呈现偏“占位数据感”

### 字母页 `/phonics/alphabet`

- 卡片设计方向是对的
- 桌面端网格结构合理
- 当前更需要文案和视觉精修，不是大改布局

### 音节页 `/phonics/syllables`

- 左导航 + 内容区是合理模式
- 规则学习页已经有“教材感”
- 但 `Play`、分音节符号显示和乱码问题影响成品感

### 登录 / 注册

- 简洁、清楚、没有多余噪音
- 是这批页面里基础完成度较高的一组
- 仍然受乱码问题影响

### 词汇页 `/vocabulary`

- 结构没问题
- 右栏详情思路对
- 但需要更明确的默认态和更好的信息层级

## 建议的改进顺序

1. **先修所有用户可见乱码**
2. **移除导航中的 `test-id` 假链接**
3. **统一系统语言，不再中英混用**
4. **优化首页/语音页空状态，让“第一步做什么”更明确**
5. **补首页移动端快捷入口**
6. **再做词汇页和语音页的细节润色**

## 流转记录

| 时间 | Agent | 动作 | 备注 |
|------|-------|------|------|
| 2026-05-12 14:35 | Claude1 | 创建 ticket，交 Claude2 评审 | 低优先级，TICK-001 完成后再推进 |
| 2026-05-12 17:10 | Claude2 | UI 评审完成并关闭 ticket | 重点问题：乱码、假导航链接、语言不统一、空状态偏冷 |
