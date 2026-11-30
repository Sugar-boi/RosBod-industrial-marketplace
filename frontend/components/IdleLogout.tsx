"use client";

import { useEffect, useRef } from "react";
import { logout } from "@/lib/auth";

const IDLE_MS = 30 * 60 * 1000; // 30 minutes
// For testing: const IDLE_MS = 60 * 1000; // 1 minute

export default function IdleLogout() {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const reset = () => {
      if (timer.current) clearTimeout(timer.current);

      const token = localStorage.getItem("token");
      if (!token) return;

      timer.current = setTimeout(() => {
        logout("session-expired");
      }, IDLE_MS);
    };

    const events = [
      "mousedown",
      "mousemove",
      "keydown",
      "scroll",
      "touchstart",
      "click",
    ] as const;

    events.forEach((e) =>
      window.addEventListener(e, reset, { passive: true })
    );
    reset();

    return () => {
      if (timer.current) clearTimeout(timer.current);
      events.forEach((e) => window.removeEventListener(e, reset));
    };
  }, []);

  return null;
}