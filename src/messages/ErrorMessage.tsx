export interface ErrorMessageProps {
  text: string;
  canRetry?: boolean;
  onRetry?: () => void;
}

/** Error message with optional 重试 button (订单：错误消息（带重试）). */
export function ErrorMessage({ text, canRetry, onRetry }: ErrorMessageProps) {
  return (
    <div className="ac-row ac-row--error" data-testid="msg-error">
      <span className="ac-error-text">{text}</span>
      {canRetry && onRetry ? (
        <button type="button" className="ac-btn ac-btn--retry" data-testid="retry-btn"
          onClick={onRetry}>重试</button>
      ) : null}
    </div>
  );
}
