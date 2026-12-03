import { DialogComponent } from '@theme/dialog';
import { changeLine } from '@theme/cart';
import { CartUpdateEvent, ThemeEvents } from '@theme/events';
import { replaceContent } from '@theme/section-renderer';

export const CART_SECTIONS = ['cart-drawer', 'cart-bubble'];

/**
 * @extends {DialogComponent<{ dialog: HTMLDialogElement, content: HTMLElement, status: HTMLElement }>}
 */
class CartDrawerComponent extends DialogComponent {
  requiredRefs = ['dialog', 'content', 'status'];

  connectedCallback() {
    super.connectedCallback();
    document.addEventListener(
      ThemeEvents.cartUpdate,
      (event) => this.#onCartUpdate(/** @type {CartUpdateEvent} */ (event)),
      {
        signal: this.signal,
      },
    );
  }

  /** @param {Event} event - From a button with `data-key` and `data-quantity`. */
  async changeQuantity(event) {
    const button = event.target instanceof Element ? event.target.closest('button') : null;
    const { key, quantity } = button?.dataset ?? {};
    if (!button || !key || quantity === undefined) return;

    this.refs.content.setAttribute('aria-busy', 'true');
    try {
      const cart = await changeLine(key, Number(quantity), CART_SECTIONS);
      document.dispatchEvent(
        new CartUpdateEvent({ sections: cart.sections, itemCount: cart.item_count }),
      );
    } catch (error) {
      this.refs.status.textContent = error instanceof Error ? error.message : String(error);
    } finally {
      this.refs.content.removeAttribute('aria-busy');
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
