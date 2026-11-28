import { useMemo, useState } from 'react';
import { Popup } from 'tdesign-react';
import { renderMarkdown } from '../markdown';
import type { Citation } from '../types';

export interface AssistantMessageProps {
  text: string;
  citations?: Citation[];
  streaming?: boolean;
  onCitationClick?: (n: number) => void;
}

/**
 * Assistant answer: sanitized markdown + clickable citation superscripts with
 * hover source popup + fixed disclaimer (订单原文：每条助手回答底部固定显示).
 */
export function AssistantMessage({ text, citations, streaming, onCitationClick }: AssistantMessageProps) {
  // sanitize LAST in the pipeline (foot-gun: post-sanitize mutation voids it);
  // memoized on content so streaming re-renders only re-clean the changed row.
  const html = useMemo(() => renderMarkdown(text), [text]);
  const [hoverN, setHoverN] = useState<number | null>(null);
  const citationByN = useMemo(() => new Map((citations ?? []).map((c) => [c.n, c])), [citations]);
  const hoverCitation = hoverN != null ? citationByN.get(hoverN) : undefined;

  const onBodyClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const sup = (e.target as HTMLElement).closest('sup.cite');
    if (sup && onCitationClick) onCitationClick(Number(sup.getAttribute('data-citation')));
  };
  const onBodyHover = (e: React.MouseEvent<HTMLDivElement>) => {
    const sup = (e.target as HTMLElement).closest('sup.cite');
    setHoverN(sup ? Number(sup.getAttribute('data-citation')) : null);
  };

  return (
    <div className="ac-row ac-row--assistant" data-testid="msg-assistant">
      <div
        className="ac-md"
        data-testid="msg-body"
        onClick={onBodyClick}
        onMouseOver={onBodyHover}
        onMouseLeave={() => setHoverN(null)}
        dangerouslySetInnerHTML={{ __html: html }}
      />
      {streaming ? <span className="ac-streaming" data-testid="streaming-indicator" /> : null}
      {hoverCitation ? (
        <Popup
          visible
          placement="top"
          attach="body"
          overlayClassName="ac-cite-popup"
          content={<span>{hoverCitation.title} · 更新于 {hoverCitation.updatedAt}</span>}
        >
          <span />
        </Popup>
      ) : null}
      <div className="ac-disclaimer" data-testid="ai-disclaimer">AI 生成，仅供内部参考</div>
    </div>
  );
}
