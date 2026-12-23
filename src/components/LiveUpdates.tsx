"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useToast } from "@/components/ui";
import { z } from "zod";
import { apiBaseUrl, apiRequest, buildUrl } from "@/lib/api/client";
import { withSessionRefresh } from "@/lib/auth/api";

interface LiveNotification {
  id: string;
  template: string;
  title: string;
  body: string;
  link: string | null;
}

/** Plays a short two-note chime (Web Audio, no sound file). Browsers may stay silent until the first click. */
export function playChime() {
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
    // No audio: the toast and the list still show it.
  }
}

const MAX_BACKOFF_MS = 30_000;

/**
 * Live updates over Server-Sent Events (B22). Listens on the API's
 * notification stream (the buyer's own, or a shop's) and, on each event,
 * re-reads the page from the server, so new orders and status changes appear
 * without a reload. The login cookie authenticates the stream. When it drops
 * (a deploy, a network change, an expired session) it renews the session if it
 * expired and reconnects with backoff; a short poll stays on as a safety net while it
 * is down.
 *
 * `chimeFor` lists the templates that should also ring (a shop's new orders).
 */
export function LiveUpdates({
  path,
  chimeFor = [],
  toast: showToast = true,
  onLabel,
  offLabel,
}: {
  /** API path of the stream, e.g. `/me/notifications/stream`. */
  path: string;
  chimeFor?: readonly string[];
  toast?: boolean;
  onLabel?: string;
  offLabel?: string;
}) {
  const router = useRouter();
  const toast = useToast();
  const [connected, setConnected] = useState(false);
  const seen = useRef(new Set<string>());
  const chime = chimeFor.join(",");

  useEffect(() => {
    let source: EventSource | null = null;
    let retry: number | undefined;
    let poll: number | undefined;
    let attempt = 0;
    let stopped = false;
    const ringing = new Set(chime ? chime.split(",") : []);

    const startPoll = () => {
      poll ??= window.setInterval(() => {
        if (document.visibilityState === "visible") router.refresh();
      }, 20_000);
    };
    const stopPoll = () => {
      if (poll !== undefined) window.clearInterval(poll);
      poll = undefined;
    };

    const connect = () => {
      if (stopped) return;
      try {
        source = new EventSource(buildUrl(apiBaseUrl(), path), { withCredentials: true });
      } catch {
        startPoll();
        return;
      }
      source.onopen = () => {
        attempt = 0;
        setConnected(true);
        stopPoll();
      };
      source.addEventListener("notification", (event) => {
        let data: LiveNotification | null = null;
        try {
          data = JSON.parse((event as MessageEvent<string>).data) as LiveNotification;
        } catch {
          data = null;
        }
        if (data?.id) {
          if (seen.current.has(data.id)) return;
          seen.current.add(data.id);
        }
        router.refresh();
        if (data && ringing.has(data.template)) playChime();
        if (data && showToast) toast({ tone: "info", title: data.title, description: data.body });
      });
      source.onerror = () => {
        source?.close();
        source = null;
        setConnected(false);
        startPoll();
        attempt += 1;
        const wait = Math.min(MAX_BACKOFF_MS, 1000 * 2 ** Math.min(attempt, 5));
        retry = window.setTimeout(() => {
          // EventSource does not say why it closed. A cheap signed-in read renews the
          // session only if it really expired (401), then the stream reconnects.
          void withSessionRefresh(() => apiRequest({ path: "/auth/me", schema: z.unknown() }))
            .catch(() => null)
            .finally(connect);
        }, wait);
      };
    };

    connect();
    return () => {
      stopped = true;
      source?.close();
      stopPoll();
      if (retry !== undefined) window.clearTimeout(retry);
    };
  }, [path, chime, router, toast, showToast]);

  if (!onLabel) return null;
  return (
    <p className="inline-flex items-center gap-2 text-sm text-fg-muted" role="status" data-testid="live-status" data-connected={connected}>
      <span aria-hidden="true" className={`relative inline-flex size-2.5 rounded-full ${connected ? "bg-success" : "bg-border-strong"}`}>
        {connected && <span className="live-ping absolute inset-0 rounded-full bg-success" />}
      </span>
      {connected ? onLabel : (offLabel ?? onLabel)}
    </p>
  );
}
