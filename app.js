import { projects, filterProjects, createEmailDraft } from './projects.js';

const grid = document.querySelector('#project-grid');
const dialog = document.querySelector('#project-dialog');
const dialogContent = document.querySelector('#dialog-content');
const header = document.querySelector('.header');
const railway = document.querySelector('#railway-route');
const train = document.querySelector('#journey-train');
const stationStatus = document.querySelector('#station-status');
const stationColors = ['#ef6a4b', '#e85293', '#2b8cbe', '#7d67c9', '#c78017', '#299d85'];
let stationStops = [];
let currentStation = null;

function updateTrainPosition() {
  const first = stationStops[0];
  const last = stationStops[stationStops.length - 1];
  const headerHeight = header.getBoundingClientRect().height;
  const focusLine = headerHeight + (innerHeight - headerHeight) * .45;
  const position = Math.max(first.center, Math.min(last.center, focusLine - railway.getBoundingClientRect().top));
  train.style.top = `${position}px`;
  const nearest = stationStops.reduce((closest, stop) => Math.abs(stop.center - position) < Math.abs(closest.center - position) ? stop : closest);
  if (nearest.element !== currentStation) {
    currentStation?.classList.remove('station-current');
    currentStation?.removeAttribute('aria-current');
    currentStation = nearest.element;
    currentStation.classList.add('station-current');
    currentStation.setAttribute('aria-current', 'step');
    stationStatus.textContent = `Now arriving: ${currentStation.querySelector('h3').textContent}`;
  }
}

function refreshRailway() {
  const routeTop = railway.getBoundingClientRect().top;
  stationStops = [...grid.querySelectorAll('.project-card')].map(element => {
    const bounds = element.getBoundingClientRect();
    return { element, center: bounds.top - routeTop + bounds.height / 2 };
  });
  const start = stationStops[0].center;
  const end = stationStops[stationStops.length - 1].center;
  railway.style.setProperty('--route-start', `${start}px`);
  railway.style.setProperty('--route-length', `${end - start}px`);
  train.hidden = false;
  updateTrainPosition();
}

function browserFrame(content, title) {
  return `<div class="preview-inner mini-browser"><div class="browser-bar"><i></i><i></i><i></i><span>${title}</span></div>${content}</div>`;
}

function phoneFrame(content, title, bottom = '') {
  return `<div class="preview-inner"><div class="phone"><div class="phone-top"><span>9:41</span><span>•••</span></div><div class="phone-heading">${title}</div>${content}<div class="phone-bottom">${bottom}</div></div></div>`;
}

const previews = {
  papertrail: browserFrame(`<div class="papertrail-preview"><div class="papertrail-docs"><strong>Documents</strong><span>Project brief.pdf</span><span>Meeting notes.md</span><small>Stored locally</small></div><div class="papertrail-chat"><strong>Your documents,<br>in conversation.</strong><div class="papertrail-question">What are our next steps?</div><div class="papertrail-evidence"><b>Sources</b><span>Project brief &middot; page 2</span><i></i><i></i><i></i></div><div class="papertrail-input">Ask your documents &nbsp; &#8593;</div></div></div>`, 'Papertrail'),
  doodle: browserFrame(`<div class="drawing-canvas"><div class="draw-tools">&#8598; &nbsp; &#9633; &nbsp; &#9671; &nbsp; &#9675; &nbsp; &#8594; &nbsp; &#9998; &nbsp; A</div><svg viewBox="0 0 300 140"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M30 68Q27 44 56 43h34q20 0 19 26t-21 23H52Q30 93 30 68Z"/><path d="M121 67h42m-8-6 8 6-8 6"/><path d="m210 36 43 33-43 33-40-33Z"/><path d="M75 100v19q0 10 22 10h70m-7-6 8 6-8 6"/></g><text x="43" y="71" font-size="10" font-family="Georgia" font-style="italic">a little idea</text><text x="189" y="72" font-size="10" font-family="Georgia" font-style="italic">what if?</text></svg><span class="draw-label">make room for imagination.</span></div>`, 'DoodleDeck'),
  formfit: browserFrame(`<div class="formfit-preview"><div class="mini-title">FormFit<small>Your photo. The perfect fit.</small></div><div class="mini-upload">&#8593; &nbsp; Drop your photo here</div><div class="mini-photo-row"><div class="mini-portrait"></div><div class="mini-fields">Make it yours<span>35 &times; 45 mm &nbsp; &#8964;</span><span>JPEG &nbsp; / &nbsp; Under 200 KB</span><b>Download photo &#8595;</b></div></div></div>`, 'FormFit'),
  simpleview: phoneFrame(`<div class="pdf-sheet"><h4>A simpler way.</h4><i></i><i></i><i></i><i></i><div class="pdf-chart"><span></span><span></span><span></span><span></span></div><i></i><i></i><i></i></div>`, 'simpleView', '1 / 12'),
  scanly: phoneFrame(`<div class="scan-sheet"><strong>THE LITTLE DETAILS</strong><i></i><i></i><i></i><i></i><i></i><i></i></div><div class="scan-action">Export PDF &#8599;</div>`, 'Scanly', 'Crop &nbsp; &bull; &nbsp; Enhance &nbsp; &bull; &nbsp; Save'),
  airwise: phoneFrame(`<div class="air-ring">7h 42<small>SLEEP</small></div><div class="air-stats"><span>STEPS<b>8,240</b></span><span>HEART<b>64 bpm</b></span></div><div class="air-bars"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>`, 'Good morning.', 'Airwise / Your daily picture')
};

