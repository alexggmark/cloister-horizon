import { Component } from '@theme/component';
import { fetchSection, replaceContent } from '@theme/section-renderer';

/**
 * Turns the next-page link into "load more": fetches the next page of the section and appends
 * its cards, then swaps in the new progress ("Showing 24 of 30") and next link.
 * @extends {Component<{ grid: HTMLElement, progress: HTMLElement, status: HTMLElement }>}
 */
class LoadMoreComponent extends Component {
  /** @type {AbortController | undefined} */
  #controller;

  /** @param {MouseEvent} event - From the next-page link. */
  async load(event) {
    const link = event.target instanceof Element && event.target.closest('a');
    const { grid, progress, status } = this.refs;
    if (!(link instanceof HTMLAnchorElement) || !grid || !progress) return;
    event.preventDefault();

    this.#controller?.abort();
    const controller = new AbortController();
    this.#controller = controller;
    this.setAttribute('aria-busy', 'true');

    try {
      const html = await fetchSection(link.href, this.dataset.sectionId ?? '', controller.signal);
      const doc = new DOMParser().parseFromString(html, 'text/html');
      const cards = [...(doc.querySelector('[ref="grid"]')?.children ?? [])];
      grid.append(...cards);
      replaceContent(progress, doc, '[ref="progress"]');

      // The link is gone (or replaced): keyboard users continue from the first new card.
      cards[0]?.querySelector('a')?.focus({ preventScroll: true });
      if (status) status.textContent = progress.querySelector('p')?.textContent?.trim() ?? '';
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return;
      location.assign(link.href);
    } finally {
      if (this.#controller === controller) this.removeAttribute('aria-busy');
    }
  }
}

customElements.define('load-more-component', LoadMoreComponent);
