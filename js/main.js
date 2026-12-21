// Project carousel: cards sit on a drum and turn one step per scroll, key press or swipe.
// On small screens the drum is switched off and the cards are a plain list.
(() => {
  const stage = document.querySelector('.stage');
  const drum = document.querySelector('.drum');
  if (!stage || !drum) return;

  const cards = [...drum.querySelectorAll('.card')];
  const indexList = document.querySelector('.index');
  const dots = document.querySelector('.dots');
  const live = document.querySelector('[data-live]');
  const desktop = window.matchMedia('(min-width: 801px)');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let target = 0;
  let pos = 0;
  let raf = null;

  // Left-hand index and dots, built from the cards
  cards.forEach((card, i) => {
    const li = document.createElement('li');
    li.innerHTML = `<button type="button"><span class="tick"></span><span>${card.dataset.title}</span><span class="meta">${card.dataset.meta}</span></button>`;
    li.querySelector('button').addEventListener('click', () => go(i));
    indexList && indexList.appendChild(li);
    dots && dots.appendChild(document.createElement('li'));
  });

  function setActive(i) {
    cards.forEach((c, n) => {
      const on = n === i;
      c.classList.toggle('is-active', on);
      const video = c.querySelector('video');
      if (video) {
        if (on && !reduceMotion) video.play().catch(() => {});
        else video.pause();
      }
      if (desktop.matches) c.querySelector('a').tabIndex = on ? 0 : -1;
    });
    indexList && [...indexList.children].forEach((li, n) => li.classList.toggle('is-active', n === i));
    dots && [...dots.children].forEach((li, n) => li.classList.toggle('is-active', n === i));
    if (live) live.textContent = `${cards[i].dataset.title}, ${cards[i].dataset.meta}`;
  }

  function render() {
    cards.forEach((card, i) => {
      const d = i - pos;
      const ad = Math.abs(d);
      // A real drum: push back by the radius, rotate, come forward again
      const r = card.offsetHeight * 1.5;
      card.style.transform =
        `translate(-50%, -50%) translateZ(${-r}px) rotateX(${-d * 46}deg) translateZ(${r}px)`;
      card.style.opacity = ad > 1.9 ? 0 : Math.max(0, 1 - ad * 0.5);
      card.style.zIndex = String(100 - Math.round(ad * 10));
      card.style.pointerEvents = ad > 1.5 ? 'none' : '';
    });
  }

  function tick() {
    pos += (target - pos) * 0.11;
    if (Math.abs(target - pos) < 0.001) pos = target;
    render();
    raf = pos === target ? null : requestAnimationFrame(tick);
  }

  function go(i) {
    target = Math.max(0, Math.min(cards.length - 1, i));
    setActive(target);
    if (!desktop.matches) {
      cards[target].scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
      return;
    }
    if (reduceMotion) { pos = target; render(); return; }
    if (!raf) raf = requestAnimationFrame(tick);
  }

  // Clicking a neighbouring card turns the drum instead of opening it
  cards.forEach((card, i) => {
    card.querySelector('a').addEventListener('click', (e) => {
      if (desktop.matches && i !== target) { e.preventDefault(); go(i); }
    });
  });

  // Wheel: one step per gesture
  let locked = false;
  let acc = 0;
  stage.addEventListener('wheel', (e) => {
    if (!desktop.matches) return;
    e.preventDefault();
    if (locked) return;
    acc += e.deltaY;
    if (Math.abs(acc) > 25) {
      go(target + Math.sign(acc));
      acc = 0;
      locked = true;
      setTimeout(() => { locked = false; }, 650);
    }
  }, { passive: false });

  // Keys
  window.addEventListener('keydown', (e) => {
    if (!desktop.matches) return;
    if (['ArrowDown', 'PageDown', 'ArrowRight'].includes(e.key)) { e.preventDefault(); go(target + 1); }
    if (['ArrowUp', 'PageUp', 'ArrowLeft'].includes(e.key)) { e.preventDefault(); go(target - 1); }
  });

  // Touch (tablets in desktop width)
  let startY = null;
  stage.addEventListener('touchstart', (e) => { startY = e.touches[0].clientY; }, { passive: true });
  stage.addEventListener('touchend', (e) => {
    if (startY === null || !desktop.matches) return;
    const dy = startY - e.changedTouches[0].clientY;
    if (Math.abs(dy) > 40) go(target + Math.sign(dy));
    startY = null;
  });

  function setMode() {
    document.documentElement.classList.toggle('js-drum', desktop.matches);
    if (desktop.matches) {
      render();
    } else {
      cards.forEach((c) => { c.removeAttribute('style'); c.querySelector('a').tabIndex = 0; });
    }
    setActive(target);
  }
  desktop.addEventListener('change', setMode);
  setMode();
})();
