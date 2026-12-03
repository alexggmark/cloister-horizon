import { Component } from '@theme/component';
import { fetchSection, replaceContent } from '@theme/section-renderer';
import { debounce } from '@theme/utilities';

/**
 * Shows product results as the visitor types. The form still submits to the search page.
 * @extends {Component<{ input: HTMLInputElement, results: HTMLElement, status: HTMLElement }>}
 */
class PredictiveSearchComponent extends Component {
  requiredRefs = ['input', 'results', 'status'];

  /** @type {AbortController | null} */
  #request = null;

  /** @type {Node[]} */
  #suggestions = [];

  #debouncedSearch = debounce(() => this.#search(), 250);

  search() {
    if (this.refs.input.value.trim()) {
      this.setAttribute('aria-busy', 'true');
      this.refs.results.hidden = false;
    }
    this.#debouncedSearch();
  }

  connectedCallback() {
    super.connectedCallback();
    this.#suggestions = [...this.refs.results.children].map((node) => node.cloneNode(true));
  }

  async #search() {
    const query = this.refs.input.value.trim();
    this.#request?.abort();

    if (!query) {
      this.removeAttribute('aria-busy');
      this.refs.results.replaceChildren(...this.#suggestions.map((node) => node.cloneNode(true)));
      this.refs.results.hidden = this.#suggestions.length === 0;
      this.refs.status.textContent = '';
      return;
    }

    const request = new AbortController();
    this.#request = request;
    const url = new URL(Theme.routes.predictive_search_url, location.origin);
    url.searchParams.set('q', query);
    url.searchParams.set('resources[type]', 'product');
    url.searchParams.set('resources[limit]', this.dataset.limit ?? '3');

    try {
      const html = await fetchSection(url.toString(), 'predictive-search', request.signal);
      replaceContent(this.refs.results, html, '[data-predictive-search-results]');
      this.refs.results.hidden = this.refs.results.childElementCount === 0;
      const summary = new DOMParser()
        .parseFromString(html, 'text/html')
        .querySelector('[data-predictive-search-status]');
      this.refs.status.textContent = summary?.textContent?.trim() ?? '';
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) console.error(error);
    } finally {
      if (this.#request === request) this.removeAttribute('aria-busy');
    }
  }
}

customElements.define('predictive-search-component', PredictiveSearchComponent);
