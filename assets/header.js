import { Component } from '@theme/component';

const CLOSE_DELAY = 150;

/**
 * Sticky header with slide-down panels (mega menus and search). Each trigger is a button with
 * `aria-controls` pointing at its panel. Panels open on mouse hover or click; only one is open at a
 * time. Also publishes its height as `--header-height`.
 * @extends {Component<{ triggers: HTMLButtonElement[], panels: HTMLElement[], links?: HTMLElement[], backdrop: HTMLElement }>}
 */
class HeaderComponent extends Component {
  requiredRefs = ['backdrop'];

  /** @type {HTMLElement | null} */
  #openPanel = null;
  /** @type {number | undefined} */
  #closeTimer;

  connectedCallback() {
    super.connectedCallback();
    const { signal } = this;

    new ResizeObserver(([entry]) => {
      const height = entry.borderBoxSize[0].blockSize;
      document.documentElement.style.setProperty('--header-height', `${Math.round(height)}px`);
    }).observe(this.querySelector('.header__bar') ?? this);

    for (const trigger of this.refs.triggers ?? []) {
      trigger.addEventListener(
        'pointerenter',
        (event) => this.#onMouse(event, () => this.open(trigger)),
        { signal },
      );
      trigger.addEventListener(
        'pointerleave',
        (event) => this.#onMouse(event, () => this.#closeSoon()),
        { signal },
      );
    }
    for (const panel of this.refs.panels ?? []) {
      panel.addEventListener(
        'pointerenter',
        (event) => this.#onMouse(event, () => clearTimeout(this.#closeTimer)),
        { signal },
      );
      panel.addEventListener(
        'pointerleave',
        (event) => this.#onMouse(event, () => this.#closeSoon()),
        { signal },
      );
      panel.addEventListener('focusout', (event) => this.#onFocusOut(event, panel), { signal });
    }
    for (const link of this.refs.links ?? []) {
      link.addEventListener(
        'pointerenter',
        (event) => this.#onMouse(event, () => this.#closeUnlessInUse()),
        { signal },
      );
    }

    document.addEventListener(
      'keydown',
      (event) => {
        if (event.key !== 'Escape' || !this.#openPanel) return;
        const trigger = this.#triggerFor(this.#openPanel);
        this.close();
        trigger?.focus();
      },
      { signal },
    );
  }

  /** @param {Event} event */
  toggle(event) {
    const trigger = /** @type {HTMLButtonElement | null} */ (
      event.target instanceof Element ? event.target.closest('[aria-controls]') : null
    );
    if (!trigger) return;

    const panel = this.#panelFor(trigger);
    if (panel && panel === this.#openPanel && !this.#isSearch(panel)) {
      this.close();
      return;
    }
    this.open(trigger);
    if (panel && this.#isSearch(panel)) searchInput(panel)?.focus({ preventScroll: true });
  }

  /** @param {HTMLElement} trigger */
  open(trigger) {
    clearTimeout(this.#closeTimer);
    const panel = this.#panelFor(trigger);
    if (!panel || panel === this.#openPanel) return;

    this.close();
    this.#openPanel = panel;
    panel.inert = false;
    panel.setAttribute('data-open', '');
    trigger.setAttribute('aria-expanded', 'true');
    this.refs.backdrop.setAttribute('data-open', '');
    panel.querySelector('mega-menu-component')?.dispatchEvent(new Event('mega-menu:reset'));
  }

  close() {
    clearTimeout(this.#closeTimer);
    const panel = this.#openPanel;
    if (!panel) return;

    this.#openPanel = null;
    panel.inert = true;
    panel.removeAttribute('data-open');
    this.#triggerFor(panel)?.setAttribute('aria-expanded', 'false');
    this.refs.backdrop.removeAttribute('data-open');
  }

  /** Lets other components (the mobile drawer) open the search panel. */
  openSearch() {
    const trigger = this.refs.triggers?.find((button) => {
      const panel = this.#panelFor(button);
      return panel && this.#isSearch(panel);
    });
    if (!trigger) return;
    this.open(trigger);
    searchInput(this.#panelFor(trigger))?.focus({ preventScroll: true });
  }

  #closeSoon() {
    clearTimeout(this.#closeTimer);
    this.#closeTimer = setTimeout(() => this.#closeUnlessInUse(), CLOSE_DELAY);
  }

  #closeUnlessInUse() {
    const panel = this.#openPanel;
    if (!panel) return;
    const input = searchInput(panel);
    if (panel.contains(document.activeElement) || (input && input.value !== '')) return;
    this.close();
  }

  /**
   * @param {FocusEvent} event
   * @param {HTMLElement} panel
   */
  #onFocusOut(event, panel) {
    const next = event.relatedTarget;
    if (next instanceof Node && !panel.contains(next) && next !== this.#triggerFor(panel))
      this.close();
  }

  /**
   * Hover only applies to a mouse, so a tap doesn't open and close in one go.
   * @param {PointerEvent} event
   * @param {() => void} action
   */
  #onMouse(event, action) {
    if (event.pointerType === 'mouse') action();
  }

  /** @param {HTMLElement} trigger */
  #panelFor(trigger) {
    const id = trigger.getAttribute('aria-controls');
    return this.refs.panels?.find((panel) => panel.id === id) ?? null;
  }

  /** @param {HTMLElement} panel */
  #triggerFor(panel) {
    return (
      this.refs.triggers?.find((trigger) => trigger.getAttribute('aria-controls') === panel.id) ??
      null
    );
  }

  /** @param {HTMLElement} panel */
  #isSearch(panel) {
    return panel.querySelector('predictive-search-component') !== null;
  }
}

/** @param {HTMLElement | null} panel */
function searchInput(panel) {
  return /** @type {HTMLInputElement | null} */ (
    panel?.querySelector('input[type="search"]') ?? null
  );
}

customElements.define('header-component', HeaderComponent);
