import DOMPurify from 'dompurify';

export interface SanitizeOptions {
  allowedTags?: string[];
  allowedAttributes?: string[];
  allowTargetBlank?: boolean;
}

const DEFAULT_ALLOWED_TAGS = [
  'p', 'br', 'span', 'div',
  'strong', 'b', 'em', 'i', 'u', 's', 'strike',
  'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
  'ul', 'ol', 'li',
  'a', 'img',
  'table', 'thead', 'tbody', 'tr', 'th', 'td',
  'pre', 'code', 'blockquote',
];

const DEFAULT_ALLOWED_ATTR = [
  'href', 'title', 'alt', 'src',
  'class', 'id',
  'width', 'height',
  'style',
];

/**
 * Sanitizes HTML content to prevent XSS attacks while preserving safe formatting
 * 
 * @param html - Raw HTML string (potentially unsafe)
 * @param options - Custom sanitization options
 * @returns Safe HTML string
 * 
 * @example
 * ```typescript
 * const userInput = '<script>alert("XSS")</script><p>Hello <b>World</b></p>';
 * const safe = sanitizeHtml(userInput);
 * // Returns: '<p>Hello <b>World</b></p>'
 * ```
 */
export function sanitizeHtml(html: string | null | undefined, options?: SanitizeOptions): string {
  if (!html) return '';
  
  const allowedTags = options?.allowedTags || DEFAULT_ALLOWED_TAGS;
  let allowedAttr = options?.allowedAttributes || DEFAULT_ALLOWED_ATTR;
  
  if (options?.allowTargetBlank) {
    allowedAttr = [...allowedAttr, 'target', 'rel'];
  }
  
  const result = DOMPurify.sanitize(html, {
    ALLOWED_TAGS: allowedTags,
    ALLOWED_ATTR: allowedAttr,
  });
  
  return typeof result === 'string' ? result : String(result);
}

/**
 * Sanitizes HTML for rich text editor content (more permissive)
 * Suitable for work package descriptions, wiki pages, etc.
 */
export function sanitizeRichText(html: string | null | undefined): string {
  return sanitizeHtml(html, {
    allowTargetBlank: true,
  });
}

/**
 * Sanitizes HTML for plain text-like content (more restrictive)
 * Suitable for comments, chat messages, etc.
 */
export function sanitizePlainText(html: string | null | undefined): string {
  return sanitizeHtml(html, {
    allowedTags: ['p', 'br', 'strong', 'b', 'em', 'i', 'a'],
    allowedAttributes: ['href', 'title'],
  });
}
