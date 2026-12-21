// Project tiles: play a preview video on hover, show a label that follows the cursor.
const label = document.createElement('div');
label.className = 'cursor-label';
label.setAttribute('aria-hidden', 'true');
label.textContent = 'View project';
document.body.appendChild(label);

const canHover = window.matchMedia('(hover: hover)').matches;
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

document.querySelectorAll('.tile').forEach((tile) => {
  const video = tile.querySelector('video');

  tile.addEventListener('mouseenter', () => {
    if (!canHover) return;
    label.classList.add('is-visible');
    if (video && !reduceMotion) {
      video.play().then(() => tile.classList.add('is-playing')).catch(() => {});
    }
  });

  tile.addEventListener('mouseleave', () => {
    label.classList.remove('is-visible');
    if (video) {
      video.pause();
      tile.classList.remove('is-playing');
    }
  });
});

window.addEventListener('mousemove', (e) => {
  label.style.left = e.clientX + 'px';
  label.style.top = e.clientY + 'px';
}, { passive: true });

// Showreel: starts muted (browsers require it for autoplay); button toggles sound.
const reel = document.querySelector('.reel video');
const soundBtn = document.querySelector('.reel-sound');
if (reel && soundBtn) {
  soundBtn.addEventListener('click', () => {
    reel.muted = !reel.muted;
    soundBtn.textContent = reel.muted ? 'Sound on' : 'Sound off';
  });
  if (reduceMotion) reel.pause();
}

// Footer year
document.querySelectorAll('[data-year]').forEach((el) => { el.textContent = new Date().getFullYear(); });
