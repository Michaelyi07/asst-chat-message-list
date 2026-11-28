/** Auto-scroll pin logic — pure helpers, unit-testable in jsdom (no layout engine). */

/** 距底 40px 内视为贴底（订单：用户停在底部时跟随新内容） */
export const PIN_THRESHOLD_PX = 40;
/** scrollTop 抖动容差（px） */
export const SCROLL_JITTER_PX = 2;

export function isPinnedToBottom(el: {
  scrollHeight: number;
  scrollTop: number;
  clientHeight: number;
}): boolean {
  return el.scrollHeight - el.scrollTop - el.clientHeight <= PIN_THRESHOLD_PX;
}

/**
 * Direction-based follow decision.
 *
 * Why direction, not gap-alone: the programmatic scrollToRow (follow mode)
 * itself emits scroll events whose intermediate positions are far from the
 * bottom — a gap-only check misreads them as "user scrolled up" and breaks
 * following right after mount/each streaming tick (observed in Chromium).
 * Downward scrolling keeps/resumes follow; upward scrolling interrupts.
 */
export function nextFollowState(
  prev: boolean,
  prevScrollTop: number,
  el: { scrollHeight: number; scrollTop: number; clientHeight: number },
): { follow: boolean; scrollTop: number } {
  const goingUp = el.scrollTop < prevScrollTop - SCROLL_JITTER_PX;
  let follow = prev;
  if (goingUp) follow = false;
  else if (isPinnedToBottom(el)) follow = true;
  return { follow, scrollTop: el.scrollTop };
}
