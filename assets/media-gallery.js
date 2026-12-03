import { Component } from '@theme/component';
import { ThemeEvents } from '@theme/events';
import { prefersReducedMotion } from '@theme/utilities';

const SLIDE_TIMING = { duration: 550, easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)' };
const SWIPE_DISTANCE = 40;

/**
 * One media item at a time, with thumbnails and arrows. A later item slides in from the right,
 * an earlier one from the left. Without JS the media sit in a scrollable row.
 * @extends {Component<{ stage: HTMLElement, slides: HTMLElement[], thumbs?: HTMLButtonElement[], strip?: HTMLElement }>}
 */
class MediaGalleryComponent extends Component {
  requiredRefs = ['stage', 'slides'];

  #current = 0;
  #pointerX = 0;

  connectedCallback() {
    super.connectedCallback();
    this.#current = Math.max(
      0,
      this.refs.slides.findIndex((slide) => slide.hasAttribute('data-active')),
    );

    const { signal } = this;
    document.addEventListener(ThemeEvents.variantUpdate, (event) => this.#onVariant(event), {
      signal,
    });
    this.refs.stage.addEventListener(
      'pointerdown',
      (event) => {
        this.#pointerX = event.clientX;
      },
      { signal },
    );
    this.refs.stage.addEventListener(
      'pointerup',
      (event) => {
        const distance = event.clientX - this.#pointerX;
        if (event.pointerType === 'touch' && Math.abs(distance) > SWIPE_DISTANCE)
          this.#step(distance < 0 ? 1 : -1);
      },
      { signal },
    );
  }

  previous() {
    this.#step(-1);
  }

  next() {
    this.#step(1);
  }

  /** @param {Event} event */
  selectThumb(event) {
    const index = this.#thumbIndex(event);
    if (index >= 0) this.show(index);
  }

  /** @param {KeyboardEvent} event */
  thumbKeydown(event) {
    const move = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    const thumbs = this.refs.thumbs ?? [];
    const index = this.#thumbIndex(event);
    if (!move || index < 0) return;

    event.preventDefault();
    const next = (index + move + thumbs.length) % thumbs.length;
    this.show(next);
    thumbs[next].focus();
  }

  /**
   * @param {number} index
   * @param {number} [direction] - 1 slides the new item in from the right, -1 from the left.
   */
  show(index, direction) {
    const { slides } = this.refs;
    if (index === this.#current || !slides[index]) return;

    for (const slide of slides) for (const animation of slide.getAnimations()) animation.finish();
    const from = slides[this.#current];
    const to = slides[index];
    const dir = direction ?? (index > this.#current ? 1 : -1);
    this.#current = index;

    to.setAttribute('data-active', '');
    from.querySelector('video')?.pause();
    if (prefersReducedMotion()) {
      from.removeAttribute('data-active');
    } else {
      from
        .animate([{ translate: '0' }, { translate: `${-100 * dir}%` }], SLIDE_TIMING)
        .finished.then(() => {
          if (from !== slides[this.#current]) from.removeAttribute('data-active');
        });
      to.animate([{ translate: `${100 * dir}%` }, { translate: '0' }], SLIDE_TIMING);
    }

    this.#updateThumbs();
  }

  /** @param {number} by */
  #step(by) {
    const count = this.refs.slides.length;
    this.show((this.#current + by + count) % count, by);
  }

  #updateThumbs() {
    const { thumbs = [], strip } = this.refs;
    thumbs.forEach((thumb, i) => thumb.setAttribute('aria-current', String(i === this.#current)));

    const thumb = thumbs[this.#current];
    if (!strip || !thumb) return;
    strip.scrollTo({
      left: thumb.offsetLeft - (strip.clientWidth - thumb.clientWidth) / 2,
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
    });
  }

  /** @param {Event} event */
  #thumbIndex(event) {
    const thumb = event.target instanceof Element ? event.target.closest('button') : null;
    return thumb ? (this.refs.thumbs ?? []).indexOf(/** @type {HTMLButtonElement} */ (thumb)) : -1;
  }

  /** @param {Event} event */
  #onVariant(event) {
    const { detail } = /** @type {import('@theme/events').VariantUpdateEvent} */ (event);
    if (detail.sectionId !== this.dataset.sectionId || !detail.mediaId) return;
    const index = this.refs.slides.findIndex(
      (slide) => slide.dataset.mediaId === String(detail.mediaId),
    );
    if (index >= 0) this.show(index);
  }
}

customElements.define('media-gallery-component', MediaGalleryComponent);
