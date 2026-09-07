"use client";

import { useEffect, useState } from "react";

const SESSION_KEY = "cineverse-intro-shown";
const VISIBLE_MS = 2200;

export default function IntroSplash() {
  const [show, setShow] = useState(false);
  const [leaving, setLeaving] = useState(false);

  // Server always renders nothing (sessionStorage isn't available there), so
  // the client's first render must match that too, or React flags a
  // hydration mismatch. Decide whether to show only after mount.
  useEffect(() => {
    if (sessionStorage.getItem(SESSION_KEY)) return;
    sessionStorage.setItem(SESSION_KEY, "1");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- intentional: flips visibility only after mount so the client's first render matches the server's (see comment above)
    setShow(true);
  }, []);

  useEffect(() => {
    if (!show) return;

    document.body.style.overflow = "hidden";
    const leaveTimer = setTimeout(() => setLeaving(true), VISIBLE_MS);
    const unmountTimer = setTimeout(() => {
      setShow(false);
      document.body.style.overflow = "";
    }, VISIBLE_MS + 700);

    return () => {
      clearTimeout(leaveTimer);
      clearTimeout(unmountTimer);
      document.body.style.overflow = "";
    };
  }, [show]);

  if (!show) return null;

  return (
    <div className="cv-intro-overlay" data-leaving={leaving}>
      <div className="cv-intro-glow" />
      <span className="cv-intro-logo">CINEVERSE</span>
    </div>
  );
}
