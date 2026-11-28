export interface ConfirmationPlaceholderProps {
  title?: string;
  description?: string;
}

/** 待确认卡占位：confirmation flow lands in a later工单; this card reserves the slot. */
export function ConfirmationPlaceholder({ title, description }: ConfirmationPlaceholderProps) {
  return (
    <div className="ac-row ac-row--confirm" data-testid="msg-confirmation">
      <div className="ac-confirm-card">
        <div className="ac-confirm-title">{title ?? '待确认操作'}</div>
        <div className="ac-confirm-desc">{description ?? '该操作需要您确认后执行'}</div>
        <div className="ac-confirm-actions">
          <button type="button" className="ac-btn" disabled>确认</button>
          <button type="button" className="ac-btn" disabled>取消</button>
        </div>
      </div>
    </div>
  );
}
