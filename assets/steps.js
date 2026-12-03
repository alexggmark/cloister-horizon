import { Component } from '@theme/component';

/**
 * "How it's made": one step open at a time. The open step's progress line fills (CSS), and when it
 * finishes the next step opens. The line is paused off screen, on hover and during keyboard use,
 * and hidden under reduced motion, so nothing advances on its own then.
 * @extends {Component<{ buttons: HTMLButtonElement[] }>}
 */
class StepsComponent extends Component {
  requiredRefs = ['buttons'];

  connectedCallback() {
    super.connectedCallback();
    const { signal } = this;

    this.addEventListener(
      'animationend',
      (event) => {
        const buttons = this.refs.buttons;
        const current = buttons.findIndex((button) => button.ariaExpanded === 'true');
        if (event.animationName === 'step-progress' && current !== -1) {
          this.#open((current + 1) % buttons.length);
        }
      },
      { signal },
    );

    if (!this.refs.buttons.some((button) => button.ariaExpanded === 'true')) this.#open(0);

    const observer = new IntersectionObserver(
      ([entry]) => this.toggleAttribute('data-in-view', entry?.isIntersecting),
      { threshold: 0.4 },
    );
    observer.observe(this);
    signal.addEventListener('abort', () => observer.disconnect());
  }

  /** @param {Event} event */
  select(event) {
    const button = event.target instanceof Element && event.target.closest('button');
    if (button) this.#open(this.refs.buttons.indexOf(/** @type {HTMLButtonElement} */ (button)));
  }

  /** @param {number} index */
  #open(index) {
    this.refs.buttons.forEach((button, i) => {
      button.ariaExpanded = String(i === index);
    });
  }
}

customElements.define('steps-component', StepsComponent);
