import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Original background music for the gift demos.
 *
 * The melody is generated in the browser with the Web Audio API, so there is
 * no audio file, no download and no licensing problem. Sound starts only after
 * the visitor presses play, because browsers block audio until then; when the
 * API is missing the demo still works and the button explains why.
 */
const PATTERNS = {
  birthday: {
    notes: [523.25, 659.25, 783.99, 1046.5, 783.99, 659.25, 587.33, 783.99],
    step: 0.3,
    type: 'triangle',
    gain: 0.18,
  },
  christmas: {
    notes: [659.25, 783.99, 987.77, 1046.5, 987.77, 783.99, 659.25, 587.33],
    step: 0.36,
    type: 'sine',
    gain: 0.2,
    bass: [164.81, 196, 220, 196],
  },
  romantic: {
    notes: [440, 523.25, 659.25, 587.33, 523.25, 493.88, 440, 392],
    step: 0.48,
    type: 'sine',
    gain: 0.16,
  },
};

function note(ctx, destination, frequency, time, { type, gain, length }) {
  const osc = ctx.createOscillator();
  const env = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(frequency, time);
  env.gain.setValueAtTime(0.0001, time);
  env.gain.exponentialRampToValueAtTime(gain, time + 0.03);
  env.gain.exponentialRampToValueAtTime(0.0001, time + length);
  osc.connect(env);
  env.connect(destination);
  osc.start(time);
  osc.stop(time + length + 0.05);
}

export function useAmbientMusic(theme = 'birthday') {
  const pattern = PATTERNS[theme] ?? PATTERNS.birthday;

  const [playing, setPlaying] = useState(false);
  const [supported, setSupported] = useState(true);
  const [error, setError] = useState('');

  const ctxRef = useRef(null);
  const masterRef = useRef(null);
  const timerRef = useRef(null);
  const stepRef = useRef(0);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    setSupported(Boolean(window.AudioContext || window.webkitAudioContext));
  }, []);

  const stop = useCallback(() => {
    window.clearInterval(timerRef.current);
    timerRef.current = null;

    const ctx = ctxRef.current;
    const master = masterRef.current;
    if (ctx && master) {
      try {
        master.gain.cancelScheduledValues(ctx.currentTime);
        master.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.12);
      } catch {
        /* context already closed */
      }
    }
    masterRef.current = null;
    setPlaying(false);
  }, []);

  const play = useCallback(async () => {
    const AudioCtor =
      typeof window !== 'undefined' ? window.AudioContext ?? window.webkitAudioContext : null;

    if (!AudioCtor) {
      setSupported(false);
      setError('This browser cannot play music. The gift works without sound.');
      return;
    }

    try {
      const ctx = ctxRef.current ?? new AudioCtor();
      ctxRef.current = ctx;
      if (ctx.state === 'suspended') await ctx.resume();

      const master = ctx.createGain();
      master.gain.setValueAtTime(0.0001, ctx.currentTime);
      master.gain.exponentialRampToValueAtTime(0.28, ctx.currentTime + 0.8);
      master.connect(ctx.destination);
      masterRef.current = master;

      const tick = () => {
        const index = stepRef.current;
        const time = ctx.currentTime + 0.02;

        note(ctx, master, pattern.notes[index % pattern.notes.length], time, {
          type: pattern.type,
          gain: pattern.gain,
          length: pattern.step * 1.5,
        });

        if (pattern.bass && index % 4 === 0) {
          note(ctx, master, pattern.bass[(index / 4) % pattern.bass.length], time, {
            type: 'sine',
            gain: 0.12,
            length: pattern.step * 3,
          });
        }

        stepRef.current += 1;
      };

      stepRef.current = 0;
      tick();
      timerRef.current = window.setInterval(tick, pattern.step * 1000);
      setPlaying(true);
      setError('');
    } catch {
      setPlaying(false);
      setError('Music could not start. The gift works without sound.');
    }
  }, [pattern]);

  const toggle = useCallback(() => {
    if (playing) stop();
    else play();
  }, [playing, stop, play]);

  /**
   * Short bell used for a gift opening or a celebration. It only sounds while
   * the music control is on, so pausing the music also mutes the effects.
   */
  const effect = useCallback(
    (name = 'open') => {
      const ctx = ctxRef.current;
      const master = masterRef.current;
      if (!playing || !ctx || !master) return;

      const notes = name === 'celebrate' ? [523.25, 659.25, 783.99, 1046.5] : [659.25, 987.77];
      const time = ctx.currentTime + 0.02;

      notes.forEach((frequency, index) => {
        try {
          note(ctx, master, frequency, time + index * 0.12, {
            type: 'sine',
            gain: 0.14,
            length: 0.7,
          });
        } catch {
          /* audio context already closed */
        }
      });
    },
    [playing],
  );

  // Stop the timer and close the audio context when the demo unmounts.
  useEffect(
    () => () => {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
      ctxRef.current?.close?.().catch?.(() => {});
      ctxRef.current = null;
    },
    [],
  );

  return { playing, supported, error, toggle, stop, effect };
}
