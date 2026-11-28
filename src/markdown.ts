/**
 * Restricted markdown -> sanitized HTML pipeline.
 *
 * Order constraints (订单原文):
 *  - Markdown 只渲染段落、列表、加粗、行内代码、表格
 *  - 链接只允许工作台内部路由（以 / 开头的相对路由），禁止原始 HTML
 *  - XSS 清洗：清洗必须放管线最后（DOMPurify foot-gun: 改写须在 sanitize 之前）
 *
 * Pipeline: marked(md) -> [n] citation sup replacement -> DOMPurify whitelist
 */
import DOMPurify from 'dompurify';
import { marked } from 'marked';

export const ALLOWED_TAGS = [
  'p', 'ul', 'ol', 'li', 'strong', 'em', 'code', 'pre',
  'table', 'thead', 'tbody', 'tr', 'th', 'td', 'br', 'sup', 'a',
] as const;

type SanitizeConfig = Parameters<typeof DOMPurify.sanitize>[1];

const SANITIZE_CFG: SanitizeConfig = {
  // NOTE: do NOT set USE_PROFILES — when present it IGNORES ALLOWED_TAGS/ATTR
  // (verified against 3.4.16: <b> survived because the html profile allowlist
  // was in effect). Pure ALLOWED_TAGS/ATTR whitelist below is exact.
  ALLOWED_TAGS: [...ALLOWED_TAGS],
  ALLOWED_ATTR: ['href', 'class', 'data-citation'],
  // data-citation must survive: DOMPurify's ALLOW_DATA_ATTR=false strips ALL
  // data-* attrs regardless of ALLOWED_ATTR (verified against 3.4.16 behavior),
  // so allow data-* and keep the injection surface harmless (values never read
  // except our own data-citation; no JS can attach via data attributes).
  ALLOW_DATA_ATTR: true,
  FORBID_ATTR: ['style'],
  FORBID_TAGS: ['script', 'style', 'iframe', 'object', 'embed', 'form'],
};

/** <a href> narrowed to internal relative routes only (starts with /, not //). */
const isInternalRoute = (href: string) => /^\/(?!\/)/.test(href);

let hooksInstalled = false;
function installHooks(): void {
  if (hooksInstalled) return;
  hooksInstalled = true;
  DOMPurify.addHook('beforeSanitizeAttributes', (node) => {
    if (node.tagName === 'A') node.setAttribute('data-int-link', '');
  });
  DOMPurify.addHook('afterSanitizeAttributes', (node) => {
    if (node.tagName !== 'A') return;
    const href = node.getAttribute('href') ?? '';
    if (!isInternalRoute(href)) node.removeAttribute('href');
    else node.setAttribute('rel', 'noopener noreferrer');
    node.removeAttribute('data-int-link');
  });
}

/** [3] -> <sup class="cite" data-citation="3">[3]</sup> — MUST run before sanitize. */
export function replaceCitationMarkers(html: string): string {
  return html.replace(/\[(\d{1,2})\]/g, (_m, n: string) =>
    `<sup class="cite" data-citation="${n}">[${n}]</sup>`);
}

/**
 * Escape bare [n] citation markers BEFORE marked.parse.
 *
 * Why: marked's reference-link tokenizer mis-consumes paragraphs containing
 * [n] when adjacent to link paragraphs (verified on marked 15.0.12: the whole
 * paragraph vanished). "\[n\]" renders as a literal "[n]" in HTML, which
 * replaceCitationMarkers then turns into the superscript.
 */
export function escapeCitationMarkers(markdown: string): string {
  return markdown.replace(/(?<!\\)\[(\d{1,2})\](?!\()/g, '\\[$1\\]');
}

/** Restricted markdown subset -> sanitized HTML string (safe for dangerouslySetInnerHTML). */
export function renderMarkdown(dirtyMarkdown: string): string {
  installHooks();
  const rawHtml = marked.parse(escapeCitationMarkers(dirtyMarkdown), { async: false, gfm: true }) as string;
  // RETURN_TRUSTED_TYPE is not enabled: sanitize returns a plain string
  return DOMPurify.sanitize(replaceCitationMarkers(rawHtml), SANITIZE_CFG) as unknown as string;
}
