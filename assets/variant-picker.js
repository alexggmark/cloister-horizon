import { Component } from '@theme/component';
import { VariantUpdateEvent } from '@theme/events';
import { fetchSection, replaceContent } from '@theme/section-renderer';
import { prefersReducedMotion } from '@theme/utilities';

/** @type {KeyframeAnimationOptions} */
const SWAP_TIMING = { duration: 350, easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)', fill: 'forwards' };

/**
 * Option radios. A change re-renders the section for the chosen option values, then swaps in
 * every `[data-variant-region]` in it (price, buy buttons, the options' availability).
 */
class VariantPickerComponent extends Component {
  /** @type {AbortController | undefined} */
  #controller;

  /** @param {Event} event */
  async select(event) {
    const input = event.target;
    if (!(input instanceof HTMLInputElement)) return;
    this.#swapValue(input);

    const { sectionId = '', productUrl = '' } = this.dataset;
    const ids = [...this.querySelectorAll('input:checked')]
      .map((checked) => /** @type {HTMLInputElement} */ (checked).dataset.optionValueId)
      .join(',');
    const url = `${productUrl}?option_values=${ids}`;

    this.#controller?.abort();
    this.#controller = new AbortController();
    this.setAttribute('aria-busy', 'true');

    try {
      const html = await fetchSection(url, sectionId, this.#controller.signal);
      const doc = new DOMParser().parseFromString(html, 'text/html');
      const section = document.getElementById(`shopify-section-${sectionId}`) ?? document;
      for (const region of section.querySelectorAll('[data-variant-region]')) {
        const name = region.getAttribute('data-variant-region');
        replaceContent(region, doc, `[data-variant-region="${name}"]`);
      }

      const data = doc.querySelector(`script[data-selected-variant="${sectionId}"]`);
      /** @type {{ id: number | null, media: number | null }} */
      const variant = JSON.parse(data?.textContent || '{"id":null,"media":null}');
      this.#updateUrl(variant.id);
      document.dispatchEvent(
        new VariantUpdateEvent({ sectionId, variantId: variant.id, mediaId: variant.media }),
      );
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return;
      location.assign(url);
    } finally {
      this.removeAttribute('aria-busy');
    }
  }

  /** @param {number | null} variantId */
  #updateUrl(variantId) {
    const url = new URL(location.href);
    if (variantId) url.searchParams.set('variant', String(variantId));
    else url.searchParams.delete('variant');
    history.replaceState(history.state, '', url);
  }

  /**
   * The old value name blurs out upwards while the new one blurs in from below.
   * @param {HTMLInputElement} input
   */
  #swapValue(input) {
    const value = input.closest('fieldset')?.querySelector('.variant-picker__value');
    const old = value?.lastElementChild;
    if (!value || !old || old.textContent === input.value) return;

    const next = document.createElement('span');
    next.textContent = input.value;
    value.append(next);
    if (prefersReducedMotion()) {
      old.remove();
      return;
    }

    old
      .animate(
        [
          { opacity: 1, filter: 'blur(0)', translate: '0 0' },
          { opacity: 0, filter: 'blur(4px)', translate: '0 -8px' },
        ],
        SWAP_TIMING,
      )
      .finished.then(
        () => old.remove(),
        () => old.remove(),
      );
    next.animate(
      [
        { opacity: 0, filter: 'blur(4px)', translate: '0 8px' },
        { opacity: 1, filter: 'blur(0)', translate: '0 0' },
      ],
      SWAP_TIMING,
    );
  }
}

customElements.define('variant-picker-component', VariantPickerComponent);
