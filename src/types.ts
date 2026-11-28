/** Message union for the AssistantChat message list (order §本单范围). */
export interface Citation {
  /** 1-based citation number rendered as [n] */
  n: number;
  title: string;
  updatedAt: string;
}

export interface UserMessage {
  id: string;
  kind: 'user';
  text: string;
}

export interface AssistantMessage {
  id: string;
  kind: 'assistant';
  /** markdown source (restricted subset: paragraphs/lists/bold/inline-code/tables) */
  text: string;
  citations?: Citation[];
  /** true while tokens are still arriving */
  streaming?: boolean;
}

export interface ToolCallMessage {
  id: string;
  kind: 'tool_call';
  /** read-only tool display name, e.g. 已查询：会员企业档案 */
  summary: string;
  paramsPreview: string;
  resultPreview: string;
}

export interface ConfirmationPendingMessage {
  id: string;
  kind: 'confirmation_pending';
  title?: string;
  description?: string;
}

export interface SystemNoticeMessage {
  id: string;
  kind: 'system';
  text: string;
}

export interface ErrorMessage {
  id: string;
  kind: 'error';
  text: string;
  /** when true and onRetry is provided, a 重试 button is rendered */
  canRetry?: boolean;
}

export type ChatMessage =
  | UserMessage
  | AssistantMessage
  | ToolCallMessage
  | ConfirmationPendingMessage
  | SystemNoticeMessage
  | ErrorMessage;

export interface AssistantChatProps {
  messages: ChatMessage[];
  /** id of the assistant message currently receiving streamed tokens */
  streamingMessageId?: string;
  onCitationClick?: (n: number) => void;
  onRetry?: (messageId: string) => void;
}
