import { CartUpdateEvent } from '@theme/events';
import { debounce } from '@theme/utilities';

/**
 * @typedef {{ sections: Record<string, string>, item_count?: number }} CartResponse
 */

/**
 * @param {string} url
 * @param {FormData | Record<string, unknown>} body
 * @param {string[]} sections - Section ids to render in the same request.
 * @param {AbortSignal} [signal]
 * @returns {Promise<CartResponse>}
 */
async function post(url, body, sections, signal) {
  const isForm = body instanceof FormData;
  if (isForm) {
    body.set('sections', sections.join(','));
    body.set('sections_url', location.pathname);
  }

  const response = await fetch(url, {
    method: 'POST',
    headers: isForm
      ? { Accept: 'application/json' }
      : { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: isForm ? body : JSON.stringify({ ...body, sections, sections_url: location.pathname }),
    signal,
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.description || data.message || response.statusText);
  return data;
}

/**
 * @param {FormData} formData - A product form's data (`id`, `quantity`, properties).
 * @param {string[]} sections
 * @param {AbortSignal} [signal]
 */
export function addToCart(formData, sections, signal) {
  return post(`${Theme.routes.cart_add_url}.js`, formData, sections, signal);
}

/**
 * Sets several lines' quantities in one request.
 * @param {Record<string, number>} updates - Line item key → quantity (0 removes the line).
 * @param {string[]} sections
 * @param {AbortSignal} [signal]
 */
export function updateLines(updates, sections, signal) {
  return post(`${Theme.routes.cart_update_url}.js`, { updates }, sections, signal);
}

/**
 * Every section a cart change re-renders: the drawer, the bubble and any section on the page that
 * shows the cart (marked with `data-cart-section-id`).
 * @returns {string[]}
 */
export function cartSections() {
  const pageSections = [...document.querySelectorAll('[data-cart-section-id]')].map(
    (element) => /** @type {HTMLElement} */ (element).dataset.cartSectionId ?? '',
  );
  return ['cart-drawer', 'cart-bubble', ...pageSections.filter(Boolean)];
}

/**
 * Collects line quantity changes and sends them together after a pause in −/+ clicks, then
 * publishes the result as a `CartUpdateEvent`. Requests aren't aborted (the server may already
 * have applied them): only the newest response is used.
 */
export class LineUpdateQueue {
  /** @type {Map<string, number>} */
  #pending = new Map();
  #latest = 0;
  #flushSoon = debounce(() => this.flush(), 300);
  #region;
  #onError;

  /**
   * @param {() => HTMLElement} region - Marked `aria-busy` while a request runs.
   * @param {(message: string) => void} onError
   */
  constructor(region, onError) {
    this.#region = region;
    this.#onError = onError;
  }

  /**
   * @param {string} key - The line item key.
   * @param {number} quantity - 0 removes the line.
   * @param {boolean} [now] - Send without waiting for more changes.
   */
  set(key, quantity, now = false) {
    this.#pending.set(key, quantity);
    if (now) this.flush();
    else this.#flushSoon();
  }

  async flush() {
    if (this.#pending.size === 0) return;
    const updates = Object.fromEntries(this.#pending);
    this.#pending.clear();
    const request = ++this.#latest;
    const region = this.#region();

    region.setAttribute('aria-busy', 'true');
    try {
      const cart = await updateLines(updates, cartSections());
      if (request !== this.#latest) return;
      document.dispatchEvent(
        new CartUpdateEvent({ sections: cart.sections, itemCount: cart.item_count }),
      );
    } catch (error) {
      if (request === this.#latest)
        this.#onError(error instanceof Error ? error.message : String(error));
    } finally {
      if (request === this.#latest) region.removeAttribute('aria-busy');
    }
  }
}
