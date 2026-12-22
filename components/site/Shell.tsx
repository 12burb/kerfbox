import Link from "next/link";
import type { ReactNode } from "react";
import { ACCENT, ACCENT_DIM, BG_2, BODY, INK, MUTED } from "@/components/kerf/shared";
import { ISSUES_URL, REPO_URL, SITE_NAME } from "@/lib/site";

/** Header, footer and small building blocks for the public pages. */

const NAV = [
  { href: "/start", label: "Start" },
  { href: "/prompts", label: "Prompts" },
  { href: "/skills", label: "Skills" },
  { href: "/agents", label: "For agents" },
];

const FOOTER = [
  { href: "/start", label: "Start" },
  { href: "/example", label: "Example plan" },
  { href: "/prompts", label: "Prompts" },
  { href: "/skills", label: "Skills" },
  { href: "/agents", label: "For agents" },
  { href: "/briefs", label: "Saved plans" },
  { href: "/app", label: "AI mode" },
  { href: "/help", label: "Help" },
  { href: "/pricing", label: "Pricing" },
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
];

export function Shell({ children, wide = false }: { children: ReactNode; wide?: boolean }) {
  const width = wide ? "max-w-6xl" : "max-w-4xl";
  return (
    <div className="min-h-screen w-full flex flex-col">
      <header className={`w-full ${width} mx-auto px-5 md:px-10 pt-6 md:pt-8 flex flex-wrap items-center justify-between gap-x-6 gap-y-3`}>
        <Link href="/" className="flex items-center gap-3" aria-label={`${SITE_NAME} home`}>
          <span className="w-8 h-8 flex items-center justify-center mono text-black font-bold text-sm" style={{ background: ACCENT }}>
            K
          </span>
          <span className="serif text-xl leading-none" style={{ fontWeight: 600 }}>
            kerf<span style={{ color: ACCENT }}>.</span>box
          </span>
        </Link>
        <nav aria-label="Main" className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className="py-1 hover:underline underline-offset-4" style={{ color: BODY }}>
              {n.label}
            </Link>
          ))}
        </nav>
      </header>
      <main className={`w-full ${width} mx-auto px-5 md:px-10 pt-10 md:pt-16 pb-16 md:pb-24 flex-1`}>{children}</main>
      <footer className="border-t" style={{ borderColor: ACCENT_DIM }}>
        <div className={`${width} mx-auto px-5 md:px-10 py-8 flex flex-wrap gap-x-6 gap-y-2 text-sm`} style={{ color: MUTED }}>
          {FOOTER.map((n) => (
            <Link key={n.href} href={n.href} className="hover:underline underline-offset-4">
              {n.label}
            </Link>
          ))}
          <a href={REPO_URL} target="_blank" rel="noopener noreferrer" className="hover:underline underline-offset-4">
            Source code
          </a>
          <a href={ISSUES_URL} target="_blank" rel="noopener noreferrer" className="hover:underline underline-offset-4">
            Contact
          </a>
        </div>
      </footer>
    </div>
  );
}

export function PageTitle({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="mb-10 md:mb-14 max-w-3xl">
      <h1 className="serif text-4xl md:text-5xl leading-[1.1] mb-5" style={{ fontWeight: 500, color: INK }}>
        {title}
      </h1>
      {children && (
        <div className="text-base md:text-lg leading-relaxed space-y-3" style={{ color: BODY }}>
          {children}
        </div>
      )}
    </div>
  );
}

export function H2({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <h2 id={id} className="serif text-2xl md:text-3xl mb-4 scroll-mt-8" style={{ fontWeight: 500, color: INK }}>
      {children}
    </h2>
  );
}

const BUTTON = "inline-flex items-center justify-center px-5 py-3 text-base text-center";

export function ButtonLink({
  href,
  children,
  solid = false,
  download = false,
}: {
  href: string;
  children: ReactNode;
  solid?: boolean;
  /** A file, not a page: skip client-side navigation. */
  download?: boolean;
}) {
  const style = solid
    ? { background: ACCENT, color: "#000", fontWeight: 600 }
    : { border: `1px solid ${ACCENT_DIM}`, color: INK };
  return download ? (
    <a href={href} download className={BUTTON} style={style}>
      {children}
    </a>
  ) : (
    <Link href={href} className={BUTTON} style={style}>
      {children}
    </Link>
  );
}

export function TextLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="underline underline-offset-4" style={{ color: INK, textDecorationColor: ACCENT }}>
      {children}
    </Link>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`p-5 md:p-6 ${className}`} style={{ background: BG_2, border: `1px solid ${ACCENT_DIM}` }}>
      {children}
    </div>
  );
}

/** Structured data built from our own constants, never from user input. */
export function JsonLd({ data }: { data: object }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}
