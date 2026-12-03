import { DialogComponent } from '@theme/dialog';
import { fetchSection, replaceContent } from '@theme/section-renderer';
import { prefersReducedMotion } from '@theme/utilities';

const desktop = matchMedia('(width >= 990px)');

/**
 * Filters and sort. Each change builds the results URL from the form, puts it in the address bar
 * and re-renders the section for it, swapping in every `[data-facets-region]`. The URL is the
 * source of truth: back and forward re-render from it. On phones the filters are a modal drawer.
 * @extends {DialogComponent<{ dialog: HTMLDialogElement, status: HTMLElement }>}
 */
class FacetsComponent extends DialogComponent {
  requiredRefs = ['dialog', 'status'];

  /** @type {AbortController | undefined} */
  #controller;

  connectedCallback() {
    super.connectedCallback();
    const { signal } = this;
    this.addEventListener('click', (event) => this.#followLink(event), { signal });
    window.addEventListener('popstate', () => this.#render(location.href), { signal });
    desktop.addEventListener('change', () => desktop.matches && this.close(), { signal });
  }

  /** @param {Event} [event] */
  open(event) {
    if (!desktop.matches) super.open(event);
  }

  /** @param {Event} event - A change in the form or the sort select, or the form's submit. */
  update(event) {
    if (event.type === 'submit') event.preventDefault();
    const form = this.querySelector('form');
    if (!form) return;

    const params = new URLSearchParams();
    for (const [name, value] of new FormData(form)) {
      if (typeof value !== 'string' || value === '') continue;
      if (name === 'sort_by' && value === this.dataset.defaultSort) continue;
      params.append(name, value);
    }
    const url = new URL(form.action);
    url.search = params.toString();
    this.#navigate(url.href);
  }

  /** @param {MouseEvent} event */
  #followLink(event) {
    const link = event.target instanceof Element && event.target.closest('a[data-facet-link]');
    if (!(link instanceof HTMLAnchorElement)) return;
    event.preventDefault();
    this.#navigate(link.href);
  }

  /** @param {string} url */
  #navigate(url) {
    history.pushState(null, '', url);
    this.#render(url);
  }

  /** @param {string} url */
  async #render(url) {
    this.#controller?.abort();
    const controller = new AbortController();
    this.#controller = controller;
    const results = this.querySelector('[data-facets-region="results"]');
    results?.setAttribute('aria-busy', 'true');

    try {
      const html = await fetchSection(url, this.dataset.sectionId ?? '', controller.signal);
      const doc = new DOMParser().parseFromString(html, 'text/html');
      const hadFocus = this.contains(document.activeElement);
      const swap = () => {
        for (const region of this.querySelectorAll('[data-facets-region]')) {
          const name = region.getAttribute('data-facets-region');
          replaceContent(region, doc, `[data-facets-region="${name}"]`);
        }
      };

      // No animation while the drawer covers the grid: the cards would be drawn over it.
      if (document.startViewTransition && !prefersReducedMotion() && !this.refs.dialog.open) {
        await document.startViewTransition(swap).updateCallbackDone;
      } else {
        swap();
      }
      // A removed chip took focus with it: continue from the remaining chips, or sort.
      if (hadFocus && !this.contains(document.activeElement)) {
        const scope = this.refs.dialog.open ? this.refs.dialog : this;
        /** @type {HTMLElement | null} */ (
          scope.querySelector('.active-facets__chip, select[name="sort_by"], button')
        )?.focus();
      }
      this.refs.status.textContent =
        this.querySelector('[data-facets-region="count"]')?.textContent?.trim() ?? '';
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return;
      location.assign(url);
    } finally {
      if (this.#controller === controller) results?.removeAttribute('aria-busy');
    }
  }
}

customElements.define('facets-component', FacetsComponent);
