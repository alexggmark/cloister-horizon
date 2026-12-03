import { Component } from '@theme/component';
import { QuantityChangeEvent } from '@theme/events';

/**
 * − / number input / +, kept within the input's min, max and step (the variant's quantity rules).
 * @extends {Component<{ input: HTMLInputElement, decrease: HTMLButtonElement, increase: HTMLButtonElement }>}
 */
class QuantitySelectorComponent extends Component {
  requiredRefs = ['input', 'decrease', 'increase'];

  connectedCallback() {
    super.connectedCallback();
    this.#updateButtons();
  }

  decrease() {
    this.#set(this.#value - this.#step);
  }

  increase() {
    this.#set(this.#value + this.#step);
  }

  /** Typed values are snapped to the rules when the input commits. */
  change() {
    this.#set(this.#value);
  }

  get #value() {
    return Number(this.refs.input.value) || this.#min;
  }

  get #min() {
    return Number(this.refs.input.min) || 0;
  }

  get #max() {
    return this.refs.input.max ? Number(this.refs.input.max) : Infinity;
  }

  get #step() {
    return Number(this.refs.input.step) || 1;
  }

  /** @param {number} next */
  #set(next) {
    const steps = Math.round((next - this.#min) / this.#step);
    const value = Math.min(this.#max, Math.max(this.#min, this.#min + steps * this.#step));
    const changed = String(value) !== this.dataset.value;

    this.refs.input.value = String(value);
    this.dataset.value = String(value);
    this.#updateButtons();
    if (changed)
      this.dispatchEvent(new QuantityChangeEvent({ quantity: value, key: this.dataset.key }));
  }

  #updateButtons() {
    this.dataset.value ??= String(this.#value);
    this.refs.decrease.disabled = this.#value - this.#step < this.#min;
    this.refs.increase.disabled = this.#value + this.#step > this.#max;
  }
}

customElements.define('quantity-selector-component', QuantitySelectorComponent);
