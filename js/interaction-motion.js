(() => {
  const motion = window.matchMedia('(prefers-reduced-motion: no-preference)');
  const newsResults = document.getElementById('articlesGrid');
  const newsEmptyState = document.getElementById('highlightsEmptyState');
  const utilizationResults = document.getElementById('utilizationArticlesGrid');
  const thesisResults = document.querySelector('.theses-grid');
  const resourceStatus = document.querySelector('.placeholder-card');
  let animation;

  function fadeResults(results) {
    if (!motion.matches || !results?.animate) return;

    animation?.cancel();
    animation = results.animate([{ opacity: 0.55 }, { opacity: 1 }], {
      duration: 180,
      easing: 'ease-out'
    });
  }

  document.addEventListener('click', event => {
    if (newsResults && event.target.closest('.event-pill-btn, #eventSearchClear')) {
      fadeResults(newsEmptyState && !newsEmptyState.hidden ? newsEmptyState : newsResults);
    } else if (thesisResults && event.target.closest('[data-thesis-filter]')) {
      fadeResults(thesisResults);
    } else if (resourceStatus && event.target.closest('.course-pills-wrap .course-pill')) {
      fadeResults(resourceStatus);
    }
  });

  document.addEventListener('change', event => {
    if (event.target.matches('#utilCourseFilterSelect, #utilPillarFilterSelect')) {
      fadeResults(utilizationResults);
    }
  });

  motion.addEventListener('change', () => {
    if (!motion.matches) animation?.cancel();
  });
})();
