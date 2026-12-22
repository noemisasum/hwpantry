import { access, cp, mkdir, rm } from "node:fs/promises";
import { fileURLToPath } from "node:url";

// The existing Cloudflare Pages project expects .open-next/assets. Until the
// separate OpenNext migration lands, publish the COMPLETE next-on-pages output
// there, including _worker.js modules, _routes.json and static assets.
const root = new URL("../", import.meta.url);
const source = new URL(".vercel/output/static/", root);
const target = new URL(".open-next/assets/", root);
for (const file of ["index.html", "_worker.js/index.js", "_routes.json"]) {
  await access(new URL(file, source));
}
// Only remove this script's generated output, never the source bundle.
await rm(target, { recursive: true, force: true });
await mkdir(target, { recursive: true });
await cp(source, target, { recursive: true });
console.log(`Pages bundle ready: ${fileURLToPath(target)}`);
