import { DialogComponent } from '@theme/dialog';
import { LineUpdateQueue } from '@theme/cart';
import { ThemeEvents } from '@theme/events';
import { replaceContent } from '@theme/section-renderer';

/**
 * @extends {DialogComponent<{ dialog: HTMLDialogElement, content: HTMLElement, status: HTMLElement }>}
 */
class CartDrawerComponent extends DialogComponent {
  requiredRefs = ['dialog', 'content', 'status'];

  #lines = new LineUpdateQueue(
    () => this.refs.content,
    (message) => {
      this.refs.status.textContent = message;
    },
  );

  connectedCallback() {
    super.connectedCallback();
    const { signal } = this;
    document.addEventListener(
      ThemeEvents.cartUpdate,
      (event) => this.#onCartUpdate(/** @type {import('@theme/events').CartUpdateEvent} */ (event)),
      { signal },
    );
    this.addEventListener(
      ThemeEvents.quantityChange,
      (event) => {
        const { key, quantity } = /** @type {import('@theme/events').QuantityChangeEvent} */ (event)
          .detail;
        if (key) this.#lines.set(key, quantity);
      },
      { signal },
    );
  }

  /** @param {Event} event - From a cart line's remove link (`data-key`). */
  removeLine(event) {
    const link = event.target instanceof Element ? event.target.closest('[data-key]') : null;
    const key = link instanceof HTMLElement ? link.dataset.key : undefined;
    if (!key) return;
    event.preventDefault();
    this.#lines.set(key, 0, true);
  }

  /** @param {import('@theme/events').CartUpdateEvent} event */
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
