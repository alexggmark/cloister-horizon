/**
 * @param {string} url - A storefront URL; `section_id` is added to it.
 * @param {string} sectionId
 * @param {AbortSignal} [signal]
 */
export async function fetchSection(url, sectionId, signal) {
  const target = new URL(url, location.origin);
  target.searchParams.set('section_id', sectionId);
  const response = await fetch(target, { signal });
  if (!response.ok) throw new Error(`Section ${sectionId} failed to render (${response.status})`);
  return response.text();
}

/**
 * Replaces `target`'s children with those of the element matching `selector` in `html`,
 * keeping keyboard focus on the element with the same id when there is one.
 * @param {Element} target
 * @param {string | Document} html - Pass a parsed Document when replacing several parts.
 * @param {string} selector
 */
export function replaceContent(target, html, selector) {
  const doc = typeof html === 'string' ? new DOMParser().parseFromString(html, 'text/html') : html;
  const source = doc.querySelector(selector);
  if (!source) return;

  const focusedId = target.contains(document.activeElement) ? document.activeElement?.id : null;
  target.replaceChildren(...source.childNodes);
  if (focusedId) document.getElementById(focusedId)?.focus({ preventScroll: true });
}
