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

  search = debounce(() => this.#search(), 250);

  async #search() {
    const query = this.refs.input.value.trim();
    this.#request?.abort();

    if (!query) {
      this.refs.results.replaceChildren();
      this.refs.results.hidden = true;
      this.refs.status.textContent = '';
      return;
    }

    this.#request = new AbortController();
    const url = new URL(Theme.routes.predictive_search_url, location.origin);
    url.searchParams.set('q', query);
    url.searchParams.set('resources[type]', 'product');
    url.searchParams.set('resources[limit]', this.dataset.limit ?? '3');

    this.setAttribute('aria-busy', 'true');
    try {
      const html = await fetchSection(url.toString(), 'predictive-search', this.#request.signal);
      replaceContent(this.refs.results, html, '[data-predictive-search-results]');
      this.refs.results.hidden = this.refs.results.childElementCount === 0;
      const summary = new DOMParser()
        .parseFromString(html, 'text/html')
        .querySelector('[data-predictive-search-status]');
      this.refs.status.textContent = summary?.textContent?.trim() ?? '';
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) console.error(error);
    } finally {
      this.removeAttribute('aria-busy');
    }
  }
}

customElements.define('predictive-search-component', PredictiveSearchComponent);
