import Link from "next/link";
import CopyButton from "./CopyButton";
import { ACCENT_DIM, BODY, INK } from "@/components/kerf/shared";
import { itemPath, type LibraryItem } from "@/lib/library";

/** One prompt or skill on a shelf: read about it, or take it straight away. */
export default function LibraryRow({ item }: { item: LibraryItem }) {
  return (
    <li className="py-4 flex items-start justify-between gap-4" style={{ borderTop: `1px solid ${ACCENT_DIM}` }}>
      <div className="min-w-0">
        <Link
          href={itemPath(item)}
          className="serif text-lg md:text-xl hover:underline underline-offset-4"
          style={{ fontWeight: 500, color: INK }}
        >
          {item.title}
        </Link>
        <p className="text-sm md:text-base mt-1 leading-relaxed" style={{ color: BODY }}>
          {item.summary}
        </p>
      </div>
      {item.kind === "prompt" ? (
        <CopyButton text={item.text} what={item.title} />
      ) : (
        <a
          href={`/skills/${item.slug}/skill.zip`}
          download
          aria-label={`Download the ${item.title} skill`}
          className="inline-flex items-center px-3 py-2 text-sm flex-shrink-0"
          style={{ border: `1px solid ${ACCENT_DIM}`, color: INK }}
        >
          Download
        </a>
      )}
    </li>
  );
}
