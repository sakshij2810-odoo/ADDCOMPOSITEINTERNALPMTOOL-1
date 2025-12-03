import DOMPurify from 'dompurify';

export interface SanitizeOptions {
  /**
   * Allow specific HTML tags (default: common safe tags)
   */
  allowedTags?: string[];
  
  /**
   * Allow specific HTML attributes (default: common safe attributes)
   */
  allowedAttributes?: string[];
  
  /**
   * Allow external links to open in new window
   */
  allowTargetBlank?: boolean;
}

/**
 * Default configuration for HTML sanitization
 * Allows common formatting tags while preventing XSS attacks
 */
const DEFAULT_CONFIG: DOMPurify.Config = {
  ALLOWED_TAGS: [
    // Text formatting
    'p', 'br', 'span', 'div',
    'strong', 'b', 'em', 'i', 'u', 's', 'strike',
    'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
    
    // Lists
    'ul', 'ol', 'li',
    
    // Links and media (restricted)
    'a', 'img',
    
    // Tables
    'table', 'thead', 'tbody', 'tr', 'th', 'td',
    
    // Code and quotes
    'pre', 'code', 'blockquote',
  ],
  
  ALLOWED_ATTR: [
    'href', 'title', 'alt', 'src',
    'class', 'id',
    'width', 'height',
    'style', // Inline styles (DOMPurify will sanitize CSS)
  ],
  
  // Allow target="_blank" for external links
  ALLOW_UNKNOWN_PROTOCOLS: false,
  
  // Return a DOM node instead of HTML string for better performance
  RETURN_DOM: false,
  RETURN_DOM_FRAGMENT: false,
  
  // Keep whitespace
  KEEP_CONTENT: true,
};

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
  
  const config: DOMPurify.Config = { ...DEFAULT_CONFIG };
  
  // Apply custom options
  if (options?.allowedTags) {
    config.ALLOWED_TAGS = options.allowedTags;
  }
  
  if (options?.allowedAttributes) {
    config.ALLOWED_ATTR = options.allowedAttributes;
  }
  
  if (options?.allowTargetBlank) {
    // Add target and rel to allowed attributes for safe external links
    config.ALLOWED_ATTR = [...(config.ALLOWED_ATTR || []), 'target', 'rel'];
  }
  
  // Sanitize and return
  const clean = DOMPurify.sanitize(html, config as DOMPurify.Config);
  
  return clean;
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
