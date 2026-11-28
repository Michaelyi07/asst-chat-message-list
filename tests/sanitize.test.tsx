/** AC-1: 含 script 标签与 javascript: 链接的虚构消息被清洗，渲染结果中没有可执行内容 */
import { describe, expect, it, vi } from 'vitest';
import { render } from '@testing-library/react';
import './mockVirtualList';
import { renderMarkdown, replaceCitationMarkers } from '../src/markdown';
import { AssistantChat } from '../src/AssistantChat';
import type { ChatMessage } from '../src/types';

const XSS_MESSAGE: ChatMessage[] = [
  {
    id: 'm1',
    kind: 'assistant',
    text: [
      '正常段落 **加粗** 与 `code`。',
      '<script>window.__pwned = 1;</script>',
      '<img src=x onerror="alert(1)">',
      '[外部链接](https://evil.example.com)',
      '[坏链接](javascript:alert(1))',
      '<iframe src="https://evil.example.com"></iframe>',
      '<div style="background:url(javascript:alert(1))">styled</div>',
      '<table><tr><td>表格保留</td></tr></table>',
      '[内部路由](/workbench/members)',
      '引用 [1] 与 [2]',
    ].join('\n\n'),
    citations: [
      { n: 1, title: '会员企业档案（虚构）', updatedAt: '2026-11-20' },
      { n: 2, title: 'SOP 实例索引（虚构）', updatedAt: '2026-11-25' },
    ],
  },
];

describe('AC-1 XSS sanitize', () => {
  it('renderMarkdown drops script/iframe/style/handlers entirely', () => {
    const html = renderMarkdown('<script>alert(1)</script><iframe src="x"></iframe><b>ok</b>');
    expect(html).not.toContain('<script');
    expect(html).not.toContain('iframe');
    // <b> is not in the allowlist (strong/em only) -> tag stripped, text kept
    expect(html).not.toContain('<b>');
    expect(html).toContain('ok');
  });
});

describe('AC-1 end-to-end through AssistantChat', () => {
  it('renders no executable content for script tags and javascript: links', () => {
    const { getByTestId } = render(
      <AssistantChat messages={XSS_MESSAGE} />,
    );
    const body = getByTestId('msg-body');
    const html = body.innerHTML;
    // no executable elements or URI schemes survive
    expect(html).not.toContain('<script');
    expect(html).not.toContain('javascript:');
    expect(html).not.toContain('onerror');
    expect(html).not.toContain('iframe');
    expect(html).not.toContain('http://evil.example.com');
    expect(html).not.toContain('https://evil.example.com');
    // markdown subset survives: table kept, bold kept, internal route kept
    expect(body.querySelector('table')).not.toBeNull();
    expect(body.querySelector('strong')).not.toBeNull();
    const internal = body.querySelector('a[href="/workbench/members"]');
    expect(internal).not.toBeNull();
    // external/evil anchors are stripped of href
    expect(body.querySelector('a[href^="javascript:"]')).toBeNull();
    // citation superscripts still clickable
    const sups = body.querySelectorAll('sup.cite');
    expect(sups.length).toBe(2);
  });

  it('citation click passes the number to onCitationClick', () => {
    const onCitationClick = vi.fn();
    const { getByTestId, getAllByTestId } = render(
      <AssistantChat messages={XSS_MESSAGE} onCitationClick={onCitationClick} />,
    );
    getByTestId('assistant-chat'); // mounted
    const sups = getAllByTestId('msg-body')[0].querySelectorAll('sup.cite');
    (sups[1] as HTMLElement).click();
    expect(onCitationClick).toHaveBeenCalledWith(2);
  });
});

describe('citation marker replacement (pre-sanitize order guard)', () => {
  it('replaces [n] with sup carrying data-citation', () => {
    const out = replaceCitationMarkers('见 [12] 与 [3]。');
    expect(out).toContain('<sup class="cite" data-citation="12">[12]</sup>');
    expect(out).toContain('<sup class="cite" data-citation="3">[3]</sup>');
  });
});
