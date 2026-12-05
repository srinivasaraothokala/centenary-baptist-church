import './ChristmasTheme.css';
import { ChristmasAudio } from './ChristmasAudio.js';

function createCrystalSprite(size = 48) {
  const sprite = document.createElement('canvas');
  sprite.width = size;
  sprite.height = size;
  const ctx = sprite.getContext('2d');
  const cx = size / 2;
  const cy = size / 2;
  const armLen = size * 0.42;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const branches = [
    { dist: armLen * 0.38, len: armLen * 0.24 },
    { dist: armLen * 0.68, len: armLen * 0.30 },
    { dist: armLen * 0.86, len: armLen * 0.15 }
  ];

  // Subtle winter-cyan halo so crystals stay crisp over both dark sky & light cards
  ctx.strokeStyle = 'rgba(125, 211, 252, 0.65)';
  ctx.shadowColor = 'rgba(14, 116, 144, 0.35)';
  ctx.shadowBlur = size * 0.16;
  for (let i = 0; i < 6; i++) {
    ctx.save();
    ctx.rotate((Math.PI / 3) * i);
    ctx.lineWidth = Math.max(2.0, size * 0.068);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -armLen);
    ctx.stroke();

    ctx.lineWidth = Math.max(1.6, size * 0.054);
    for (const b of branches) {
      ctx.beginPath();
      ctx.moveTo(-b.len * 0.72, -b.dist - b.len * 0.72);
      ctx.lineTo(0, -b.dist);
      ctx.lineTo(b.len * 0.72, -b.dist - b.len * 0.72);
      ctx.stroke();
    }
    ctx.restore();
  }

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.98)';
  ctx.shadowColor = 'rgba(186, 230, 253, 0.9)';
  ctx.shadowBlur = size * 0.1;
  for (let i = 0; i < 6; i++) {
    ctx.save();
    ctx.rotate((Math.PI / 3) * i);

    ctx.lineWidth = Math.max(1.2, size * 0.042);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -armLen);
    ctx.stroke();

    ctx.lineWidth = Math.max(1, size * 0.032);
    for (const b of branches) {
      ctx.beginPath();
      ctx.moveTo(-b.len * 0.72, -b.dist - b.len * 0.72);
      ctx.lineTo(0, -b.dist);
      ctx.lineTo(b.len * 0.72, -b.dist - b.len * 0.72);
      ctx.stroke();
    }

    ctx.restore();
  }

  ctx.beginPath();
  ctx.arc(0, 0, size * 0.055, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.restore();

  return sprite;
}

function createCrystalFlashSprite(size = 128) {
  const sprite = document.createElement('canvas');
  sprite.width = size;
  sprite.height = size;
  const ctx = sprite.getContext('2d');
  const cx = size / 2;
  const cy = size / 2;

  ctx.save();
  ctx.translate(cx, cy);

  // Soft prismatic radial glow core
  const rad = size * 0.48;
  const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, rad);
  grad.addColorStop(0, 'rgba(255, 255, 255, 0.98)');
  grad.addColorStop(0.28, 'rgba(186, 230, 253, 0.55)');
  grad.addColorStop(0.58, 'rgba(253, 230, 138, 0.18)');
  grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, rad, 0, Math.PI * 2);
  ctx.fill();

  const drawDiamondRay = (length, halfWidth, fillStyle, shadowColor) => {
    ctx.save();
    ctx.fillStyle = fillStyle;
    ctx.shadowColor = shadowColor;
    ctx.shadowBlur = size * 0.08;
    ctx.beginPath();
    ctx.moveTo(0, -length);
    ctx.lineTo(halfWidth, 0);
    ctx.lineTo(0, length);
    ctx.lineTo(-halfWidth, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };

  // 4 primary diamond star rays (0 deg & 90 deg)
  drawDiamondRay(size * 0.48, size * 0.045, '#FFFFFF', '#7DD3FC');
  ctx.save();
  ctx.rotate(Math.PI / 2);
  drawDiamondRay(size * 0.48, size * 0.045, '#FFFFFF', '#7DD3FC');
  ctx.restore();

  // 4 secondary golden-white crystal spikes (45 deg & 135 deg)
  ctx.save();
  ctx.rotate(Math.PI / 4);
  drawDiamondRay(size * 0.28, size * 0.032, '#FEF08A', 'rgba(253, 224, 71, 0.75)');
  ctx.rotate(Math.PI / 2);
  drawDiamondRay(size * 0.28, size * 0.032, '#FEF08A', 'rgba(253, 224, 71, 0.75)');
  ctx.restore();

  ctx.restore();
  return sprite;
}

