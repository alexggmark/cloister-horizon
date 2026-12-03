const observer = new IntersectionObserver(
  (entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.setAttribute('data-revealed', '');
      observer.unobserve(entry.target);
    }
  },
  { rootMargin: '0px 0px -10% 0px' },
);

/** @param {ParentNode} root */
function observe(root) {
  for (const element of root.querySelectorAll('[data-reveal]:not([data-revealed])'))
    observer.observe(element);
}

observe(document);

new MutationObserver((mutations) => {
  for (const mutation of mutations) {
    for (const node of mutation.addedNodes) {
      if (!(node instanceof Element)) continue;
      if (node.matches('[data-reveal]:not([data-revealed])')) observer.observe(node);
      observe(node);
    }
  }
}).observe(document.body, { childList: true, subtree: true });
