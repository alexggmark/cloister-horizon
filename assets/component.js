/**
 * @typedef {Record<string, HTMLElement | HTMLElement[] | undefined>} Refs
 */

/**
 * Base class for the theme's custom elements.
 * - `ref="name"` children are collected in `this.refs.name`; `ref="name[]"` collects an array.
 * - `on:click="/method"` calls `method(event)` on the closest component; `on:click="#id/method"`
 *   calls it on the component with that id.
 * @template {Refs} [T=Refs]
 */
export class Component extends HTMLElement {
  /** @type {string[]} */
  requiredRefs = [];

  /** @type {T} */
  refs = /** @type {T} */ ({});

  #controller = new AbortController();
  #observer = new MutationObserver(() => this.updateRefs());

  /** Aborted on disconnect: pass to every listener the component adds. */
  get signal() {
    return this.#controller.signal;
  }

  connectedCallback() {
    if (this.#controller.signal.aborted) this.#controller = new AbortController();
    this.updateRefs();
    this.#observer.observe(this, { childList: true, subtree: true });
  }

  disconnectedCallback() {
    this.#controller.abort();
    this.#observer.disconnect();
  }

  updateRefs() {
    /** @type {Record<string, HTMLElement | HTMLElement[]>} */
    const refs = {};

    for (const element of this.querySelectorAll('[ref]')) {
      if (!(element instanceof HTMLElement) || owningComponent(element) !== this) continue;

      const name = element.getAttribute('ref') ?? '';
      if (name.endsWith('[]')) {
        const key = name.slice(0, -2);
        const list = refs[key];
        refs[key] = Array.isArray(list) ? [...list, element] : [element];
      } else {
        refs[name] = element;
      }
    }

    const missing = this.requiredRefs.filter((name) => !(name in refs));
    if (missing.length) console.error(`${this.localName} is missing refs: ${missing.join(', ')}`);

    this.refs = /** @type {T} */ (refs);
  }
}

/**
 * @param {Element} element
 * @returns {Component | null}
 */
function owningComponent(element) {
  let parent = element.parentElement;
  // Checks the tag too: a nested component may not be upgraded yet when its parent connects.
  while (parent && !(parent instanceof Component) && !parent.localName.endsWith('-component')) {
    parent = parent.parentElement;
  }
  return /** @type {Component | null} */ (parent);
}

const DELEGATED_EVENTS = ['click', 'change', 'input', 'submit', 'keydown', 'focusin', 'focusout'];

/** @param {Event} event */
function dispatchDeclarativeEvent(event) {
  if (!(event.target instanceof Element)) return;

  const attribute = `on:${event.type}`;
  const source = event.target.closest(`[on\\:${event.type}]`);
  const value = source?.getAttribute(attribute);
  if (!source || !value) return;

  const [selector, method] = value.split('/');
  const component = selector
    ? document.querySelector(selector)
    : source instanceof Component
      ? source
      : owningComponent(source);
  const handler =
    component &&
    /** @type {Record<string, unknown>} */ (/** @type {unknown} */ (component))[method];

  if (typeof handler === 'function') handler.call(component, event);
  else console.error(`No method "${method}" for ${attribute}="${value}"`);
}

for (const type of DELEGATED_EVENTS) document.addEventListener(type, dispatchDeclarativeEvent);
