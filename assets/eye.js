/* 1:1 port of Crime Seen BlinkingEyeKeyhole.kt — always active with organic random blink cadence */
(function () {
  const canvas = document.getElementById('blinking-eye');
  if (!canvas || !canvas.getContext) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const VIEW_W = 70;
  const VIEW_H = 44;
  const CX = 54;
  const CY = 54;
  const IRIS_R = 15.5;
  const KEY_HEAD_R = 4.2;
  const KEY_HEAD_Y = 50.2;
  const SLIT_THRESHOLD = 0.18;

  const CLOSE_MS = 170;
  const HOLD_MS = 95;
  const OPEN_MS = 250;
  const TOTAL_MS = CLOSE_MS + HOLD_MS + OPEN_MS;

  const FIRST_BLINK_MIN_MS = 900;
  const FIRST_BLINK_MAX_MS = 1600;
  const INTERVAL_MIN_MS = 1600;
  const INTERVAL_MAX_MS = 4400;
  const DOUBLE_BLINK_CHANCE = 0.25;
  const DOUBLE_BLINK_GAP_MS = 170;

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const cssW = 176;
  const cssH = 110;
  canvas.width = Math.round(cssW * dpr);
  canvas.height = Math.round(cssH * dpr);
  ctx.scale(dpr, dpr);

  const unit = Math.min(cssW / VIEW_W, cssH / VIEW_H);
  const ox = cssW * 0.5 - CX * unit;
  const oy = cssH * 0.5 - CY * unit;
  const vx = (x) => ox + x * unit;
  const vy = (y) => oy + y * unit;

  function randRange(min, max) {
    return min + Math.random() * (max - min);
  }

  function draw(open, irisScale) {
    ctx.clearRect(0, 0, cssW, cssH);
    const o = Math.max(0, Math.min(1, open));
    const uOuter = CY - 16 * o;
    const uPeak = CY - 20 * o;
    const lOuter = CY + 16 * o;
    const lPeak = CY + 20 * o;

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(vx(22), vy(CY));
    ctx.bezierCurveTo(vx(32), vy(uOuter), vx(45), vy(uPeak), vx(54), vy(uPeak));
    ctx.bezierCurveTo(vx(63), vy(uPeak), vx(76), vy(uOuter), vx(86), vy(CY));
    ctx.bezierCurveTo(vx(76), vy(lOuter), vx(63), vy(lPeak), vx(54), vy(lPeak));
    ctx.bezierCurveTo(vx(45), vy(lPeak), vx(32), vy(lOuter), vx(22), vy(CY));
    ctx.closePath();

    if (o > 0.01) {
      ctx.fillStyle = '#F0EEE9';
      ctx.fill();
      ctx.clip();

      const px = vx(CX);
      const py = vy(CY);
      ctx.translate(px, py);
      ctx.scale(irisScale, irisScale);
      ctx.translate(-px, -py);

      ctx.fillStyle = '#D93B3B';
      ctx.beginPath();
      ctx.arc(px, py, IRIS_R * unit, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#141418';
      ctx.beginPath();
      ctx.arc(vx(CX), vy(KEY_HEAD_Y), KEY_HEAD_R * unit, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(vx(51.6), vy(52.8));
      ctx.lineTo(vx(56.4), vy(52.8));
      ctx.lineTo(vx(58), vy(63.5));
      ctx.lineTo(vx(50), vy(63.5));
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    const slitAlpha = Math.max(0, Math.min(1, 1 - o / SLIT_THRESHOLD));
    if (slitAlpha > 0) {
      ctx.save();
      ctx.strokeStyle = 'rgba(240, 238, 233, ' + slitAlpha + ')';
      ctx.lineWidth = Math.max(1.8, 1.3 * unit);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(vx(22), vy(CY));
      ctx.lineTo(vx(86), vy(CY));
      ctx.stroke();
      ctx.restore();
    }
  }

  draw(1, 1);

  const easeIn = (t) => t * t * t;
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  let timerId = null;
  let blinking = false;

  function scheduleBlink(delayMs) {
    if (timerId !== null) window.clearTimeout(timerId);
    timerId = window.setTimeout(() => {
      timerId = null;
      runBlink(false);
    }, delayMs);
  }

  function runBlink(isSecondOfDouble) {
    if (document.hidden) {
      scheduleBlink(1200);
      return;
    }
    if (blinking) return;
    blinking = true;
    const start = performance.now();

    function step(now) {
      const dt = now - start;
      if (dt < CLOSE_MS) {
        draw(1 - easeIn(dt / CLOSE_MS), 1);
        window.requestAnimationFrame(step);
      } else if (dt < CLOSE_MS + HOLD_MS) {
        draw(0, 0.92);
        window.requestAnimationFrame(step);
      } else if (dt < TOTAL_MS) {
        const p = easeOut((dt - CLOSE_MS - HOLD_MS) / OPEN_MS);
        draw(p, 0.92 + 0.08 * p);
        window.requestAnimationFrame(step);
      } else {
        draw(1, 1);
        blinking = false;
        if (!isSecondOfDouble && Math.random() < DOUBLE_BLINK_CHANCE) {
          timerId = window.setTimeout(() => {
            timerId = null;
            runBlink(true);
          }, DOUBLE_BLINK_GAP_MS);
        } else {
          scheduleBlink(randRange(INTERVAL_MIN_MS, INTERVAL_MAX_MS));
        }
      }
    }

    window.requestAnimationFrame(step);
  }

  canvas.style.cursor = 'pointer';
  canvas.addEventListener('click', function () {
    if (timerId !== null) {
      window.clearTimeout(timerId);
      timerId = null;
    }
    runBlink(true);
  });

  document.addEventListener('visibilitychange', function () {
    if (document.hidden && timerId !== null) {
      window.clearTimeout(timerId);
      timerId = null;
      draw(1, 1);
    } else if (!document.hidden && !blinking && timerId === null) {
      scheduleBlink(randRange(FIRST_BLINK_MIN_MS, FIRST_BLINK_MAX_MS));
    }
  });

  scheduleBlink(randRange(FIRST_BLINK_MIN_MS, FIRST_BLINK_MAX_MS));
})();
