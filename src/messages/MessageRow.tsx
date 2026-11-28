import { memo } from 'react';
import type { ChatMessage } from '../types';
import { UserMessage } from './UserMessage';
import { AssistantMessage } from './AssistantMessage';
import { ToolCallCard } from './ToolCallCard';
import { ConfirmationPlaceholder } from './ConfirmationPlaceholder';
import { SystemNotice } from './SystemNotice';
import { ErrorMessage } from './ErrorMessage';

export interface MessageRowProps {
  message: ChatMessage;
  streaming: boolean;
  onCitationClick?: (n: number) => void;
  onRetry?: (messageId: string) => void;
  /** render probe used by tests to prove untouched rows do not re-render */
  onRenderProbe?: (id: string) => void;
}

/**
 * One virtualized row: dispatches by message kind.
 * memo + primitive props: while tokens stream into the LAST message only,
 * untouched rows receive identical props and are skipped (订单：流式增量只重绘最后一条).
 */
export const MessageRow = memo(function MessageRow({
  message, streaming, onCitationClick, onRetry, onRenderProbe,
}: MessageRowProps) {
  onRenderProbe?.(message.id);
  switch (message.kind) {
    case 'user':
      return <UserMessage text={message.text} />;
    case 'assistant':
      return (
        <AssistantMessage
          text={message.text}
          citations={message.citations}
          streaming={streaming}
          onCitationClick={onCitationClick}
        />
      );
    case 'tool_call':
      return <ToolCallCard summary={message.summary} paramsPreview={message.paramsPreview}
        resultPreview={message.resultPreview} />;
    case 'confirmation_pending':
      return <ConfirmationPlaceholder title={message.title} description={message.description} />;
    case 'system':
      return <SystemNotice text={message.text} />;
    case 'error':
      return <ErrorMessage text={message.text} canRetry={message.canRetry}
        onRetry={onRetry ? () => onRetry(message.id) : undefined} />;
    default:
      return null;
  }
});