function renderProjects(category = 'all') {
  const selected = filterProjects(category);
  grid.innerHTML = selected.map(project => `<article id="project-${project.id}" class="project-card" style="--station-color:${stationColors[projects.indexOf(project) % stationColors.length]}">
    <div class="project-preview preview-${project.preview}" aria-hidden="true"><span class="project-category">${project.category === 'web' ? 'WEB APP' : 'ANDROID APP'}</span>${previews[project.preview]}</div>
    <div class="project-info"><div class="station-sign"><span>${String(projects.indexOf(project) + 1).padStart(2, '0')}</span> PROJECT STATION</div><div class="project-title-row"><h3>${project.name}</h3><span class="project-platform">${project.platform}</span></div><p>${project.description}</p>
    <div class="project-links"><a class="project-open" href="${project.url}" target="_blank" rel="noopener noreferrer" aria-label="${project.action}: ${project.name} (opens in a new tab)">${project.action} <span aria-hidden="true">${project.category === 'web' ? '&#8599;' : '&#8595;'}</span></a><button class="project-details" data-project="${project.id}" aria-label="About ${project.name}">About this project</button></div></div></article>`).join('');
  document.querySelector('#project-count').textContent = `${selected.length} ${selected.length === 1 ? 'thing' : 'things'} we've brought to life`;
  refreshRailway();
}

renderProjects();
window.addEventListener('scroll', updateTrainPosition, { passive: true });
window.addEventListener('resize', refreshRailway, { passive: true });
new ResizeObserver(refreshRailway).observe(grid);

document.querySelectorAll('.filter').forEach(button => {
  button.addEventListener('click', () => {
    document.querySelectorAll('.filter').forEach(filter => {
      const active = filter === button;
      filter.classList.toggle('active', active);
      filter.setAttribute('aria-pressed', String(active));
    });
    renderProjects(button.dataset.filter);
  });
});

grid.addEventListener('click', event => {
  const trigger = event.target.closest('[data-project]');
  if (!trigger) return;
  const project = projects.find(item => item.id === trigger.dataset.project);
  dialogContent.innerHTML = `<div class="eyebrow">${project.platform} / SELECTED WORK</div><h2 id="dialog-title">${project.name}</h2><p>${project.detail}</p><ul>${project.features.map(feature => `<li>${feature}</li>`).join('')}</ul>${project.note ? `<p class="download-note">${project.note}</p>` : ''}<a class="button button-dark" href="${project.url}" target="_blank" rel="noopener noreferrer">${project.action} <span aria-hidden="true">&#8599;</span></a><p class="form-note">Card visuals are illustrative previews, not live screenshots.</p>`;
  dialog.showModal();
});
document.querySelector('.dialog-close').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', event => {
  if (event.target !== dialog) return;
  const bounds = dialog.getBoundingClientRect();
  if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
});

const menuToggle = document.querySelector('.menu-toggle');
const mobileNav = document.querySelector('#mobile-nav');
function closeMenu() {
  mobileNav.hidden = true;
  menuToggle.setAttribute('aria-expanded', 'false');
  menuToggle.setAttribute('aria-label', 'Open navigation');
}
menuToggle.addEventListener('click', () => {
  const open = menuToggle.getAttribute('aria-expanded') !== 'true';
  mobileNav.hidden = !open;
  menuToggle.setAttribute('aria-expanded', String(open));
  menuToggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
});
mobileNav.querySelectorAll('a').forEach(link => link.addEventListener('click', closeMenu));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !mobileNav.hidden) {
    closeMenu();
    menuToggle.focus();
  }
});
const desktopQuery = matchMedia('(min-width: 601px)');
desktopQuery.addEventListener('change', event => { if (event.matches) closeMenu(); });

