export function SystemNotice({ text }: { text: string }) {
  return (
    <div className="ac-row ac-row--system" data-testid="msg-system">
      <span className="ac-system-text">{text}</span>
    </div>
  );
}
