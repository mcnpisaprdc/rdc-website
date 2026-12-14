(() => {
  if (!('IntersectionObserver' in window)) return;

  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;

      entry.target.classList.add('is-revealing');
      observer.unobserve(entry.target);
    }
  }, { rootMargin: '0px 0px -24px' });

  for (const section of document.querySelectorAll('[data-scroll-reveal]')) {
    if (section.getBoundingClientRect().top >= window.innerHeight) {
      observer.observe(section);
    }
  }
})();
