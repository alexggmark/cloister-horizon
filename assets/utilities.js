export const mediaQueryDesktop = matchMedia('(width >= 750px)');

export function prefersReducedMotion() {
  return matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function canHover() {
  return matchMedia('(hover: hover) and (pointer: fine)').matches;
}

/**
 * @template {unknown[]} A
 * @param {(...args: A) => void} callback
 * @param {number} wait - Milliseconds.
 */
export function debounce(callback, wait) {
  /** @type {number | undefined} */
  let timeout;
  return (/** @type {A} */ ...args) => {
    clearTimeout(timeout);
    timeout = setTimeout(() => callback(...args), wait);
  };
}
