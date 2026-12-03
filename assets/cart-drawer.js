import { DialogComponent } from '@theme/dialog';
import { updateLines } from '@theme/cart';
import { CartUpdateEvent, ThemeEvents } from '@theme/events';
import { replaceContent } from '@theme/section-renderer';
import { debounce } from '@theme/utilities';

export const CART_SECTIONS = ['cart-drawer', 'cart-bubble'];

/**
 * @extends {DialogComponent<{ dialog: HTMLDialogElement, content: HTMLElement, status: HTMLElement }>}
 */
class CartDrawerComponent extends DialogComponent {
  requiredRefs = ['dialog', 'content', 'status'];

  /** @type {Map<string, number>} */
  #pending = new Map();
  #latest = 0;

  /** Waits for a pause in −/+ clicks, then sends every changed line together. */
  #flushSoon = debounce(() => this.#flush(), 300);

  connectedCallback() {
    super.connectedCallback();
    const { signal } = this;
    document.addEventListener(
      ThemeEvents.cartUpdate,
      (event) => this.#onCartUpdate(/** @type {CartUpdateEvent} */ (event)),
      { signal },
    );
    this.addEventListener(
      ThemeEvents.quantityChange,
      (event) => {
        const { key, quantity } = /** @type {import('@theme/events').QuantityChangeEvent} */ (event)
          .detail;
        if (!key) return;
        this.#pending.set(key, quantity);
        this.#flushSoon();
      },
      { signal },
    );
  }

  /** @param {Event} event - From a button with `data-key`. */
  removeLine(event) {
    const button = event.target instanceof Element ? event.target.closest('button') : null;
    const key = button?.dataset.key;
    if (!key) return;
    this.#pending.set(key, 0);
    this.#flush();
  }

  async #flush() {
    if (this.#pending.size === 0) return;
    const updates = Object.fromEntries(this.#pending);
    this.#pending.clear();
    // Cart changes aren't aborted (the server may already have applied them): only the newest response is used.
    const request = ++this.#latest;

    this.refs.content.setAttribute('aria-busy', 'true');
    try {
      const cart = await updateLines(updates, CART_SECTIONS);
      if (request !== this.#latest) return;
      document.dispatchEvent(
        new CartUpdateEvent({ sections: cart.sections, itemCount: cart.item_count }),
      );
    } catch (error) {
      if (request === this.#latest) {
        this.refs.status.textContent = error instanceof Error ? error.message : String(error);
      }
    } finally {
      if (request === this.#latest) this.refs.content.removeAttribute('aria-busy');
    }
  }

  /** @param {CartUpdateEvent} event */
  #onCartUpdate(event) {
    const html = event.detail.sections['cart-drawer'];
    if (html) {
      replaceContent(this.refs.content, html, '[ref="content"]');
      this.refs.status.textContent = this.dataset.updatedMessage ?? '';
    }
    if (event.detail.openDrawer) this.open();
    if (this.refs.dialog.open && !this.refs.dialog.contains(document.activeElement)) {
      this.refs.dialog.querySelector('button')?.focus({ preventScroll: true });
    }
  }
}

customElements.define('cart-drawer-component', CartDrawerComponent);
