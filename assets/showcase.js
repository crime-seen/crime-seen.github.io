/* Auto-advancing interactive phone stage for How to Play (zero dependencies) */
(function () {
  const DURATION_MS = 5500;

  /* 1. Desktop auto-advancing tablist + live phone crossfade */
  const stage = document.querySelector('[data-stage]');
  if (stage) {
    const tabs = Array.from(stage.querySelectorAll('[role="tab"]'));
    const screens = Array.from(stage.querySelectorAll('[data-screen]'));
    const panel = stage.querySelector('[role="tabpanel"]');

    if (tabs.length && screens.length) {
      let current = 0;
      let timerId = null;
      let paused = false;
      let inView = true;

      stage.style.setProperty('--stage-duration', DURATION_MS + 'ms');

      function stopTimer() {
        if (timerId !== null) {
          window.clearTimeout(timerId);
          timerId = null;
        }
      }

      function restartProgressBar(tab) {
        const bar = tab.querySelector('.beat-btn__progress');
        if (!bar) return;
        bar.style.animation = 'none';
        void bar.offsetWidth;
        bar.style.animation = '';
      }

      function scheduleNext() {
        stopTimer();
        if (paused || !inView || document.hidden) return;
        timerId = window.setTimeout(() => {
          activate(current + 1, false);
        }, DURATION_MS);
      }

      function activate(index, moveFocus) {
        current = (index + tabs.length) % tabs.length;

        tabs.forEach((tab, i) => {
          const selected = i === current;
          tab.setAttribute('aria-selected', selected ? 'true' : 'false');
          tab.tabIndex = selected ? 0 : -1;
          tab.classList.toggle('is-active', selected);
          if (selected) {
            restartProgressBar(tab);
            if (panel) panel.setAttribute('aria-labelledby', tab.id);
          }
        });

        const targetKey = tabs[current].getAttribute('data-target');
        screens.forEach((img) => {
          const active = img.getAttribute('data-screen') === targetKey;
          img.classList.toggle('is-active', active);
          img.setAttribute('aria-hidden', active ? 'false' : 'true');
        });

        if (moveFocus) {
          tabs[current].focus();
        }
        scheduleNext();
      }

      tabs.forEach((tab, i) => {
        tab.addEventListener('click', () => activate(i, false));
        tab.addEventListener('keydown', (e) => {
          const rtl = document.documentElement.dir === 'rtl';
          if (e.key === 'ArrowDown' || e.key === (rtl ? 'ArrowLeft' : 'ArrowRight')) {
            e.preventDefault();
            activate(i + 1, true);
          } else if (e.key === 'ArrowUp' || e.key === (rtl ? 'ArrowRight' : 'ArrowLeft')) {
            e.preventDefault();
            activate(i - 1, true);
          } else if (e.key === 'Home') {
            e.preventDefault();
            activate(0, true);
          } else if (e.key === 'End') {
            e.preventDefault();
            activate(tabs.length - 1, true);
          }
        });
      });

      function setPaused(nextPaused) {
        paused = nextPaused;
        stage.classList.toggle('is-paused', paused);
        if (paused) {
          stopTimer();
        } else {
          restartProgressBar(tabs[current]);
          scheduleNext();
        }
      }

      /* Pause only over the stages or the phone, not the surrounding section */
      const hoverZones = [stage.querySelector('[role="tablist"]'), panel].filter(Boolean);
      const inZones = (node) => hoverZones.some((zone) => zone.contains(node));
      hoverZones.forEach((zone) => {
        zone.addEventListener('mouseenter', () => setPaused(true));
        zone.addEventListener('mouseleave', () => setPaused(false));
        zone.addEventListener('focusin', () => setPaused(true));
        zone.addEventListener('focusout', (e) => {
          if (!inZones(e.relatedTarget)) setPaused(false);
        });
      });

      if ('IntersectionObserver' in window) {
        const observer = new IntersectionObserver(
          (entries) => {
            inView = entries[0].isIntersecting;
            stage.classList.toggle('is-paused', paused || !inView);
            if (inView && !paused) {
              restartProgressBar(tabs[current]);
              scheduleNext();
            } else {
              stopTimer();
            }
          },
          { threshold: 0.25 }
        );
        observer.observe(panel || stage);
      }

      document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
          stopTimer();
        } else if (inView && !paused) {
          restartProgressBar(tabs[current]);
          scheduleNext();
        }
      });

      activate(0, false);
    }
  }

  /* 2. Mobile swipeable gallery controls + synced dots */
  const mobileWrap = document.querySelector('[data-mobile-stage]');
  if (mobileWrap) {
    const track = mobileWrap.querySelector('.stage-mobile');
    const cards = Array.from(mobileWrap.querySelectorAll('.swipe-card'));
    const dots = Array.from(mobileWrap.querySelectorAll('.stage-dot'));
    const prevBtn = mobileWrap.querySelector('[data-mobile-prev]');
    const nextBtn = mobileWrap.querySelector('[data-mobile-next]');

    if (track && cards.length) {
      let activeIdx = 0;

      function updateDots(idx) {
        activeIdx = Math.max(0, Math.min(cards.length - 1, idx));
        dots.forEach((dot, i) => {
          dot.classList.toggle('is-active', i === activeIdx);
          dot.setAttribute('aria-current', i === activeIdx ? 'true' : 'false');
        });
      }

      function scrollToCard(idx) {
        const target = (idx + cards.length) % cards.length;
        cards[target].scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'start' });
        updateDots(target);
      }

      if (prevBtn) prevBtn.addEventListener('click', () => scrollToCard(activeIdx - 1));
      if (nextBtn) nextBtn.addEventListener('click', () => scrollToCard(activeIdx + 1));
      dots.forEach((dot, i) => dot.addEventListener('click', () => scrollToCard(i)));

      let scrollTick = null;
      track.addEventListener(
        'scroll',
        () => {
          if (scrollTick !== null) window.clearTimeout(scrollTick);
          scrollTick = window.setTimeout(() => {
            const trackRect = track.getBoundingClientRect();
            const isRtl = document.documentElement.dir === 'rtl';
            let best = 0;
            let bestDist = Infinity;
            cards.forEach((card, i) => {
              const r = card.getBoundingClientRect();
              const dist = isRtl
                ? Math.abs(r.right - trackRect.right)
                : Math.abs(r.left - trackRect.left);
              if (dist < bestDist) {
                bestDist = dist;
                best = i;
              }
            });
            updateDots(best);
          }, 80);
        },
        { passive: true }
      );

      updateDots(0);
    }
  }
})();
