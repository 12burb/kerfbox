/** Clipboard and download helpers with no other imports, so any page can use them cheaply. */

/**
 * Copy text to the clipboard. Returns whether it succeeded. Uses the async
 * Clipboard API where available (HTTPS / localhost), falling back to a
 * hidden-textarea + execCommand for older/insecure contexts. Client-side
 * only.
 */
export async function copyText(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fall through to legacy path
  }
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

/**
 * Trigger a browser download of a string as a file.
 * Client-side only.
 */
export function downloadText(filename: string, content: string, mimeType = "text/markdown") {
  const blob = new Blob([content], { type: `${mimeType};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  // Defer revoke so the click can resolve in all browsers.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
