import DOMPurify from 'dompurify';

/**
 * Sanitize user-generated HTML (e.g. TipTap rich text) before rendering
 * via dangerouslySetInnerHTML.
 */
export const sanitizeHtml = (html) => {
  if (!html) return '';
  return DOMPurify.sanitize(html, {
    USE_PROFILES: { html: true },
  });
};
