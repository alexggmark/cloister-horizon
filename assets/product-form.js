import { Component } from '@theme/component';
import { addToCart } from '@theme/cart';
import { CartUpdateEvent } from '@theme/events';

/**
 * Adds to cart without leaving the page, then opens the cart drawer. Without JS (or with the cart
 * set to "page"), the form posts to the cart as normal.
 * @extends {Component<{ form: HTMLFormElement, submit: HTMLButtonElement, error: HTMLElement }>}
 */
class ProductFormComponent extends Component {
  requiredRefs = ['form', 'submit', 'error'];

  /** @param {SubmitEvent} event */
  async submit(event) {
    if (!document.querySelector('cart-drawer-component')) return;
    event.preventDefault();
    if (this.refs.submit.getAttribute('aria-busy') === 'true') return;

    this.refs.submit.setAttribute('aria-busy', 'true');
    this.refs.error.textContent = '';
    try {
      const cart = await addToCart(new FormData(this.refs.form), ['cart-drawer', 'cart-bubble']);
      document.dispatchEvent(new CartUpdateEvent({ sections: cart.sections, openDrawer: true }));
    } catch (error) {
      this.refs.error.textContent = error instanceof Error ? error.message : String(error);
    } finally {
      this.refs.submit.removeAttribute('aria-busy');
    }
  }
}

customElements.define('product-form-component', ProductFormComponent);
