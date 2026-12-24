// Day and night
(() => {
  const button = document.getElementById('night');
  let saved; try { saved = localStorage.getItem('portfolio-theme'); } catch {}
  let night = saved === 'night' || saved === 'auto';
  function apply() {
    document.body.dataset.theme = night ? 'night' : 'paper';
    button.setAttribute('aria-pressed', night);
    document.querySelector('meta[name=theme-color]').content = getComputedStyle(document.body).getPropertyValue('--paper').trim();
    dispatchEvent(new Event('themechange'));
  }
  button.addEventListener('click', () => {
    night = !night; apply();
    try { localStorage.setItem('portfolio-theme', night ? 'night' : 'paper'); } catch {}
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
  }
  addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(update); } }, {passive:true});
  addEventListener('resize', update);
  update();
})();
