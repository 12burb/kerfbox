"use client";

import { useEffect, useRef, useState } from "react";
import KerfStage from "./KerfStage";
import CopyModal from "./CopyModal";
import { CopySchema, type Kerf, type CalendarEntry, type Copy } from "@/lib/schema";
import type { KerfMeta } from "@/lib/export";
import { buildTemplateCopy } from "@/lib/guided";
import { buildByokHeaders, defaultByokSettings, loadByokSettings, type ByokSettings } from "@/lib/byok-store";

/**
 * Saved-kerf view. Account-free: reads the BYOK settings from this
 * browser's localStorage (same store as /app) so a visitor revisiting
 * their archive can regenerate copy for a saved kerf without re-entering
 * a key. If no runnable provider config is stored, the post is a first draft
 * joined from the kerf's own lines (lib/guided.ts), with no request at all.
 * Demo kerfs keep their canned copy. This is a lighter variant of the copy
 * flow in /app/page.tsx, for a kerf that is already made.
 */
export default function KerfView({
  kerf,
  generatedAt,
  meta,
  templateOnly = false,
}: {
  kerf: Kerf;
  /** Epoch ms the kerf was saved — shown in KerfStage's masthead. */
  generatedAt?: number;
  /** Originating url/audience — threaded into the markdown export. */
  meta?: KerfMeta;
  /** Never call an AI provider here, even when a key is saved (guided mode). */
  templateOnly?: boolean;
}) {
  const [selectedEntry, setSelectedEntry] = useState<CalendarEntry | null>(null);
  const [copyData, setCopyData] = useState<Copy | null>(null);
  const [copyLoading, setCopyLoading] = useState(false);
  const [copyError, setCopyError] = useState<string | null>(null);
  const [byok, setByok] = useState<ByokSettings>(defaultByokSettings);
  const copyAbortRef = useRef<AbortController | null>(null);

  // Stop paying for copy nobody will see once the view unmounts.
  useEffect(() => () => copyAbortRef.current?.abort(), []);

  // Hydrate BYOK from localStorage. Reading lazily on mount keeps the
  // component SSR-safe — localStorage is browser-only. loadByokSettings
  // never throws (restrictive privacy modes fall back to defaults).
  useEffect(() => {
    setByok(loadByokSettings());
  }, []);

  const live = !templateOnly && Object.keys(buildByokHeaders(byok)).length > 0;
  const template = !live && !meta?.demo;

  const generateCopy = async (entry: CalendarEntry) => {
    // One copy request at a time: without this, a slow reply for an entry
    // the user already left would land in the modal of the next one.
    copyAbortRef.current?.abort();
    const controller = new AbortController();
    copyAbortRef.current = controller;
    setSelectedEntry(entry);
    setCopyData(null);
    setCopyError(null);
    if (template) {
      setCopyLoading(false);
      setCopyData(buildTemplateCopy(kerf, entry));
      return;
    }
    setCopyLoading(true);
    try {
      const headers: HeadersInit = {
        "Content-Type": "application/json",
        ...(live ? buildByokHeaders(byok) : {}),
      };
      const res = await fetch("/api/copy", {
        method: "POST",
        headers,
        body: JSON.stringify(live ? { kerf, entry } : { kerf, entry, demo: true }),
        signal: controller.signal,
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        const msg = typeof body?.error === "string" ? body.error : `API returned ${res.status}.`;
        throw new Error(msg);
      }
      const { copy } = await res.json();
      const parsed = CopySchema.safeParse(copy);
      if (!parsed.success) throw new Error("Malformed copy payload.");
      if (controller.signal.aborted) return;
      setCopyData(parsed.data);
    } catch (err) {
      if (controller.signal.aborted) return;
      setCopyData(null);
      setCopyError(err instanceof Error ? err.message : "Copy generation failed.");
    } finally {
      if (!controller.signal.aborted) setCopyLoading(false);
    }
  };

  return (
    <>
      <KerfStage kerf={kerf} onEntryClick={generateCopy} generatedAt={generatedAt} meta={meta} />
      {selectedEntry && (
        <CopyModal
          entry={selectedEntry}
          copy={copyData}
          loading={copyLoading}
          error={copyError}
          demo={!live && !template}
          template={template}
          onRetry={() => generateCopy(selectedEntry)}
          onClose={() => {
            copyAbortRef.current?.abort();
            setSelectedEntry(null);
            setCopyError(null);
          }}
        />
      )}
    </>
  );
}
