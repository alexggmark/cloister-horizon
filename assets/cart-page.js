import { Component } from '@theme/component';
import { LineUpdateQueue } from '@theme/cart';
import { ThemeEvents } from '@theme/events';
import { replaceContent } from '@theme/section-renderer';

/**
 * The cart page. Line changes go through the same queue as the drawer, and every cart update (from
 * here, the drawer or a product form) re-renders this section. Only the lines and totals are
 * swapped while the cart has items, so a half-typed order note survives.
 * @extends {Component<{ content: HTMLElement, status: HTMLElement, lines?: HTMLElement, totals?: HTMLElement }>}
 */
class CartPageComponent extends Component {
  requiredRefs = ['content', 'status'];

  #lines = new LineUpdateQueue(
    () => this.refs.content,
    (message) => this.#announce(message),
  );

  connectedCallback() {
    super.connectedCallback();
    const { signal } = this;
    document.addEventListener(
      ThemeEvents.cartUpdate,
      (event) => this.#render(/** @type {import('@theme/events').CartUpdateEvent} */ (event)),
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

  /**
   * Quantities are sent as they change, so only checkout submits the form.
   * @param {SubmitEvent} event
   */
  submit(event) {
    const submitter = event.submitter;
    if (submitter instanceof HTMLButtonElement && submitter.name === 'checkout') return;
    event.preventDefault();
    this.#lines.flush();
  }

  /** @param {import('@theme/events').CartUpdateEvent} event */
  #render(event) {
    const html = event.detail.sections[this.dataset.cartSectionId ?? ''];
    if (!html) return;

    const doc = new DOMParser().parseFromString(html, 'text/html');
    const hadFocus = this.contains(document.activeElement);
    const { lines, totals, content } = this.refs;

    if (lines && totals && doc.querySelector('[ref="lines"]')) {
      replaceContent(lines, doc, '[ref="lines"]');
      replaceContent(totals, doc, '[ref="totals"]');
    } else {
      replaceContent(content, doc, '[ref="content"]');
    }

    // A removed line takes focus with it: continue from the page title.
    if (hadFocus && !this.contains(document.activeElement)) {
      document.getElementById(this.dataset.titleId ?? '')?.focus();
    }
    this.#announce(this.dataset.updatedMessage ?? '');
  }

  /** @param {string} message */
  #announce(message) {
    this.refs.status.textContent = message;
  }
}

customElements.define('cart-page-component', CartPageComponent);
