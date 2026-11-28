export function getScrollProgress(scrollTop, scrollRange) {
  return scrollRange <= 0 ? 0 : Math.min(1, Math.max(0, scrollTop / scrollRange));
}

export function getCurrentStop(stops, position) {
  let current = stops[0];
  for (const stop of stops) {
    if (stop.top > position) break;
    current = stop;
  }
  return current;
}

export function initialiseJourney(isPaused, isReducedMotion) {
  const track = document.querySelector('.trail-track');
  const rope = document.querySelector('#vine-path');
  const monkey = document.querySelector('#trail-monkey');
  const label = document.querySelector('#journey-label');
  const progressLabel = document.querySelector('#journey-progress');
  const canopy = document.querySelector('.forest-canopy');
  const header = document.querySelector('.header');
  const pathLength = rope.getTotalLength();
  let stops = [];
  let bounds;
  let scrollRange = 0;
  let activeElement;
  let lastProgress = 0;
  let displayedProgress = 0;

  function placeMonkey(progress) {
    const point = rope.getPointAtLength(pathLength * (.035 + progress * .88));
    monkey.style.left = `${point.x / 120 * bounds.width}px`;
    monkey.style.top = `${point.y / 1000 * bounds.height}px`;
    monkey.dataset.progress = String(progress);
  }

  function update() {
    const progress = getScrollProgress(window.scrollY, scrollRange);
    progressLabel.textContent = `${Math.round(progress * 100)}%`;
    const current = getCurrentStop(stops, window.scrollY + window.innerHeight * .35);
    if (current && current.element !== activeElement) {
      activeElement?.classList.remove('on-trail');
      activeElement = current.element;
      activeElement.classList.add('on-trail');
      label.textContent = current.label;
      monkey.dataset.stop = current.id;
    }
    if (!isPaused()) {
      placeMonkey(progress);
      monkey.style.setProperty('--climb-lean', `${isReducedMotion() ? 0 : Math.min(9, Math.max(-9, (progress - lastProgress) * 600))}deg`);
      canopy.style.setProperty('--canopy-shift', `${isReducedMotion() ? 0 : progress * -24}px`);
      displayedProgress = progress;
    }
    lastProgress = progress;
  }

  function refresh() {
    document.documentElement.style.setProperty('--header-height', `${header.getBoundingClientRect().height}px`);
    bounds = track.getBoundingClientRect();
    placeMonkey(displayedProgress);
    scrollRange = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    stops = [...document.querySelectorAll('[data-journey-label]')].map(element => ({
      element,
      id: element.id,
      label: element.dataset.journeyLabel,
      top: element.getBoundingClientRect().top + window.scrollY
    }));
    update();
  }

  bounds = track.getBoundingClientRect();
  placeMonkey(0);
  // Scroll events already coalesce; don't depend on animation frames in embedded or throttled views.
  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', refresh);
  window.addEventListener('pageshow', refresh);
  const observer = new ResizeObserver(refresh);
  observer.observe(document.querySelector('main'));
  observer.observe(header);
  document.fonts.ready.then(refresh);
  refresh();
  return refresh;
}
