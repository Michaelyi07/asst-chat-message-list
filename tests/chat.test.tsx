/** AC-3/AC-4 + message kinds + streaming redraw proof */
import { describe, expect, it, vi } from 'vitest';
import { render, fireEvent } from '@testing-library/react';
import './mockVirtualList';
import { AssistantChat } from '../src/AssistantChat';
import { isPinnedToBottom } from '../src/scroll';
import type { ChatMessage } from '../src/types';

function baseMessages(): ChatMessage[] {
  return [
    { id: 'u1', kind: 'user', text: '帮我查一下晨曦科技的联系方式' },
    {
      id: 'a1', kind: 'assistant',
      text: '已查到 **晨曦科技** 的档案，联系人见引用 [1]。',
      citations: [{ n: 1, title: '会员企业档案：晨曦科技（虚构）', updatedAt: '2026-11-26' }],
    },
    {
      id: 't1', kind: 'tool_call', summary: '已查询：会员企业档案',
      paramsPreview: '{"org_name": "晨曦科技"}',
      resultPreview: '{"contact": "张三（虚构）", "phone": "166****1234"}',
    },
    { id: 'c1', kind: 'confirmation_pending', title: '待确认操作', description: '将发送对接请求' },
    { id: 's1', kind: 'system', text: '助手已暂停' },
    { id: 'e1', kind: 'error', text: '模型网关超时', canRetry: true },
  ];
}

describe('AC-4 disclaimer', () => {
  it('every assistant answer shows the fixed disclaimer', () => {
    const msgs: ChatMessage[] = [
      ...baseMessages(),
      { id: 'a2', kind: 'assistant', text: '第二条回答' },
    ];
    const { getAllByTestId } = render(<AssistantChat messages={msgs} />);
    const rows = getAllByTestId('msg-assistant');
    expect(rows.length).toBe(2);
    const disclaimers = getAllByTestId('ai-disclaimer');
    expect(disclaimers.length).toBe(2);
    disclaimers.forEach((d: HTMLElement) => expect(d.textContent).toBe('AI 生成，仅供内部参考'));
  });
});

describe('message kinds render', () => {
  it('user/assistant/tool/confirmation/system/error all render', () => {
    const { getByTestId } = render(<AssistantChat messages={baseMessages()} />);
    expect(getByTestId('msg-user')).toBeInTheDocument();
    expect(getByTestId('msg-assistant')).toBeInTheDocument();
    expect(getByTestId('msg-tool')).toBeInTheDocument();
    expect(getByTestId('tool-summary')).toHaveTextContent('已查询：会员企业档案');
    expect(getByTestId('msg-confirmation')).toBeInTheDocument();
    expect(getByTestId('msg-system')).toHaveTextContent('助手已暂停');
    expect(getByTestId('msg-error')).toBeInTheDocument();
  });

  it('tool card expands to show params and result preview', () => {
    const { getByTestId } = render(<AssistantChat messages={baseMessages()} />);
    // TDesign Collapse keeps content mounted; collapsed state is marked by the
    // --collapsed modifier class (jsdom runs no transitions, so inspect class)
    const bodyEl = () => getByTestId('tool-params').closest('.t-collapse-panel__body') as HTMLElement;
    expect(bodyEl().className).toContain('collapsed');
    fireEvent.click(getByTestId('tool-summary'));
    expect(getByTestId('tool-params')).toHaveTextContent('晨曦科技');
    expect(bodyEl().className).not.toContain('collapsed');
  });

  it('error retry button invokes onRetry with the message id', () => {
    const onRetry = vi.fn();
    const { getByTestId } = render(<AssistantChat messages={baseMessages()} onRetry={onRetry} />);
    fireEvent.click(getByTestId('retry-btn'));
    expect(onRetry).toHaveBeenCalledWith('e1');
  });
});

describe('streaming redraws only the last row', () => {
  it('untouched rows skip re-render when streaming text grows', () => {
    const probes: string[] = [];
    const onRenderProbe = (id: string) => probes.push(id);
    const msgs: ChatMessage[] = [
      { id: 'u1', kind: 'user', text: 'q' },
      { id: 'a1', kind: 'assistant', text: 'partial' },
    ];
    const { rerender } = render(
      <AssistantChat messages={msgs} streamingMessageId="a1" onRenderProbe={onRenderProbe} />,
    );
    const afterFirst = probes.filter((id) => id === 'u1').length;
    const grown: ChatMessage[] = [
      msgs[0],
      { id: 'a1', kind: 'assistant', text: 'partial answer continued...' },
    ];
    rerender(
      <AssistantChat messages={grown} streamingMessageId="a1" onRenderProbe={onRenderProbe} />,
    );
    // first row rendered exactly once across both renders (memo skip)
    expect(probes.filter((id) => id === 'u1').length).toBe(afterFirst);
  });
});

