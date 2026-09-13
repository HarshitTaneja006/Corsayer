"use client";

/**
 * Corsayer UI sound-effects library.
 *
 * Generates subtle "premium UI" cues using the WebAudio API — no audio files,
 * no network, no dependencies. Each `play*` function is a no-op when the
 * user has disabled sound effects (default) or when WebAudio is unavailable.
 *
 * Tone profile is intentionally subtle: master gain is 0.15 and per-tone
 * peaks are < 1.0, so effective amplitudes stay below 0.15 — designed to
 * feel like a tasteful haptic click, not an arcade beep.
 *
 * Enabled state is persisted to `localStorage["corsayer-sound-enabled"]` and
 * mirrored in a module-level flag so callers can read it synchronously
 * (no React state required).
 */

const STORAGE_KEY = "corsayer-sound-enabled";
const MASTER_GAIN = 0.15;

let ctx: AudioContext | null = null;
let masterGain: GainNode | null = null;
let enabled = false;

// SSR-safe initial read of the persisted flag.
if (typeof window !== "undefined") {
  try {
    enabled = window.localStorage.getItem(STORAGE_KEY) === "1";
  } catch {
    enabled = false;
  }
}

/** Lazily create (or return the existing) AudioContext + master gain. */
function ensureContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    try {
      const AC: typeof AudioContext | undefined =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      masterGain = ctx.createGain();
      masterGain.gain.value = MASTER_GAIN;
      masterGain.connect(ctx.destination);
    } catch {
      ctx = null;
      masterGain = null;
    }
  }
  // Some browsers start the context in "suspended" state until a user
  // gesture has occurred. Resume on every ensure so the first sound after
  // a toggle actually plays.
  if (ctx && ctx.state === "suspended") {
    ctx.resume().catch(() => {
      /* swallow — autoplay restrictions; the next click will retry */
    });
  }
  return ctx;
}

/** Whether sound effects are currently enabled (synchronous read). */
export function isSoundEnabled(): boolean {
  return enabled;
}

/** Enable/disable sound effects and persist the choice. */
export function setSoundEnabled(on: boolean): void {
  enabled = !!on;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, on ? "1" : "0");
    } catch {
      /* storage unavailable (private mode / disabled) — no-op */
    }
  }
  if (on) ensureContext();
}

interface ToneOptions {
  /** Frequency in Hz. */
  freq: number;
  /** Total duration in seconds. */
  duration: number;
  /** Oscillator waveform. Defaults to "sine". */
  type?: OscillatorType;
  /** Delay (seconds) from "now" to start — used to schedule arpeggios. */
  startAt?: number;
  /** Peak gain (0..1) — scaled by the master gain. Defaults to 0.7. */
  gain?: number;
  /** Attack time (s). Defaults to 5ms. */
  attack?: number;
  /** Release time (s). Defaults to min(40ms, duration/2). */
  release?: number;
}

/** Schedule a single enveloped oscillator tone. No-op if disabled. */
function tone(opts: ToneOptions): void {
  if (!enabled) return;
  const ac = ensureContext();
  if (!ac || !masterGain) return;
  const now = ac.currentTime;
  const start = now + (opts.startAt ?? 0);
  const dur = Math.max(0.005, opts.duration);
  const peak = opts.gain ?? 0.7;
  const attack = opts.attack ?? 0.005;
  const release = opts.release ?? Math.min(0.04, dur / 2);
  try {
    const osc = ac.createOscillator();
    osc.type = opts.type ?? "sine";
    osc.frequency.value = opts.freq;
    const g = ac.createGain();
    g.gain.setValueAtTime(0, start);
    g.gain.linearRampToValueAtTime(peak, start + attack);
    // Hold at peak until the release window begins.
    g.gain.setValueAtTime(peak, start + Math.max(attack, dur - release));
    g.gain.linearRampToValueAtTime(0, start + dur);
    osc.connect(g);
    g.connect(masterGain);
    osc.start(start);
    osc.stop(start + dur + 0.02);
  } catch {
    /* ignore — failing to play a UI sound must never break the UI */
  }
}

/** Short, crisp UI tick (1000Hz triangle, 30ms). Use for filter clicks, etc. */
export function playClick(): void {
  tone({ freq: 1000, duration: 0.03, type: "triangle", gain: 0.7 });
}

/** Two-tone upward chirp (800Hz → 1200Hz sine). Use for state toggles. */
export function playToggle(): void {
  tone({ freq: 800, duration: 0.05, type: "sine", gain: 0.7 });
  tone({ freq: 1200, duration: 0.07, type: "sine", gain: 0.7, startAt: 0.045 });
}

/** Pleasant C-E-G arpeggio (sine). Use for successful actions. */
export function playSuccess(): void {
  // C5=523.25, E5=659.25, G5=783.99
  const notes = [523.25, 659.25, 783.99];
  notes.forEach((f, i) => {
    tone({
      freq: f,
      duration: 0.12,
      type: "sine",
      gain: 0.55,
      startAt: i * 0.07,
    });
  });
}

/** Descending sawtooth buzz (400Hz → 200Hz). Use for errors / destructive confirmations. */
export function playError(): void {
  const ac = ensureContext();
  if (!enabled || !ac || !masterGain) return;
  const now = ac.currentTime;
  try {
    const osc = ac.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(400, now);
    osc.frequency.linearRampToValueAtTime(200, now + 0.18);
    const g = ac.createGain();
    g.gain.setValueAtTime(0, now);
    g.gain.linearRampToValueAtTime(0.5, now + 0.01);
    g.gain.setValueAtTime(0.5, now + 0.18);
    g.gain.linearRampToValueAtTime(0, now + 0.24);
    osc.connect(g);
    g.connect(masterGain);
    osc.start(now);
    osc.stop(now + 0.26);
  } catch {
    /* ignore */
  }
}

/** Soft whoosh — band-pass-filtered white-noise burst (60ms). Use for navigation. */
export function playNavigate(): void {
  const ac = ensureContext();
  if (!enabled || !ac || !masterGain) return;
  const now = ac.currentTime;
  const dur = 0.06;
  try {
    const bufferSize = Math.max(1, Math.floor(ac.sampleRate * dur));
    const buffer = ac.createBuffer(1, bufferSize, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      // Decaying white noise — loudest at start, fading to silence.
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }
    const src = ac.createBufferSource();
    src.buffer = buffer;
    const filter = ac.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 1200;
    filter.Q.value = 0.7;
    const g = ac.createGain();
    g.gain.value = 0.5;
    src.connect(filter);
    filter.connect(g);
    g.connect(masterGain);
    src.start(now);
    src.stop(now + dur + 0.01);
  } catch {
    /* ignore */
  }
}
