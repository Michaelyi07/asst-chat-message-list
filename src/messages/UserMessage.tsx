export function UserMessage({ text }: { text: string }) {
  return (
    <div className="ac-row ac-row--user" data-testid="msg-user">
      <div className="ac-user-bubble">{text}</div>
    </div>
  );
}
