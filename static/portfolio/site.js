// Appearance
(() => {
  const choices = ['scene', 'paper', 'sage', 'ink', 'night'];
  const inputs = document.querySelectorAll('[name=appearance]');
  const panel = document.querySelector('.appearance');
  let selected = 'scene';
  try {
    const saved = localStorage.getItem('portfolio-theme');
    if (saved === 'auto') selected = 'night';
    else if (choices.includes(saved)) selected = saved;
  } catch {}
  function apply() {
    document.body.dataset.theme = selected;
    inputs.forEach(input => { input.checked = input.value === selected; });
    document.querySelector('meta[name=theme-color]').content = getComputedStyle(document.body).getPropertyValue('--paper').trim();
    dispatchEvent(new Event('themechange'));
  }
  inputs.forEach(input => input.addEventListener('change', () => {
    selected = input.value;
    apply();
    try { localStorage.setItem('portfolio-theme', selected); } catch {}
  }));
  document.addEventListener('click', event => { if (!panel.contains(event.target)) panel.open = false; });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && panel.open) { panel.open = false; panel.querySelector('summary').focus(); }
  });
  apply();
})();

// Mark the current part of the page in the navigation
(() => {
  const links = [...document.querySelectorAll('.site-header nav a')];
  const targets = links.map(link => document.querySelector(link.hash));
  let queued = false;
  function update() {
    queued = false;
    const middle = innerHeight / 2;
    let current = -1;
    targets.forEach((target, i) => { if (target.getBoundingClientRect().top <= middle) current = i; });
    links.forEach((link, i) => i === current ? link.setAttribute('aria-current', 'location') : link.removeAttribute('aria-current'));
    document.body.classList.toggle('past-home', current >= 0);
  }
  addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(update); } }, {passive:true});
  addEventListener('resize', update);
  update();

  // The beads down the side follow the nearest scene
  const rail = [...document.querySelectorAll('.rail a')];
  addEventListener('scenechange', event => rail.forEach(link => {
    if (link.hash === '#' + event.detail) link.setAttribute('aria-current', 'location'); else link.removeAttribute('aria-current');
  }));
})();
