// Lets `node --test` import the app's own modules the way Next.js resolves
// them: the "@/" alias, extensionless relative imports, and "next/server".
// Import this file first, then load the module under test with `await import()`.
import { existsSync } from "node:fs";
import { registerHooks } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = new URL("../../", import.meta.url);

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "next/server") return nextResolve("next/server.js", context);
    const base = specifier.startsWith("@/")
      ? new URL(specifier.slice(2), root)
      : /^\.\.?\//.test(specifier) && context.parentURL?.startsWith(pathToFileURL(fileURLToPath(root)).href)
        ? new URL(specifier, context.parentURL)
        : null;
    if (base && !base.pathname.includes("/node_modules/") && existsSync(fileURLToPath(base) + ".ts")) {
      return nextResolve(base.href + ".ts", context);
    }
    return nextResolve(specifier, context);
  },
});