describe('AC-3 auto-scroll pin logic', () => {
  it('isPinnedToBottom threshold: within 40px counts as pinned', () => {
    expect(isPinnedToBottom({ scrollHeight: 1000, scrollTop: 600, clientHeight: 400 })).toBe(true); // 0 gap
    expect(isPinnedToBottom({ scrollHeight: 1000, scrollTop: 570, clientHeight: 400 })).toBe(true); // 30px gap
    expect(isPinnedToBottom({ scrollHeight: 1000, scrollTop: 500, clientHeight: 400 })).toBe(false); // 100px gap
  });

  it('scrolling up stops follow: new content shows 「有新消息」 button instead of autoscroll', () => {
    const msgs = baseMessages();
    const { rerender, getByTestId, queryByTestId } = render(<AssistantChat messages={msgs} />);

    // real interaction: first scroll DOWN (e.g. programmatic follow), then UP
    const scroller = getByTestId('assistant-chat').querySelector('div.ac-list') as HTMLElement;
    expect(scroller).not.toBeNull();
    const metrics = { value: { sh: 2000, ch: 500 } };
    Object.defineProperty(scroller, 'scrollHeight', { get: () => metrics.value.sh, configurable: true });
    Object.defineProperty(scroller, 'clientHeight', { get: () => metrics.value.ch, configurable: true });
    let st = 0;
    Object.defineProperty(scroller, 'scrollTop', {
      get: () => st, set: (v: number) => { st = v; }, configurable: true,
    });

    // down-scroll towards bottom (gap still 700 — not pinned, direction down keeps follow)
    st = 800; fireEvent.scroll(scroller);
    // user scrolls UP → follow interrupted
    st = 200; fireEvent.scroll(scroller);

    // new message arrives while unpinned
    const grown: ChatMessage[] = [...msgs, { id: 'u2', kind: 'user', text: '第二条' }];
    rerender(<AssistantChat messages={grown} />);
    expect(getByTestId('new-messages-btn')).toHaveTextContent('有新消息');

    // click -> jump to latest, button disappears
    fireEvent.click(getByTestId('new-messages-btn'));
    expect(queryByTestId('new-messages-btn')).toBeNull();
  });

  it('pinned user keeps following: no button on new content', () => {
    const msgs = baseMessages();
    const { rerender, getByTestId, queryByTestId } = render(<AssistantChat messages={msgs} />);
    const scroller = getByTestId('assistant-chat').querySelector('div.ac-list') as HTMLElement;
    Object.defineProperty(scroller, 'scrollHeight', { value: 900, configurable: true });
    Object.defineProperty(scroller, 'clientHeight', { value: 500, configurable: true });
    let st = 0;
    Object.defineProperty(scroller, 'scrollTop', {
      get: () => st, set: (v: number) => { st = v; }, configurable: true,
    });
    st = 400; fireEvent.scroll(scroller); // down-scroll, gap = 0 -> pinned, follow kept
    rerender(<AssistantChat messages={[...msgs, { id: 'u2', kind: 'user', text: '第二条' }]} />);
    expect(queryByTestId('new-messages-btn')).toBeNull();
  });

  it('programmatic downward scroll mid-flight does NOT break follow (regression)', () => {
    const msgs = baseMessages();
    const { rerender, getByTestId, queryByTestId } = render(<AssistantChat messages={msgs} />);
    const scroller = getByTestId('assistant-chat').querySelector('div.ac-list') as HTMLElement;
    Object.defineProperty(scroller, 'scrollHeight', { value: 20000, configurable: true });
    Object.defineProperty(scroller, 'clientHeight', { value: 576, configurable: true });
    let st = 0;
    Object.defineProperty(scroller, 'scrollTop', {
      get: () => st, set: (v: number) => { st = v; }, configurable: true,
    });
    // simulated scrollToRow fly-through: big downward jumps with huge gaps
    st = 8000; fireEvent.scroll(scroller);
    st = 16000; fireEvent.scroll(scroller);
    st = 19424; fireEvent.scroll(scroller); // bottom
    rerender(<AssistantChat messages={[...msgs, { id: 'u2', kind: 'user', text: '第二条' }]} />);
    expect(queryByTestId('new-messages-btn')).toBeNull(); // follow never broke
  });
});
