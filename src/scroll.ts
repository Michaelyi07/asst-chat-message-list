/** Auto-scroll pin logic — pure function, unit-testable in jsdom (no layout engine). */

/** 距底 40px 内视为贴底（订单：用户停在底部时跟随新内容，向上翻阅时不打断） */
export const PIN_THRESHOLD_PX = 40;

export function isPinnedToBottom(el: {
  scrollHeight: number;
  scrollTop: number;
  clientHeight: number;
}): boolean {
  return el.scrollHeight - el.scrollTop - el.clientHeight <= PIN_THRESHOLD_PX;
}
