/**
 * Holiday audio manager driving the bundled Jingle Bells track with smooth fades
 * plus subtle non-pitched crystal sparkle accents synchronized to flight VFX.
 */
export class ChristmasAudio {
  constructor(onUnlockCallback) {
    this.onUnlockCallback = typeof onUnlockCallback === 'function' ? onUnlockCallback : null;
    this.enabled = true;
    this.wantPlaying = false;
    this._unlocked = false;
    this._unlockedNotified = false;
    this._unlockAttached = false;
    this._fadeRaf = null;

    this.bgm = new Audio('/audio/christmas-jingle-bells.mp3');
    this.bgm.loop = true;
    this.bgm.preload = 'auto';
    this.bgm.volume = 0;

    // Lightweight Web Audio nodes solely for non-pitched crystal sparkle bursts
    this.ctx = null;
    this.noiseBuffer = null;

    this._handleUserGesture = this._handleUserGesture.bind(this);
    this._attachUnlockListeners();
  }

  isUnlocked() {
    return this._unlocked;
  }

  setEnabled(nextEnabled) {
    this.enabled = Boolean(nextEnabled);
    if (this.enabled) {
      if (!this._unlocked) {
        this._attachUnlockListeners();
      }
    } else {
      this.stopImmediate();
      this._detachUnlockListeners();
    }
  }

  _cancelFade() {
    if (this._fadeRaf !== null) {
      window.cancelAnimationFrame(this._fadeRaf);
      this._fadeRaf = null;
    }
  }

  _fadeTo(targetVol, durationMs, pauseOnZero = false) {
    this._cancelFade();
    const startVol = this.bgm.volume;
    const clampedTarget = Math.max(0, Math.min(1, targetVol));
    if (durationMs <= 0) {
      this.bgm.volume = clampedTarget;
      if (pauseOnZero && clampedTarget === 0) {
        this.bgm.pause();
      }
      return;
    }

    const startTime = performance.now();
    const step = (now) => {
      const progress = Math.min(1, (now - startTime) / durationMs);
      this.bgm.volume = Math.max(0, Math.min(1, startVol + (clampedTarget - startVol) * progress));
      if (progress < 1) {
        this._fadeRaf = window.requestAnimationFrame(step);
      } else {
        this._fadeRaf = null;
        if (pauseOnZero && clampedTarget === 0) {
          this.bgm.pause();
        }
      }
    };
    this._fadeRaf = window.requestAnimationFrame(step);
  }

  _ensureSparkleGraph() {
    if (this.ctx) return true;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;
    try {
      const ctx = new AudioCtx();
      const len = Math.floor(ctx.sampleRate * 0.25);
      const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.ctx = ctx;
      this.noiseBuffer = buffer;
      return true;
    } catch {
      return false;
    }
  }

  _attachUnlockListeners() {
    if (this._unlockAttached) return;
    this._unlockAttached = true;
    window.addEventListener('pointerdown', this._handleUserGesture, { capture: true, passive: true });
    window.addEventListener('mousedown', this._handleUserGesture, { capture: true, passive: true });
    window.addEventListener('click', this._handleUserGesture, { capture: true, passive: true });
    window.addEventListener('touchstart', this._handleUserGesture, { capture: true, passive: true });
    window.addEventListener('keydown', this._handleUserGesture, { capture: true, passive: true });
  }

  _detachUnlockListeners() {
    if (!this._unlockAttached) return;
    this._unlockAttached = false;
    window.removeEventListener('pointerdown', this._handleUserGesture, { capture: true });
    window.removeEventListener('mousedown', this._handleUserGesture, { capture: true });
    window.removeEventListener('click', this._handleUserGesture, { capture: true });
    window.removeEventListener('touchstart', this._handleUserGesture, { capture: true });
    window.removeEventListener('keydown', this._handleUserGesture, { capture: true });
  }

  _handleUserGesture() {
    if (!this.enabled) return;
    this.unlock();
  }

  async unlock() {
    if (!this.enabled) return false;
    try {
      if (this._ensureSparkleGraph() && this.ctx.state !== 'running') {
        this.ctx.resume().catch(() => {});
      }
      await this.bgm.play();
      this._unlocked = true;
      this._detachUnlockListeners();

      if (this.wantPlaying) {
        this._fadeTo(0.70, 750, false);
      } else {
        this.bgm.pause();
        this.bgm.volume = 0;
      }

      if (!this._unlockedNotified) {
        this._unlockedNotified = true;
        this.onUnlockCallback?.();
      }
      return true;
    } catch {
      // Autoplay blocked until user gesture; listeners remain attached
      return false;
    }
  }

  startFlightMusic() {
    this.wantPlaying = true;
    if (!this.enabled) return;

    this._cancelFade();
    this.bgm.play().then(() => {
      this._unlocked = true;
      this._detachUnlockListeners();
      if (this.enabled && this.wantPlaying) {
        this._fadeTo(0.70, 750, false);
      }
    }).catch(() => {
      // Blocked until user interacts; _handleUserGesture will trigger callback
    });
  }

  fadeOutFlightMusic() {
    this.wantPlaying = false;
    if (!this.bgm.paused) {
      this._fadeTo(0, 1600, true);
    } else {
      this._cancelFade();
      this.bgm.volume = 0;
    }
  }

  stopImmediate() {
    this.wantPlaying = false;
    this._cancelFade();
    try {
      this.bgm.volume = 0;
      this.bgm.pause();
    } catch {
      // Ignore audio element pause errors
    }
  }

  playCrystalSparkle(pan = 0) {
    if (!this.enabled || !this._unlocked) return;
    try {
      if (!this._ensureSparkleGraph() || !this.noiseBuffer) return;
      if (this.ctx.state !== 'running') {
        this.ctx.resume().catch(() => {});
        return;
      }

      const ctx = this.ctx;
      const now = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 5200;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.08, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.10);

      src.connect(hp);
      hp.connect(gain);

      if (typeof ctx.createStereoPanner === 'function') {
        const panner = ctx.createStereoPanner();
        panner.pan.value = Math.max(-0.85, Math.min(0.85, Number(pan) || 0));
        gain.connect(panner);
        panner.connect(ctx.destination);
      } else {
        gain.connect(ctx.destination);
      }

      src.start(now);
      src.stop(now + 0.11);
    } catch {
      // Ignore Web Audio sparkle failures
    }
  }

  destroy() {
    this.stopImmediate();
    this._detachUnlockListeners();
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
