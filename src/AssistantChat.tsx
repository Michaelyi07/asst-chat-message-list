import { useCallback, useEffect, useRef, useState } from 'react';
import { List, useDynamicRowHeight } from 'react-window';
import type { ListImperativeAPI, RowComponentProps } from 'react-window';
import type { AssistantChatProps, ChatMessage } from './types';
import { nextFollowState } from './scroll';
import { MessageRow } from './messages/MessageRow';

/** Data passed to every row via rowProps (List re-renders rows when this object changes;
 *  inner MessageRow memo skips untouched rows). */
interface RowData {
  messages: ChatMessage[];
  streamingMessageId?: string;
  onCitationClick?: (n: number) => void;
  onRetry?: (messageId: string) => void;
  onRenderProbe?: (id: string) => void;
}

type ChatRowProps = RowComponentProps<RowData>;

function ChatRow({ index, style, ariaAttributes, messages, streamingMessageId, onCitationClick, onRetry, onRenderProbe }: ChatRowProps) {
  const message = messages[index];
  if (!message) return null;
  return (
    // MUST spread style (react-window positions rows absolutely through it)
    // and ariaAttributes (docs: identifies the element as a row for reliable
    // dynamic row-height measurement)
    <div style={style} {...ariaAttributes}>
      <MessageRow
        message={message}
        streaming={streamingMessageId === message.id}
        onCitationClick={onCitationClick}
        onRetry={onRetry}
        onRenderProbe={onRenderProbe}
      />
    </div>
  );
}

/**
 * AssistantChat — message-list region only (订单 §本单范围).
 * Props per order: messages、streamingMessageId、onCitationClick、onRetry.
 *
 * - Virtualized via react-window 2.x List + dynamic row heights.
 * - Streaming: untouched rows receive identical memo props -> only the last
 *   row re-renders while tokens arrive.
 * - Auto-scroll: pinned-to-bottom follows new content; scrolling up is never
 *   interrupted and a 「有新消息」 button appears instead.
 */
export function AssistantChat({
  messages,
  streamingMessageId,
  onCitationClick,
  onRetry,
  onRenderProbe,
}: AssistantChatProps & { onRenderProbe?: (id: string) => void }) {
  const listRef = useRef<ListImperativeAPI | null>(null);
  const [follow, setFollow] = useState(true);
  const followRef = useRef(follow);
  followRef.current = follow;
  const [showNewMessages, setShowNewMessages] = useState(false);
  const rowHeight = useDynamicRowHeight({ defaultRowHeight: 88 });

  const rowKey = useCallback((index: number) => messages[index]?.id ?? String(index), [messages]);

  const rowProps: RowData = {
    messages,
    streamingMessageId,
    onCitationClick,
    onRetry,
    onRenderProbe,
  };

  // direction-based follow tracking: programmatic scrollToRow emits scroll
  // events with large mid-flight gaps — a gap-only check misreads them as
  // "user scrolled up". Downward = keep/resume follow, upward = interrupt.
  const lastScrollTopRef = useRef(0);
  const onScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    const next = nextFollowState(followRef.current, lastScrollTopRef.current, el);
    lastScrollTopRef.current = next.scrollTop;
    setFollow(next.follow);
  }, []);

  // content changed: follow -> scroll last row into view; else -> 「有新消息」 button
  useEffect(() => {
    if (messages.length === 0) return;
    if (followRef.current) {
      listRef.current?.scrollToRow({ index: messages.length - 1, align: 'end', behavior: 'auto' });
    } else {
      setShowNewMessages(true);
    }
  }, [messages]);

  const jumpToLatest = useCallback(() => {
    setFollow(true);
    setShowNewMessages(false);
    listRef.current?.scrollToRow({ index: messages.length - 1, align: 'end', behavior: 'smooth' });
  }, [messages.length]);

  return (
    <div className="ac-root" data-testid="assistant-chat">
      <List
        listRef={listRef}
        rowComponent={ChatRow}
        rowCount={messages.length}
        rowHeight={rowHeight}
        rowKey={rowKey}
        rowProps={rowProps}
        onScroll={onScroll}
        overscanCount={6}
        style={{ height: '100%', width: '100%' }}
        className="ac-list"
      />
      {showNewMessages ? (
        <button type="button" className="ac-newmsg" data-testid="new-messages-btn"
          onClick={jumpToLatest}>有新消息</button>
      ) : null}
    </div>
  );
}
