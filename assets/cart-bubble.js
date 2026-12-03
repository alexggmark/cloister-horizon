import { ThemeEvents } from '@theme/events';
import { replaceContent } from '@theme/section-renderer';

class CartBubbleComponent extends HTMLElement {
  #controller = new AbortController();

  connectedCallback() {
    document.addEventListener(
      ThemeEvents.cartUpdate,
      (event) => {
        const html = /** @type {import('@theme/events').CartUpdateEvent} */ (event).detail.sections[
          'cart-bubble'
        ];
        if (html) replaceContent(this, html, 'cart-bubble-component');
      },
      { signal: this.#controller.signal },
    );
  }

  disconnectedCallback() {
    this.#controller.abort();
  }
}

customElements.define('cart-bubble-component', CartBubbleComponent);
