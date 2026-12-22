import CopyButton from "./CopyButton";
import { ACCENT_DIM, BG_2, INK, MUTED } from "@/components/kerf/shared";

/** A command, address or snippet with its own Copy button. */
export default function CopyBlock({ text, label }: { text: string; label: string }) {
  return (
    <figure className="min-w-0" style={{ background: BG_2, border: `1px solid ${ACCENT_DIM}` }}>
      <figcaption
        className="flex items-center justify-between gap-4 pl-4 pr-2 py-2 text-sm"
        style={{ borderBottom: `1px solid ${ACCENT_DIM}`, color: MUTED }}
      >
        <span>{label}</span>
        <CopyButton text={text} what={label} />
      </figcaption>
      <pre className="mono text-sm leading-relaxed p-4 whitespace-pre-wrap" style={{ color: INK, overflowWrap: "anywhere" }}>
        {text}
      </pre>
    </figure>
  );
}
