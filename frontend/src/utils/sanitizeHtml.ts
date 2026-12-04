import DOMPurify from 'dompurify';

/**
 * Sanitizes untrusted HTML strings before rendering via dangerouslySetInnerHTML.
 */
export function sanitizeHtml(dirtyHtml?: string | null): string {
  if (!dirtyHtml) return '';
  return DOMPurify.sanitize(dirtyHtml, {
    USE_PROFILES: { html: true },
    FORBID_TAGS: ['script', 'style', 'iframe', 'object', 'embed', 'form'],
    FORBID_ATTR: ['onerror', 'onload', 'onclick', 'onmouseover'],
  });
}
