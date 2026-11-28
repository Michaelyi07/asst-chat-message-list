import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { AssistantChat } from '../src/AssistantChat';
import type { ChatMessage } from '../src/types';
import '../src/styles.css';

/** Deterministic 200-message mock session + streaming toggle (perf & manual check).
 *  Query params: ?mockMsgs=200&stream=1 */
function buildMessages(n: number): ChatMessage[] {
  const msgs: ChatMessage[] = [];
  for (let i = 0; i < n; i++) {
    if (i % 5 === 0) {
      msgs.push({ id: `u${i}`, kind: 'user', text: `第 ${i + 1} 问：帮我查一下会员企业的档案摘要` });
    } else if (i % 5 === 1) {
      msgs.push({
        id: `a${i}`, kind: 'assistant',
        text: [
          `这是第 ${i + 1} 条回答，包含 **加粗**、行内代码 \`org_id\`、以及表格：`,
          '',
          '| 字段 | 值 |',
          '|---|---|',
          '| 企业名称 | 晨曦科技（虚构） |',
          '| 状态 | 在营 |',
          '',
          '来源见引用 [1]。',
        ].join('\n'),
        citations: [{ n: 1, title: '会员企业档案：晨曦科技（虚构）', updatedAt: '2026-11-26' }],
      });
    } else if (i % 5 === 2) {
      msgs.push({ id: `t${i}`, kind: 'tool_call', summary: '已查询：会员企业档案',
        paramsPreview: '{"org_name":"晨曦科技（虚构）"}',
        resultPreview: '{"status":"在营","members":42}' });
    } else if (i % 5 === 3) {
      msgs.push({ id: `c${i}`, kind: 'confirmation_pending', title: '待确认操作',
        description: '将向该企业发送对接请求（占位）' });
    } else {
      msgs.push({ id: `s${i}`, kind: 'system', text: '助手已暂停' });
    }
  }
  return msgs;
}

const params = new URLSearchParams(location.search);
const count = Number(params.get('mockMsgs') ?? 200);
const stream = params.get('stream') === '1';
const messages = buildMessages(count);
const lastId = `stream-tail`;

if (stream) {
  messages.push({ id: lastId, kind: 'assistant', text: '流式回答开始：', streaming: true });
}

const root = createRoot(document.getElementById('root')!);

function render(msgs: ChatMessage[]) {
  root.render(
    <StrictMode>
      <div style={{ height: '80vh', width: 640 }}>
        <AssistantChat
          messages={msgs}
          streamingMessageId={stream ? lastId : undefined}
          onCitationClick={(n) => console.log('citation', n)}
        />
      </div>
    </StrictMode>,
  );
}

render(messages);

if (stream) {
  // immutable append: only the LAST message object identity changes each tick
  let ticks = 0;
  const timer = setInterval(() => {
    ticks++;
    const cur = messages[messages.length - 1] as Extract<ChatMessage, { kind: 'assistant' }>;
    cur.text += `追加块 ${ticks}，**内容**继续。`;
    render([...messages]);
    if (ticks >= 120) clearInterval(timer);
  }, 100);
}
