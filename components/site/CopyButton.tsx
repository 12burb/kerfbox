"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy as CopyIcon } from "lucide-react";
import { ACCENT, ACCENT_DIM, INK } from "@/components/kerf/shared";
import { copyText } from "@/lib/browser-files";

/** Copies text and says so, to screen readers too. */
export default function CopyButton({
  text,
  label = "Copy",
  what,
  solid = false,
}: {
  text: string;
  label?: string;
  /** Names the thing being copied when several buttons share a page. */
  what?: string;
  solid?: boolean;
}) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  const onClick = async () => {
    setState((await copyText(text)) ? "copied" : "failed");
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setState("idle"), 2000);
  };
  const shown = state === "copied" ? "Copied" : state === "failed" ? "Couldn't copy" : label;

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={state === "idle" && what ? `${label}: ${what}` : undefined}
      className={`inline-flex items-center justify-center gap-2 flex-shrink-0 ${solid ? "px-5 py-3 text-base" : "px-3 py-2 text-sm"}`}
      style={
        solid
          ? { background: ACCENT, color: "#000", fontWeight: 600 }
          : { border: `1px solid ${state === "copied" ? ACCENT : ACCENT_DIM}`, color: INK }
      }
    >
      {state === "copied" ? <Check size={14} aria-hidden /> : <CopyIcon size={14} aria-hidden />}
      <span aria-live="polite">{shown}</span>
    </button>
  );
}
