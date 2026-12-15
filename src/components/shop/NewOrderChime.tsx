"use client";

import { useEffect, useRef } from "react";

/**
 * Plays a short two-note chime when the number of orders waiting for the shop
 * goes up between refreshes (F9: "incoming orders with sound"). Made with Web
 * Audio, so there is no sound file. Browsers may stay silent until the person
 * has clicked on the page once; the count on the page is the reliable signal.
 */
export function NewOrderChime({ pending }: { pending: number }) {
  const last = useRef<number | null>(null);
  useEffect(() => {
    const before = last.current;
    last.current = pending;
    if (before === null || pending <= before) return;
    try {
      const audio = new AudioContext();
      [660, 880].forEach((frequency, i) => {
        const tone = audio.createOscillator();
        const gain = audio.createGain();
        tone.frequency.value = frequency;
        gain.gain.setValueAtTime(0.15, audio.currentTime + i * 0.18);
        gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + i * 0.18 + 0.16);
        tone.connect(gain).connect(audio.destination);
        tone.start(audio.currentTime + i * 0.18);
        tone.stop(audio.currentTime + i * 0.18 + 0.17);
      });
      window.setTimeout(() => void audio.close(), 600);
    } catch {
      // No audio available: the badge still shows the count.
    }
  }, [pending]);
  return null;
}
