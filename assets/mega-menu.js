import { Component } from '@theme/component';

const INTENT_DELAY = 90;

/**
 * Category list on the left; hovering or focusing a category shows its links on the right.
 * The short delay stops a diagonal mouse sweep from flicking through every category.
 * @extends {Component<{ parents: HTMLAnchorElement[], views: HTMLElement[] }>}
 */
class MegaMenuComponent extends Component {
  requiredRefs = ['views'];

  /** @type {number | undefined} */
  #intentTimer;

  connectedCallback() {
    super.connectedCallback();
    const { signal } = this;

    for (const parent of this.refs.parents ?? []) {
      parent.addEventListener(
        'pointerenter',
        () => {
          clearTimeout(this.#intentTimer);
          this.#intentTimer = setTimeout(() => this.show(parent.dataset.view), INTENT_DELAY);
        },
        { signal },
      );
      parent.addEventListener('pointerleave', () => clearTimeout(this.#intentTimer), { signal });
      parent.addEventListener('focus', () => this.show(parent.dataset.view), { signal });
    }
    this.addEventListener('mega-menu:reset', () => this.show(this.refs.views[0]?.id), { signal });
  }

  /** @param {string | undefined} id */
  show(id) {
    for (const view of this.refs.views) {
      const active = view.id === id;
      view.toggleAttribute('data-active', active);
      view.inert = !active;
    }
    for (const parent of this.refs.parents ?? []) {
      parent.setAttribute('aria-current', String(parent.dataset.view === id));
    }
  }
}

customElements.define('mega-menu-component', MegaMenuComponent);
