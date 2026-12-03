import { Component } from '@theme/component';
import { prefersReducedMotion } from '@theme/utilities';

const DURATION = 1400;

/**
 * Counts a figure such as "38,000+", "100%" or "4.9" up from zero the first time it scrolls into
 * view. The markup holds the final figure, so it's right without JavaScript and for screen readers
 * (the counting copy is aria-hidden).
 * @extends {Component<{ display: HTMLElement }>}
 */
class CountUpComponent extends Component {
  requiredRefs = ['display'];

  connectedCallback() {
    super.connectedCallback();
    const { display } = this.refs;
    const match = display.textContent?.trim().match(/^(\D*)(\d[\d,]*(?:\.\d+)?)(.*)$/);
    if (!match || prefersReducedMotion()) return;

    const [, prefix, figure, suffix] = match;
    const end = Number(figure.replaceAll(',', ''));
    const format = new Intl.NumberFormat(document.documentElement.lang || undefined, {
      minimumFractionDigits: figure.split('.')[1]?.length ?? 0,
      maximumFractionDigits: figure.split('.')[1]?.length ?? 0,
      useGrouping: figure.includes(','),
    });
    /** @param {number} value */
    const show = (value) => {
      display.textContent = `${prefix}${format.format(value)}${suffix}`;
    };

    show(0);
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        observer.disconnect();
        const start = performance.now();
        /** @param {number} now */
        const tick = (now) => {
          const progress = Math.min((now - start) / DURATION, 1);
          show(end * (1 - (1 - progress) ** 3));
          if (progress < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      },
      { threshold: 0.6 },
    );
    observer.observe(this);
    this.signal.addEventListener('abort', () => observer.disconnect());
  }
}

customElements.define('count-up-component', CountUpComponent);
