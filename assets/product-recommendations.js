import { Component } from '@theme/component';
import { fetchSection, replaceContent } from '@theme/section-renderer';

const INTENTS = ['complementary', 'related'];

/** Loads Shopify's recommendations: complementary products first, then related ones. */
class ProductRecommendationsComponent extends Component {
  connectedCallback() {
    super.connectedCallback();
    if (!this.hasAttribute('data-loaded')) this.#load();
  }

  async #load() {
    const { url = '' } = this.dataset;
    const sectionId = new URL(url, location.origin).searchParams.get('section_id') ?? '';
    this.setAttribute('aria-busy', 'true');

    try {
      for (const intent of INTENTS) {
        const html = await fetchSection(`${url}&intent=${intent}`, sectionId, this.signal);
        const doc = new DOMParser().parseFromString(html, 'text/html');
        if (!doc.querySelector('product-recommendations-component [data-count]')) continue;
        replaceContent(this, doc, 'product-recommendations-component');
        break;
      }
      this.setAttribute('data-loaded', '');
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) console.error(error);
    } finally {
      this.removeAttribute('aria-busy');
    }
  }
}

customElements.define('product-recommendations-component', ProductRecommendationsComponent);
