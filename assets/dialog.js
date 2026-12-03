import { Component } from '@theme/component';

/**
 * A modal `<dialog ref="dialog">`. The browser handles focus trapping, Escape and returning focus;
 * this adds closing on a backdrop click. Scroll locking is in base.css.
 * @template {import('@theme/component').Refs & { dialog: HTMLDialogElement }} [T=import('@theme/component').Refs & { dialog: HTMLDialogElement }]
 * @extends {Component<T>}
 */
export class DialogComponent extends Component {
  requiredRefs = ['dialog'];

  connectedCallback() {
    super.connectedCallback();
    this.refs.dialog.addEventListener(
      'click',
      (event) => {
        if (event.target === this.refs.dialog) this.close();
      },
      { signal: this.signal },
    );
  }

  /** @param {Event} [event] */
  open(event) {
    event?.preventDefault();
    if (!this.refs.dialog.open) this.refs.dialog.showModal();
  }

  close() {
    this.refs.dialog.close();
  }
}

customElements.define('dialog-component', DialogComponent);
