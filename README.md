# assistant-chat-message-list

S5-ASST-010 会员空间平台 · 工作台统一对话组件：消息列表区（React + TypeScript + TDesign）。

## Scope (per order)
可复用对话组件 `AssistantChat` 的消息列表区：用户消息 / 助手回答 / 工具调用卡（只读摘要可展开参数与结果）/ 待确认卡占位 / 系统提示 / 错误消息（带重试）。Markdown 白名单渲染（段落/列表/加粗/行内代码/表格），链接仅允许工作台内部路由（`/` 开头相对路由），DOMPurify 白名单清洗、禁原始 HTML；引用 [n] 渲染为可点击上标（悬停显示来源标题与更新时间）；每条助手回答底部固定「AI 生成，仅供内部参考」；流式增量只重绘最后一条（行级 memo）；react-window 2.x 虚拟列表；贴底跟随 / 上翻不打断 + 「有新消息」按钮。组件属性：`messages`、`streamingMessageId`、`onCitationClick`、`onRetry`。

## Run / Test
```sh
npm install
npm run typecheck      # tsc --noEmit
npm test               # vitest run (jsdom; 12 tests)
npm run dev            # demo page http://localhost:5173/?mockMsgs=200&stream=1
npm run build && npm run preview
npm run perf           # AC-2 fps evidence (needs npx playwright install chromium)
```

## Integration points (order dependency clause: stub/mock first)
- S2-WB（工作台前端框架）：本组件零全局依赖，按 TDesign + React 18 直接挂接；demo 页即挂载示例。
- AssistantChat props（订单原文）：
  - `messages: ChatMessage[]`（见 `src/types.ts` 六种消息联合类型）
  - `streamingMessageId?: string`（该行呈现流式指示）
  - `onCitationClick?: (n: number) => void`（引用上标点击回调）
  - `onRetry?: (messageId: string) => void`（错误消息重试回调）
- 样式钩子：`src/styles.css` 全部 `ac-*` 前缀类，不污染全局。

## Security design
- 管线：marked(GFM) → 引用 [n] 预转义 → 解析 → [n]→sup（sanitize 前，DOMPurify foot-gun：清洗后改写作废清洗）→ DOMPurify 白名单（ALLOWED_TAGS 18 类；FORBID script/iframe/object/embed/form/style；`a[href]` 经 hook 收窄至 `/` 开头站内路由，javascript:/data:/绝对外链一律剥除 href）。
- 实测坑位（写入 VERIFICATION）：
  1. `USE_PROFILES` 与 `ALLOWED_TAGS` 互斥（profiles 下白名单被忽略，3.4.16 实测 `<b>` 存活）；
  2. marked 15.0.12 对相邻链接段落的 `[n]` 有引用式链接误吞问题（整段消失，解析前转义规避）；
  3. DOMPurify 3.4.16 的 `ALLOW_DATA_ATTR=false` 会剥离 ALLOWED_ATTR 显式声明的 data-* 属性。

## Performance evidence
- `perf/perf_result.json`: avgFps=60.2（阈值 50，AC-2 PASS；200 条消息 + 流式增量 + 滚动扰动，rAF 计帧 10s）
- `perf/fps_panel.png`: 实跑截图
- 手动取证路径：Chrome DevTools → Performance 面板录制 10s（含流式滚动）→ 勾选 FPS 轨道截图
- 虚拟化实证：200 条消息 DOM 仅挂载 ~7 行（overscan 6）

## Data & confidentiality
只用虚构测试数据（demo：晨曦科技（虚构）、166****1234）；无客户名称；无第三方外发 SDK；纯前端组件，无网络调用，不涉及密钥/配置。
