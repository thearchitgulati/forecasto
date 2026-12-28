"use client";
import { useEffect, useRef, useState } from "react";

// Freeze the page behind open sheets. iOS Safari ignores overflow:hidden on
// <body> for touch scrolling, so pin the body in place and restore the offset.
let locks = 0;
let savedY = 0;
function lockScroll() {
  if (locks++ > 0) return;
  savedY = window.scrollY;
  const b = document.body.style;
  b.position = "fixed";
  b.top = `-${savedY}px`;
  b.left = "0";
  b.right = "0";
  b.overflow = "hidden";
}
function unlockScroll() {
  if (--locks > 0) return;
  const b = document.body.style;
  b.position = b.top = b.left = b.right = b.overflow = "";
  window.scrollTo(0, savedY);
}

/**
 * Modal sheet built on <dialog>: focus trap, Escape to close, page behind frozen.
 * Bottom sheet on phones (full screen with `full`), centered card on laptops.
 */
export function Sheet({
  title,
  onClose,
  children,
  full = false,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  full?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  // Whatever had focus when this was opened, read before anything inside takes it.
  const [opener] = useState(() => (typeof document === "undefined" ? null : (document.activeElement as HTMLElement | null)));
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
    // Start focus on the sheet itself, not the close button, so phones don't open with a focus ring.
    inner.current?.focus({ preventScroll: true });
    lockScroll();
    return () => {
      d?.close();
      unlockScroll();
      // Put keyboard users back where they were, unless that control has gone.
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    };
  }, [opener]);
  return (
    <dialog
      ref={ref}
      className={`sheet${full ? " sheet--full" : ""}`}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        e.stopPropagation(); // Escape in a sheet opened from another closes only the top one
        onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
    >
      <div className="sheet__inner" ref={inner} tabIndex={-1}>
        <header className="sheet__head">
          <h2>{title}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close">
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
              <path d="M6 6l12 12M18 6 6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
        </header>
        {children}
      </div>
    </dialog>
  );
}
