import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Background soundtrack for the Ethiopian Genna experience.
 *
 * The file lives in `public/gifts/audio/genna.mp3`, so it is served from the
 * site itself after deployment. The resource is created with `preload="none"`:
 * nothing downloads until the visitor asks for music, and browsers never
 * autoplay sound before a tap or click.
 */
export const GENNA_TRACK = {
  src: '/gifts/audio/genna.mp3',
  title: 'Ahadu',
  artists: 'Stif Lion, Jahphate, Beferdu, Ezra, Kuki & Haileab Asina',
  shortArtists: 'Stif Lion & friends',
};

export function formatClock(seconds) {
  if (!Number.isFinite(seconds) || seconds <= 0) return '0:00';
  const whole = Math.floor(seconds);
  const minutes = Math.floor(whole / 60);
  return `${minutes}:${String(whole % 60).padStart(2, '0')}`;
}

export function useGennaMusic({ enabled = true } = {}) {
  const audioRef = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [error, setError] = useState('');
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.Audio === 'undefined') {
      setError('This browser cannot play music. The village works without sound.');
      return undefined;
    }

    const audio = new window.Audio();
    audio.preload = 'none';
    audio.loop = true;
    audio.src = GENNA_TRACK.src;
    audioRef.current = audio;

    const onPlay = () => {
      setPlaying(true);
      setError('');
    };
    const onPause = () => setPlaying(false);
    const onTime = () => setTime(audio.currentTime || 0);
    const onMeta = () => setDuration(Number.isFinite(audio.duration) ? audio.duration : 0);
    const onError = () => {
      setPlaying(false);
      setError('Music could not load. The village works without sound.');
    };

    audio.addEventListener('play', onPlay);
    audio.addEventListener('pause', onPause);
    audio.addEventListener('timeupdate', onTime);
    audio.addEventListener('loadedmetadata', onMeta);
    audio.addEventListener('durationchange', onMeta);
    audio.addEventListener('error', onError);

    // Release the file and the listeners when the visitor leaves the page.
    return () => {
      audio.pause();
      audio.removeEventListener('play', onPlay);
      audio.removeEventListener('pause', onPause);
      audio.removeEventListener('timeupdate', onTime);
      audio.removeEventListener('loadedmetadata', onMeta);
      audio.removeEventListener('durationchange', onMeta);
      audio.removeEventListener('error', onError);
      audio.removeAttribute('src');
      try {
        audio.load();
      } catch {
        /* older browsers */
      }
      audioRef.current = null;
    };
  }, []);

  const play = useCallback(async () => {
    const audio = audioRef.current;
    if (!enabled || !audio) return;
    try {
      await audio.play();
    } catch {
      setPlaying(false);
      setError('Music could not start. Press play again, or check the sound on this device.');
    }
  }, [enabled]);

  const toggle = useCallback(() => {
    const audio = audioRef.current;
    if (!enabled || !audio) return;
    if (audio.paused) play();
    else audio.pause();
  }, [enabled, play]);

  const toggleMute = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.muted = !audio.muted;
    setMuted(audio.muted);
  }, []);

  return { playing, muted, error, time, duration, play, toggle, toggleMute };
}