const motionButton = document.querySelector('#motion-toggle');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let paused = false;
function updateMotion() {
  document.body.classList.toggle('motion-paused', paused || reducedMotion.matches);
  motionButton.setAttribute('aria-pressed', String(paused));
  motionButton.setAttribute('aria-label', paused ? 'Resume decorative and robot animation' : 'Pause decorative and robot animation');
  document.querySelector('#motion-label').textContent = paused ? 'Resume animation' : 'Pause animation';
  motionButton.title = reducedMotion.matches ? 'Reduced motion is on: decorations and the robot stay still. The train follows your scrolling without easing.' : 'Pause or resume clouds, train steam and the contact robot. The train always follows your scrolling.';
}
updateMotion();
motionButton.addEventListener('click', () => {
  paused = !paused;
  updateMotion();
});
reducedMotion.addEventListener('change', updateMotion);
function updateHeaderHeight() {
  document.documentElement.style.setProperty('--header-height', `${header.getBoundingClientRect().height}px`);
  refreshRailway();
}
new ResizeObserver(updateHeaderHeight).observe(header);
updateHeaderHeight();

document.querySelectorAll('[data-service-link]').forEach(link => link.addEventListener('click', () => {
  document.querySelector('#service-select').value = link.dataset.serviceLink;
}));

async function copyText(text, status, successMessage, fallbackMessage) {
  if (!navigator.clipboard?.writeText) {
    status.textContent = fallbackMessage;
    return;
  }
  try {
    await navigator.clipboard.writeText(text);
    status.textContent = successMessage;
  } catch (error) {
    console.error('Clipboard copy failed:', error);
    status.textContent = fallbackMessage;
  }
}

document.querySelector('#copy-email').addEventListener('click', () => {
  copyText('neha@nehaaisolution.in', document.querySelector('#copy-status'), 'Email address copied.', 'Copy is unavailable. Select the email address above, or tap it to open your email app.');
});

let currentBrief = '';
const form = document.querySelector('#enquiry-form');
const formStatus = document.querySelector('#form-status');
const submitButton = document.querySelector('#send-enquiry');
const submitLabel = submitButton.innerHTML;
let sending = false;
form.addEventListener('submit', async event => {
  if (event.submitter?.id === 'secure-submit') return;
  event.preventDefault();
  if (sending) return;
  const data = new FormData(form);
  const name = data.get('name').trim();
  const message = data.get('message').trim();
  formStatus.dataset.state = 'error';
  if (data.get('_honey')) {
    console.warn('Enquiry blocked by spam check.');
    formStatus.textContent = 'We could not validate this enquiry. Please refresh the page and try again.';
    return;
  }
  if (!name || !message) {
    formStatus.textContent = 'Please enter your name and a few words about your idea, not just spaces.';
    form.elements.namedItem(!name ? 'name' : 'message').focus();
    return;
  }
  const email = data.get('email').trim();
  const service = data.get('service');
  const draft = createEmailDraft({ name, email, service, message });
  currentBrief = draft.body;
  document.querySelector('#draft-link').href = draft.url;
  document.querySelector('#email-fallback').hidden = true;
  sending = true;
  submitButton.disabled = true;
  submitButton.textContent = 'Sending enquiry...';
  form.setAttribute('aria-busy', 'true');
  formStatus.dataset.state = 'pending';
  formStatus.textContent = 'Submitting your enquiry. Please wait...';
  const fields = [...form.querySelectorAll('input, select, textarea')];
  fields.forEach(field => { field.disabled = true; });
  try {
    const response = await fetch('https://formsubmit.co/ajax/neha@nehaaisolution.in', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ ...Object.fromEntries(data), name, email, message, _subject: `Project enquiry: ${service}` }),
      signal: AbortSignal.timeout(20000)
    });
    if (!response.ok) throw new Error(`The email service returned HTTP ${response.status}. Please try again later.`);
    const result = await response.json();
    if (result?.success !== true && result?.success !== 'true') {
      throw new Error(typeof result?.message === 'string' ? result.message : 'The email service did not confirm submission.');
    }
    form.reset();
    formStatus.dataset.state = 'success';
    formStatus.textContent = 'Your enquiry has been submitted to our email service. Thank you! We will reply to the email address you provided.';
  } catch (error) {
    console.error('Contact enquiry submission failed:', error);
    formStatus.dataset.state = 'error';
    const reason = error.name === 'TimeoutError' ? 'The email service took too long to respond.' : error.message;
    formStatus.textContent = `We could not confirm your enquiry submission. ${reason} Your details are still here. Try again later, submit through FormSubmit below, or use the email option.`;
    document.querySelector('#email-fallback').hidden = false;
  } finally {
    fields.forEach(field => { field.disabled = false; });
    submitButton.disabled = false;
    submitButton.innerHTML = submitLabel;
    form.setAttribute('aria-busy', 'false');
    sending = false;
  }
});
document.querySelector('#copy-brief').addEventListener('click', () => {
  copyText(currentBrief, document.querySelector('#form-status'), 'Brief copied. Paste it into an email to neha@nehaaisolution.in.', 'Copy is unavailable. Your original brief is still in the form; select the text and paste it into an email to neha@nehaaisolution.in.');
});
document.querySelector('#year').textContent = new Date().getFullYear();
