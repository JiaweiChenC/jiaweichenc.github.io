const filter = document.querySelector('.filter');
const extras = document.querySelectorAll('.additional');

function showPapers(scope) {
  for (const paper of extras) paper.hidden = scope !== 'all';
  for (const button of filter.querySelectorAll('button')) {
    button.setAttribute('aria-pressed', String(button.dataset.scope === scope));
  }
}

filter.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (button) showPapers(button.dataset.scope);
});
showPapers('selected');
filter.hidden = false;

const viewer = document.querySelector('dialog');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

function playSilently(video) {
  video.muted = true;
  // A browser with autoplay disabled leaves the play button available.
  video.play().catch(() => {});
}

for (const cover of document.querySelectorAll('.cover')) {
  const video = cover.querySelector('video');
  const button = cover.querySelector('.playback');
  const label = button.getAttribute('aria-label').slice('Play'.length);
  let inView = false;
  let userChoice;

  function syncPlayback() {
    const wantsPlayback = userChoice ?? !reducedMotion.matches;
    if (wantsPlayback && inView && !viewer.open && !document.hidden) {
      playSilently(video);
    } else {
      video.pause();
    }
  }

  function updateButton() {
    button.classList.toggle('playing', !video.paused);
    button.setAttribute('aria-label', (video.paused ? 'Play' : 'Pause') + label);
  }

  button.hidden = false;
  button.addEventListener('click', () => {
    userChoice = video.paused;
    syncPlayback();
  });
  video.addEventListener('play', updateButton);
  video.addEventListener('pause', updateButton);
  reducedMotion.addEventListener('change', syncPlayback);
  document.addEventListener('visibilitychange', syncPlayback);
  viewer.addEventListener('close', syncPlayback);
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    syncPlayback();
  }).observe(cover);
}

if (viewer.showModal) {
  const stage = viewer.querySelector('.stage');
  const caption = viewer.querySelector('figcaption');
  const views = viewer.querySelector('.views');

  function selectView(index) {
    const scene = stage.children[index];
    Array.from(stage.children).forEach((item, i) => {
      item.hidden = i !== index;
      views.children[i].setAttribute('aria-pressed', String(i === index));
      const video = item.querySelector('video');
      if (video) {
        if (item.hidden) video.pause();
        else playSilently(video);
      }
    });
    caption.textContent = scene.dataset.caption;
  }

  document.querySelector('main').addEventListener('click', event => {
    const link = event.target.closest('.figure, .view, .watch');
    if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const scenes = link.closest('article').querySelectorAll('.scene');
    document.querySelectorAll('.cover video').forEach(video => video.pause());
    stage.replaceChildren();
    views.replaceChildren();
    scenes.forEach((scene, i) => {
      const copy = scene.cloneNode(true);
      const video = copy.querySelector('video');
      if (video) video.controls = true;
      stage.append(copy);
      const button = document.createElement('button');
      button.textContent = scene.dataset.label;
      button.addEventListener('click', () => selectView(i));
      views.append(button);
    });
    const selected = Array.from(scenes).findIndex(scene =>
      scene.querySelector('video, img')?.src === link.href
    );
    selectView(Math.max(0, selected));
    viewer.showModal();
  });

  viewer.addEventListener('close', () => {
    stage.querySelectorAll('video').forEach(video => video.pause());
    stage.replaceChildren();
  });
  viewer.addEventListener('click', event => {
    if (event.target === viewer) viewer.close();
  });
}
