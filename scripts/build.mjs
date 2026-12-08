// Builds app.bundle.js and app.bundle.css from src/main.jsx.
//
//   npm run build
//
// 1. esbuild bundles src/main.jsx (React, the components under src/parts/, the app code) into one minified IIFE.
// 2. The Tailwind CLI compiles the utility classes used in index.html and src/ (input: styles/tailwind.css).
// 3. app.bundle.css is the Tailwind output followed by any CSS the JavaScript imports.
//
// The page itself (index.html, lexiclear.css, antilag.js, relay.js, fonts/) is static and needs no build step.
import { build } from "esbuild";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync, copyFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const tmp = path.join(root, ".build");
const shims = path.join(root, "scripts", "shims");
const require = createRequire(import.meta.url);

rmSync(tmp, { recursive: true, force: true });
mkdirSync(tmp, { recursive: true });

// Some copied components import Node's "process" (to read an environment flag) or types from Next.js.
// These tiny stand-ins answer those imports in the browser.
const alias = {
  process: path.join(shims, "process-shim.js"),
  next: path.join(shims, "next.js"),
  "next/link": path.join(shims, "next-link.jsx"),
  "next/image": path.join(shims, "next-image.jsx"),
};

await build({
  absWorkingDir: root,
  entryPoints: ["src/main.jsx"],
  bundle: true,
  format: "iife",
  minify: true,
  target: "es2020",
  jsx: "automatic",
  loader: { ".js": "jsx" },
  define: { "process.env.NODE_ENV": '"production"' },
  tsconfigRaw: {},
  logLevel: "warning",
  alias,
  outfile: path.join(tmp, "app.bundle.js"),
});

const cli = path.join(path.dirname(require.resolve("@tailwindcss/cli/package.json")), "dist", "index.mjs");
execFileSync(process.execPath, [cli, "-i", path.join(root, "styles", "tailwind.css"), "-o", path.join(tmp, "tw.css"), "--minify"],
  { cwd: root, stdio: "inherit" });

const tw = readFileSync(path.join(tmp, "tw.css"), "utf8");
const ownPath = path.join(tmp, "app.bundle.css");
const own = existsSync(ownPath) ? readFileSync(ownPath, "utf8") : "";
writeFileSync(path.join(root, "app.bundle.css"), tw + (own.trim() ? "\n" + own : ""), "utf8");
copyFileSync(path.join(tmp, "app.bundle.js"), path.join(root, "app.bundle.js"));
rmSync(tmp, { recursive: true, force: true });
console.log("built app.bundle.js and app.bundle.css");
