"use client";
import { useEffect, type ReactNode } from "react";
import { createPortal } from "react-dom";

/**
 * Prints only `children`: they are rendered directly under <body>, the rest of the page is hidden
 * by the print stylesheet (print.css), and `onDone` runs when the print dialog closes.
 * The document is plain black on white so every theme prints the same.
 */
export default function PrintDocument({ children, onDone }: { children: ReactNode; onDone: () => void }) {
  useEffect(() => {
    const done = () => onDone();
    window.addEventListener("afterprint", done);
    // After the portal is painted; some browsers print a blank page otherwise.
    const timer = window.setTimeout(() => window.print(), 50);
    return () => { window.clearTimeout(timer); window.removeEventListener("afterprint", done); };
  }, [onDone]);
  return createPortal(<div data-print-root>{children}</div>, document.body);
}