function createBokehSprite(size = 24) {
  const sprite = document.createElement('canvas');
  sprite.width = size;
  sprite.height = size;
  const ctx = sprite.getContext('2d');
  const r = size / 2;
  const grad = ctx.createRadialGradient(r, r, r * 0.1, r, r, r);
  grad.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
  grad.addColorStop(0.45, 'rgba(232, 244, 255, 0.6)');
  grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(r, r, r, 0, Math.PI * 2);
  ctx.fill();
  return sprite;
}

function createGiftSvg() {
  return `
    <svg viewBox="0 0 24 26" width="26" height="29" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path d="M12 7 C9.5 3.5, 6 4, 6.8 7 C7.3 8.8, 10.2 8.8, 12 7.8 C13.8 8.8, 16.7 8.8, 17.2 7 C18 4, 14.5 3.5, 12 7 Z" stroke="#F2CC76" stroke-width="1.8" stroke-linejoin="round" fill="rgba(242,204,118,0.22)" />
      <rect x="2.5" y="7.5" width="19" height="4.5" rx="1.3" fill="#991B26" stroke="#F2CC76" stroke-width="0.9" />
      <rect x="4" y="12" width="16" height="11.5" rx="1.6" fill="#7F141D" stroke="#E5BE6A" stroke-width="0.8" />
      <rect x="10.4" y="7.5" width="3.2" height="16" fill="#F2CC76" />
      <rect x="4" y="16.2" width="16" height="2.6" fill="#F2CC76" />
    </svg>
  `;
}

function createSantaMarkup() {
  return `
    <div class="cbc-santa-track" id="cbc-santa-track" aria-hidden="false">
      <div class="cbc-gifts-layer" id="cbc-gifts-layer" aria-hidden="true"></div>
      <div class="cbc-santa-walker" id="cbc-santa-walker">
        <div class="cbc-santa-bubble" id="cbc-santa-bubble" role="status" aria-live="polite">
          ✨ Merry Christmas! Peace &amp; Joy from CBC
        </div>
        <div class="cbc-santa-figure" aria-hidden="true">
          <span class="cbc-santa-glow" aria-hidden="true"></span>
          <img
            src="/images/santa-sleigh-reindeer.webp"
            class="cbc-santa-img"
            alt=""
            width="510"
            height="208"
            draggable="false"
          />
        </div>
      </div>
    </div>
  `;
}

export class ChristmasTheme {
  constructor() {
    this.canvas = null;
    this.ctx = null;

    this.flakes = [];
    this.trailPoints = [];
    this.flashes = [];
    this.sparks = [];

    this.rafId = null;
    this.lastTime = 0;
    this.width = 0;
    this.height = 0;
    this.crystalSprite = null;
    this.flashSprite = null;
    this.bokehSprite = null;

    this.santaTrack = null;
    this.giftsLayer = null;
    this.santaWalker = null;
    this.santaBubble = null;
    this.santaState = {
      active: false,
      waitTimer: null,
      t: 0,
      duration: 8.4,
      x: -560,
      y: 520,
      scale: 1.14,
      angleDeg: -14,
      milestonesHit: new Set()
    };

    this.motionQuery = typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)')
      : null;

    this.adminEnabled = Boolean(window.__cbcChristmasEnabled);

