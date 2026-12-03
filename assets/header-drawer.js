import { Component } from '@theme/component';
import { mediaQueryDesktop } from '@theme/utilities';

const SLIDE_DURATION = 450;

/**
 * The phone menu: slides in under the header. Categories drill into sub-panels, Escape steps back a
 * level, and the rest of the page is inert while it's open.
 * @extends {Component<{ main: HTMLElement, subpanels?: HTMLElement[] }>}
 */
class HeaderDrawerComponent extends Component {
  requiredRefs = ['main'];

  /** @type {number | undefined} */
  #resetTimer;

  connectedCallback() {
    super.connectedCallback();
    const { signal } = this;

    document.addEventListener(
      'keydown',
      (event) => {
        if (event.key !== 'Escape' || !this.isOpen) return;
        const sub = this.#activeSubpanel();
        if (sub) this.back();
        else {
          this.close();
          this.#toggle()?.focus();
        }
      },
      { signal },
    );
    mediaQueryDesktop.addEventListener('change', (event) => event.matches && this.close(), {
      signal,
    });
  }

  get isOpen() {
    return this.hasAttribute('data-open');
  }

  toggle() {
    if (this.isOpen) this.close();
    else this.open();
  }

  open() {
    clearTimeout(this.#resetTimer);
    this.setAttribute('data-open', '');
    this.inert = false;
    this.#setPageInert(true);
    this.#updateToggle(true);
  }

  close() {
    if (!this.isOpen) return;
    this.removeAttribute('data-open');
    this.inert = true;
    this.#setPageInert(false);
    this.#updateToggle(false);
    this.#resetTimer = setTimeout(() => {
      this.#show(null);
      this.refs.main.scrollTop = 0;
    }, SLIDE_DURATION);
  }

  /** @param {Event} event */
  showSubpanel(event) {
    const opener = event.target instanceof Element ? event.target.closest('[aria-controls]') : null;
    const id = opener?.getAttribute('aria-controls');
    if (!id) return;
    const sub = this.#show(id);
    if (!sub) return;
    sub.scrollTop = 0;
    sub.querySelector('button')?.focus({ preventScroll: true });
  }

  back() {
    const sub = this.#activeSubpanel();
    this.#show(null);
    if (sub)
      this.querySelector(`[aria-controls="${sub.id}"]`)
        ?.closest('button')
        ?.focus({ preventScroll: true });
  }

  /** @param {Event} event */
  openSearch(event) {
    event.preventDefault();
    this.close();
    const header = document.querySelector('header-component');
    if (header && 'openSearch' in header && typeof header.openSearch === 'function')
      header.openSearch();
  }

  /** @param {Event} event */
  followLink(event) {
    if (event.target instanceof Element && event.target.closest('a')) this.close();
  }

  /** @param {string | null} id */
  #show(id) {
    let active = null;
    for (const sub of this.refs.subpanels ?? []) {
      const isActive = sub.id === id;
      sub.toggleAttribute('data-active', isActive);
      sub.inert = !isActive;
      if (isActive) active = sub;
    }
    this.refs.main.toggleAttribute('data-behind', Boolean(active));
    this.refs.main.inert = Boolean(active);
    return active;
  }

  #activeSubpanel() {
    return this.refs.subpanels?.find((sub) => sub.hasAttribute('data-active')) ?? null;
  }

  #toggle() {
    return /** @type {HTMLButtonElement | null} */ (
      document.querySelector(`[aria-controls="${this.id}"]`)
    );
  }

  /** @param {boolean} open */
  #updateToggle(open) {
    const toggle = this.#toggle();
    if (!toggle) return;
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute(
      'aria-label',
      (open ? toggle.dataset.labelClose : toggle.dataset.labelOpen) ?? '',
    );
  }

  /** @param {boolean} inert */
  #setPageInert(inert) {
    const section = this.closest('.shopify-section');
    for (const element of document.body.children) {
      if (element === section || element.tagName === 'SCRIPT' || !(element instanceof HTMLElement))
        continue;
      element.inert = inert;
    }
    document.documentElement.toggleAttribute('data-scroll-locked', inert);
  }
}

customElements.define('header-drawer-component', HeaderDrawerComponent);
