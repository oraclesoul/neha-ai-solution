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

export function initialiseJourney(isPaused) {
  const track = document.querySelector('.trail-track');
  const rope = document.querySelector('#vine-path');
  const monkey = document.querySelector('#trail-monkey');
  const label = document.querySelector('#journey-label');
  const progressLabel = document.querySelector('#journey-progress');
  const canopy = document.querySelector('.forest-canopy');
  const pathLength = rope.getTotalLength();
  let stops = [];
  let bounds;
  let scrollRange = 0;
  let frame = 0;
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
    frame = 0;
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
      monkey.style.setProperty('--climb-lean', `${Math.min(9, Math.max(-9, (progress - lastProgress) * 600))}deg`);
      canopy.style.setProperty('--canopy-shift', `${progress * -24}px`);
      displayedProgress = progress;
    }
    lastProgress = progress;
  }

  function requestUpdate() {
    if (!frame) frame = requestAnimationFrame(update);
  }

  function refresh() {
    bounds = track.getBoundingClientRect();
    placeMonkey(displayedProgress);
    scrollRange = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    stops = [...document.querySelectorAll('[data-journey-label]')].map(element => ({
      element,
      id: element.id,
      label: element.dataset.journeyLabel,
      top: element.getBoundingClientRect().top + window.scrollY
    }));
    requestUpdate();
  }

  // Keep the initial grip on the rope even when reduced motion is already enabled.
  bounds = track.getBoundingClientRect();
  placeMonkey(0);
  window.addEventListener('scroll', requestUpdate, { passive: true });
  window.addEventListener('resize', refresh);
  window.addEventListener('pageshow', refresh);
  new ResizeObserver(refresh).observe(document.querySelector('main'));
  document.fonts.ready.then(refresh);
  refresh();
  return refresh;
}