    this.audio = new ChristmasAudio(() => {
      if (!this.shouldAnimateSanta()) return;
      if (this.santaState.active) {
        this.audio.startFlightMusic();
      } else {
        window.setTimeout(() => {
          if (this.shouldAnimateSanta() && !this.santaState.active) {
            this._startFlightNow();
          }
        }, 200);
      }
    });

    this._onResize = this._onResize.bind(this);
    this._onVisibilityChange = this._onVisibilityChange.bind(this);
    this._onRouteChange = this._onRouteChange.bind(this);
    this._onMotionChange = this._onMotionChange.bind(this);
    this._onChristmasModeChange = this._onChristmasModeChange.bind(this);
    this._tick = this._tick.bind(this);

    this.init();
  }

  isAdminRoute() {
    return (window.location.hash || '').startsWith('#/admin');
  }

  shouldShowSnow() {
    return this.adminEnabled
      && !this.isAdminRoute()
      && !document.hidden
      && !(this.motionQuery && this.motionQuery.matches);
  }

  shouldAnimateSanta() {
    return this.adminEnabled
      && !this.isAdminRoute()
      && !document.hidden
      && !(this.motionQuery && this.motionQuery.matches);
  }

  hasActiveVfx() {
    return this.trailPoints.length > 0 || this.flashes.length > 0 || this.sparks.length > 0;
  }

  init() {
    if (document.getElementById('cbc-snow-canvas')) return;

    this.crystalSprite = createCrystalSprite(56);
    this.flashSprite = createCrystalFlashSprite(128);
    this.bokehSprite = createBokehSprite(28);

    const canvas = document.createElement('canvas');
    canvas.id = 'cbc-snow-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.appendChild(canvas);
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');

    document.body.insertAdjacentHTML('beforeend', createSantaMarkup());
    this.santaTrack = document.getElementById('cbc-santa-track');
    this.giftsLayer = document.getElementById('cbc-gifts-layer');
    this.santaWalker = document.getElementById('cbc-santa-walker');
    this.santaBubble = document.getElementById('cbc-santa-bubble');

    window.addEventListener('resize', this._onResize, { passive: true });
    window.addEventListener('hashchange', this._onRouteChange);
    window.addEventListener('christmasModeChanged', this._onChristmasModeChange);
    document.addEventListener('visibilitychange', this._onVisibilityChange);
    if (this.motionQuery) {
      this.motionQuery.addEventListener('change', this._onMotionChange);
    }

    this._onResize();
    this._syncState();
  }

  _targetFlakeCount() {
    return this.width < 768 ? 46 : 86;
  }

  _createFlake(randomY = false) {
    const roll = Math.random();
    let kind = 'dust';
    if (roll > 0.80) kind = 'crystal';
    else if (roll > 0.52) kind = 'bokeh';

    if (kind === 'crystal') {
      return {
        kind,
        x: Math.random() * this.width,
        y: randomY ? Math.random() * this.height : -26 - Math.random() * 40,
        size: 13 + Math.random() * 14,
        speedY: 42 + Math.random() * 38,
        speedX: -6 + Math.random() * 14,
        swayAmp: 12 + Math.random() * 16,
        swayFreq: 0.45 + Math.random() * 0.55,
        phase: Math.random() * Math.PI * 2,
        rotation: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() < 0.5 ? -1 : 1) * (0.25 + Math.random() * 0.55),
        opacity: 0.65 + Math.random() * 0.30
      };
    }

    if (kind === 'bokeh') {
      return {
        kind,
        x: Math.random() * this.width,
        y: randomY ? Math.random() * this.height : -16 - Math.random() * 25,
        size: 6 + Math.random() * 8,
        speedY: 36 + Math.random() * 36,
        speedX: -4 + Math.random() * 10,
        swayAmp: 10 + Math.random() * 16,
        swayFreq: 0.4 + Math.random() * 0.6,
        phase: Math.random() * Math.PI * 2,
        opacity: 0.35 + Math.random() * 0.40
      };
    }

    return {
      kind: 'dust',
      x: Math.random() * this.width,
      y: randomY ? Math.random() * this.height : -8 - Math.random() * 20,
      size: 1.2 + Math.random() * 2.0,
      speedY: 26 + Math.random() * 30,
      speedX: -3 + Math.random() * 8,
      swayAmp: 6 + Math.random() * 12,
      swayFreq: 0.5 + Math.random() * 0.7,
      phase: Math.random() * Math.PI * 2,
      opacity: 0.40 + Math.random() * 0.45
    };
  }

  _populateFlakes() {
    const count = this._targetFlakeCount();
    if (this.flakes.length > count) {
      this.flakes.length = count;
    }
    while (this.flakes.length < count) {
      this.flakes.push(this._createFlake(true));
    }
  }

  _onResize() {
    if (!this.canvas || !this.ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = Math.floor(this.width * dpr);
    this.canvas.height = Math.floor(this.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this._populateFlakes();
  }

  _onRouteChange() {
    this._syncState();
    if (this.shouldAnimateSanta() && !this.santaState.active) {
      this._scheduleNextSantaFlight(550);
    }
  }

  _onVisibilityChange() {
    this._syncState();
  }

  _onMotionChange() {
    this._syncState();
  }

  _onChristmasModeChange(event) {
    this.adminEnabled = Boolean(event?.detail?.enabled);
    this._syncState();
  }

  _santaDims() {
    if (this.width >= 1024) return { w: 510, h: 208 };
    if (this.width >= 640) return { w: 390, h: 159 };
    return { w: 285, h: 116 };
  }

  _evalFlightPose(t) {
    const W = this.width || 1280;
    const H = this.height || 720;
    const { w } = this._santaDims();

    const P0 = { x: -w * 0.95, y: H * 0.86 };
    const P1 = { x: W * 0.25, y: H * 0.79 };
    const P2 = { x: W * 0.57, y: H * 0.27 };
    const P3 = { x: W + w * 0.35, y: Math.max(145, H * 0.17) };

    const u = 1 - t;
    const x = u * u * u * P0.x
      + 3 * u * u * t * P1.x
      + 3 * u * t * t * P2.x
      + t * t * t * P3.x;
    const y = u * u * u * P0.y
      + 3 * u * u * t * P1.y
      + 3 * u * t * t * P2.y
      + t * t * t * P3.y;

    const dx = 3 * u * u * (P1.x - P0.x)
      + 6 * u * t * (P2.x - P1.x)
      + 3 * t * t * (P3.x - P2.x);
    const dy = 3 * u * u * (P1.y - P0.y)
      + 6 * u * t * (P2.y - P1.y)
      + 3 * t * t * (P3.y - P2.y);

    const angleDeg = Math.max(-23, Math.min(-4, Math.atan2(dy, dx) * (180 / Math.PI)));
    const smooth = t * t * (3 - 2 * t);
    const scale = 1.14 - 0.38 * smooth;

    return { x, y, scale, angleDeg };
  }

  _localToViewport(x, y, w, h, scale, angleDeg, lx, ly) {
    const rad = angleDeg * (Math.PI / 180);
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    const cx = x + w * 0.5;
    const cy = y + h * 0.5;
    return {
      vx: cx + (lx * cos - ly * sin) * scale,
      vy: cy + (lx * sin + ly * cos) * scale
    };
  }

  _panForViewportX(vx) {
    if (!this.width) return 0;
    return Math.max(-0.85, Math.min(0.85, (vx / this.width) * 1.7 - 0.85));
  }

  _spawnSparks(sx, sy, count = 14, speedMul = 1.0) {
    const colors = ['#FFFFFF', '#BAE6FD', '#FDE68A', '#7DD3FC'];
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = (36 + Math.random() * 110) * speedMul;
      this.sparks.push({
        x: sx,
        y: sy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 12,
        size: 1.6 + Math.random() * 2.8,
        life: 0,
        maxLife: 0.48 + Math.random() * 0.42,
        color: colors[i % colors.length]
      });
    }
  }

  _triggerCrystalFlash(fx, fy, scaleMul = 1.0, withSound = true, sparkCount = 14) {
    this.flashes.push({
      x: fx,
      y: fy,
      life: 0,
      maxLife: 0.65,
      scaleMul,
      rotation: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() < 0.5 ? -1 : 1) * (1.2 + Math.random() * 0.9)
    });
    this._spawnSparks(fx, fy, sparkCount, scaleMul);

    if (withSound) {
      this.audio.playCrystalSparkle(this._panForViewportX(fx));
    }
    this._ensureCanvasAndLoop();
  }

  _spawnFallingGift(vx, vy, scale = 1.0, offsetX = 0) {
    if (!this.giftsLayer || this.giftsLayer.childElementCount > 12) return;
    const fallDist = Math.round((110 + Math.random() * 50) * Math.max(0.75, scale));
    const driftX = Math.round(-28 + Math.random() * 44);
    const rot = Math.round(-30 + Math.random() * 60);
    const dur = 1.85 + Math.random() * 0.55;

    const giftEl = document.createElement('div');
    giftEl.className = 'cbc-dropped-gift';
    giftEl.style.left = `${Math.round(vx + offsetX)}px`;
    giftEl.style.top = `${Math.round(vy)}px`;
    giftEl.style.setProperty('--fall-y', `${fallDist}px`);
    giftEl.style.setProperty('--drift-x', `${driftX}px`);
    giftEl.style.setProperty('--gift-rot', `${rot}deg`);
    giftEl.style.animationDuration = `${dur.toFixed(2)}s`;
    giftEl.innerHTML = createGiftSvg();

    const cleanup = () => giftEl.remove();
    giftEl.addEventListener('animationend', cleanup, { once: true });
    window.setTimeout(cleanup, Math.ceil(dur * 1000) + 250);
    this.giftsLayer.appendChild(giftEl);
  }

  _applySantaTransform() {
    if (!this.santaWalker) return;
    const { x, y, scale, angleDeg } = this.santaState;
    this.santaWalker.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) scale(${scale.toFixed(3)}) rotate(${angleDeg.toFixed(2)}deg)`;
    this.santaWalker.style.setProperty('--counter-rot', `${(-angleDeg).toFixed(2)}deg`);
  }

  _updateBubblePlacement() {
    if (!this.santaBubble) return;
    const { w } = this._santaDims();
    const { x, y } = this.santaState;
    const cx = x + w * 0.5;
    if (cx < 190) {
      this.santaBubble.dataset.align = 'left';
    } else if (cx > this.width - 190) {
      this.santaBubble.dataset.align = 'right';
    } else {
      this.santaBubble.dataset.align = 'center';
    }
    this.santaBubble.dataset.vpos = y < 155 ? 'below' : 'above';
  }

  _startFlightNow() {
    window.clearTimeout(this.santaState.waitTimer);
    this.santaState.waitTimer = null;
    if (!this.shouldAnimateSanta() || !this.santaWalker) return;

    const { w } = this._santaDims();
    this.santaState.t = 0;
    this.santaState.duration = this.width < 640 ? 7.0 : 8.4;
    this.santaState.milestonesHit.clear();
    this.trailPoints.length = 0;

    const pose = this._evalFlightPose(0);
    this.santaState.x = pose.x;
    this.santaState.y = pose.y;
    this.santaState.scale = pose.scale;
    this.santaState.angleDeg = pose.angleDeg;
    this.santaState.active = true;

    this.santaWalker.dataset.dir = 'ltr';
    this.santaWalker.classList.remove('is-greeting');
    this._applySantaTransform();
    this.santaWalker.classList.add('is-walking');
    this.audio.startFlightMusic();

    if (w > 0) {
      this._ensureCanvasAndLoop();
    }
  }

  _scheduleNextSantaFlight(delayMs) {
    window.clearTimeout(this.santaState.waitTimer);
    this.santaState.active = false;
    this.santaWalker?.classList.remove('is-walking');
    if (!this.shouldAnimateSanta()) return;

    this.santaState.waitTimer = window.setTimeout(() => {
      this.santaState.waitTimer = null;
      this._startFlightNow();
    }, delayMs);
  }

  _ensureCanvasAndLoop() {
    if (this.canvas && (this.shouldShowSnow() || (this.shouldAnimateSanta() && (this.santaState.active || this.hasActiveVfx())))) {
      this.canvas.style.display = 'block';
      this._ensureLoopRunning();
    }
  }

  _syncState() {
    const onAdmin = this.isAdminRoute();

    document.body.classList.toggle('christmas-public', this.adminEnabled && !onAdmin);

    const showSanta = this.shouldAnimateSanta();
    this.audio.setEnabled(showSanta);

    if (this.santaTrack) {
      this.santaTrack.style.display = showSanta ? 'block' : 'none';
      if (showSanta && !this.santaState.active && !this.santaState.waitTimer) {
        this._scheduleNextSantaFlight(650);
      } else if (!showSanta) {
        window.clearTimeout(this.santaState.waitTimer);
        this.santaState.waitTimer = null;
        this.santaState.active = false;
        this.santaState.milestonesHit.clear();
        this.trailPoints.length = 0;
        this.flashes.length = 0;
        this.sparks.length = 0;
        this.audio.stopImmediate();
        if (this.giftsLayer) this.giftsLayer.innerHTML = '';
        this.santaWalker?.classList.remove('is-walking', 'is-greeting');
      }
    }

    const canvasWanted = this.shouldShowSnow() || (this.shouldAnimateSanta() && (this.santaState.active || this.hasActiveVfx()));
    if (canvasWanted) {
      if (this.canvas) this.canvas.style.display = 'block';
      this._ensureLoopRunning();
    } else {
      this._stop();
      if (this.canvas) {
        this.ctx?.clearRect(0, 0, this.width, this.height);
        this.canvas.style.display = 'none';
      }
    }
  }

  _ensureLoopRunning() {
    if (this.rafId !== null) return;
    this.lastTime = performance.now();
    this.rafId = window.requestAnimationFrame(this._tick);
  }

  _stop() {
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  _tick(now) {
    const snowActive = this.shouldShowSnow();
    const santaMoving = this.shouldAnimateSanta() && this.santaState.active;
    const vfxActive = this.shouldAnimateSanta() && this.hasActiveVfx();

    if (!snowActive && !santaMoving && !vfxActive) {
      this.ctx?.clearRect(0, 0, this.width, this.height);
      if (this.canvas) this.canvas.style.display = 'none';
      this.rafId = null;
      return;
    }

    const dt = Math.min((now - this.lastTime) / 1000, 0.05);
    this.lastTime = now;
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);

    // 1. Background crystal snowfall (skips cleanly if visitor toggled Snow Off)
    if (snowActive) {
      const windX = Math.sin(now * 0.00025) * 14;
      for (let i = 0; i < this.flakes.length; i++) {
        const f = this.flakes[i];
        f.y += f.speedY * dt;
        f.x += (f.speedX + windX) * dt;
        f.phase += f.swayFreq * dt;

        if (f.x > this.width + 32) f.x = -32;
        else if (f.x < -32) f.x = this.width + 32;

        if (f.y - f.size > this.height) {
          this.flakes[i] = this._createFlake(false);
          continue;
        }

        const drawX = f.x + Math.sin(f.phase) * f.swayAmp;
        if (f.kind === 'crystal') {
          f.rotation += f.rotSpeed * dt;
          ctx.save();
          ctx.globalAlpha = f.opacity;
          ctx.translate(drawX, f.y);
          ctx.rotate(f.rotation);
          const half = f.size / 2;
          ctx.drawImage(this.crystalSprite, -half, -half, f.size, f.size);
          ctx.restore();
        } else if (f.kind === 'bokeh') {
          ctx.save();
          ctx.globalAlpha = f.opacity;
          const half = f.size / 2;
          ctx.drawImage(this.bokehSprite, drawX - half, f.y - half, f.size, f.size);
          ctx.restore();
        } else {
          ctx.beginPath();
          ctx.arc(drawX, f.y, f.size, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(255, 255, 255, ${f.opacity})`;
          ctx.fill();
        }
      }
    }

    // 2. Ascending Bezier Santa Flight + Milestones (never pauses on cursor)
    if (santaMoving && this.santaWalker) {
      const { w, h } = this._santaDims();

      this.santaState.t = Math.min(1, this.santaState.t + dt / this.santaState.duration);
      const pose = this._evalFlightPose(this.santaState.t);
      const floatY = Math.sin(now * 0.0042) * 5;
      this.santaState.x = pose.x;
      this.santaState.y = pose.y + floatY;
      this.santaState.scale = pose.scale;
      this.santaState.angleDeg = pose.angleDeg;
      this._applySantaTransform();

      const t = this.santaState.t;
      const { x, y, scale, angleDeg } = this.santaState;

      // Auto-show festive greeting during each climb across the viewport
      const autoGreet = t >= 0.14 && t <= 0.82;
      this.santaWalker.classList.toggle('is-greeting', autoGreet);
      if (autoGreet) {
        this._updateBubblePlacement();
      }

      // Exact viewport anchors along rotated & scaled sleigh/reindeer
      const runnerTail = this._localToViewport(x, y, w, h, scale, angleDeg, -w * 0.42, h * 0.34);
      const leadReindeer = this._localToViewport(x, y, w, h, scale, angleDeg, w * 0.42, -h * 0.14);
      const sleighBasket = this._localToViewport(x, y, w, h, scale, angleDeg, -w * 0.24, h * 0.26);

      // Push glowing ribbon trail & runner stardust
      this.trailPoints.push({ x: runnerTail.vx, y: runnerTail.vy, age: 0 });
      if (this.trailPoints.length > 38) {
        this.trailPoints.shift();
      }
      this._spawnSparks(runnerTail.vx, runnerTail.vy, 1, 0.55);
      this._spawnSparks(leadReindeer.vx, leadReindeer.vy + 14, 1, 0.45);

      // Synchronized Crystal Flash Milestones & Gift Drops
      const hit = this.santaState.milestonesHit;
      if (t >= 0.08 && !hit.has('entry')) {
        hit.add('entry');
        this._triggerCrystalFlash(leadReindeer.vx, leadReindeer.vy, 1.0, true, 14);
      }
      if (t >= 0.30 && !hit.has('g1')) {
        hit.add('g1');
        this._triggerCrystalFlash(sleighBasket.vx, sleighBasket.vy, 0.85, true, 12);
        this._spawnFallingGift(sleighBasket.vx, sleighBasket.vy, scale);
      }
      if (t >= 0.52 && !hit.has('g2')) {
        hit.add('g2');
        this._triggerCrystalFlash(sleighBasket.vx, sleighBasket.vy, 0.85, true, 12);
        this._spawnFallingGift(sleighBasket.vx, sleighBasket.vy, scale);
      }
      if (t >= 0.72 && !hit.has('g3')) {
        hit.add('g3');
        this._triggerCrystalFlash(sleighBasket.vx, sleighBasket.vy, 0.85, true, 12);
        this._spawnFallingGift(sleighBasket.vx, sleighBasket.vy, scale);
      }
      if (t >= 0.86 && !hit.has('fadeout')) {
        hit.add('fadeout');
        this.audio.fadeOutFlightMusic();
      }
      if (t >= 0.88 && !hit.has('finale')) {
        hit.add('finale');
        const sleighCrest = this._localToViewport(x, y, w, h, scale, angleDeg, -w * 0.16, -h * 0.22);
        this._triggerCrystalFlash(leadReindeer.vx, leadReindeer.vy, 1.15, true, 14);
        this._triggerCrystalFlash(sleighCrest.vx, sleighCrest.vy, 0.95, false, 10);
      }

      if (t >= 1) {
        this.santaWalker.classList.remove('is-greeting');
        this._scheduleNextSantaFlight(15000);
      }
    }

    // 3. Draw additive Golden-Ice Ribbon Trail
    for (let i = this.trailPoints.length - 1; i >= 0; i--) {
      this.trailPoints[i].age += dt;
      if (this.trailPoints[i].age >= 0.75) {
        this.trailPoints.splice(i, 1);
      }
    }
    if (this.trailPoints.length > 2) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      for (let i = 1; i < this.trailPoints.length - 1; i++) {
        const p0 = this.trailPoints[i - 1];
        const p1 = this.trailPoints[i];
        const p2 = this.trailPoints[i + 1];
        const mx1 = (p0.x + p1.x) * 0.5;
        const my1 = (p0.y + p1.y) * 0.5;
        const mx2 = (p1.x + p2.x) * 0.5;
        const my2 = (p1.y + p2.y) * 0.5;
        const fade = Math.max(0, 1 - p1.age / 0.75);

        ctx.beginPath();
        ctx.moveTo(mx1, my1);
        ctx.quadraticCurveTo(p1.x, p1.y, mx2, my2);
        ctx.strokeStyle = `rgba(125, 211, 252, ${(0.26 * fade).toFixed(3)})`;
        ctx.lineWidth = Math.max(0.5, 16 * fade);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(mx1, my1);
        ctx.quadraticCurveTo(p1.x, p1.y, mx2, my2);
        ctx.strokeStyle = `rgba(253, 224, 71, ${(0.45 * fade).toFixed(3)})`;
        ctx.lineWidth = Math.max(0.5, 7 * fade);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(mx1, my1);
        ctx.quadraticCurveTo(p1.x, p1.y, mx2, my2);
        ctx.strokeStyle = `rgba(255, 255, 255, ${(0.80 * fade).toFixed(3)})`;
        ctx.lineWidth = Math.max(0.4, 2.5 * fade);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 4. Draw Prismatic Crystal Flash Starbursts
    if (this.flashes.length > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = this.flashes.length - 1; i >= 0; i--) {
        const fl = this.flashes[i];
        fl.life += dt;
        if (fl.life >= fl.maxLife) {
          this.flashes.splice(i, 1);
          continue;
        }
        const p = fl.life / fl.maxLife;
        const env = p < 0.22 ? p / 0.22 : Math.pow(1 - (p - 0.22) / 0.78, 1.5);
        const drawSize = (58 + 78 * Math.sin(p * Math.PI * 0.7)) * fl.scaleMul;
        fl.rotation += fl.rotSpeed * dt;

        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, env));
        ctx.translate(fl.x, fl.y);
        ctx.rotate(fl.rotation);
        ctx.drawImage(this.flashSprite, -drawSize / 2, -drawSize / 2, drawSize, drawSize);
        ctx.restore();
      }
      ctx.restore();
    }

    // 5. Draw Radial Twinkling Stardust Sparks
    if (this.sparks.length > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = this.sparks.length - 1; i >= 0; i--) {
        const sp = this.sparks[i];
        sp.life += dt;
        if (sp.life >= sp.maxLife) {
          this.sparks.splice(i, 1);
          continue;
        }
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.vy += 28 * dt;
        const p = sp.life / sp.maxLife;
        const twinkle = 0.65 + 0.35 * Math.sin(now * 0.03 + i);
        ctx.globalAlpha = Math.max(0, (1 - p) * twinkle);
        ctx.fillStyle = sp.color;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.size * (1 - p * 0.45), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    this.rafId = window.requestAnimationFrame(this._tick);
  }
}
