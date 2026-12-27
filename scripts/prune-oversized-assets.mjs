// Removes static assets over Cloudflare's 25 MiB per-file deploy limit.
//
// The AI checker's browser engine is onnxruntime-web's WASM build. The bundler
// copies its ort-wasm-simd-threaded.asyncify.wasm (26.9 MB) into the site's own
// output, but the engine never loads that copy: transformers.js sets its WASM
// path to a pinned jsDelivr CDN URL at run time (env.backends.onnx.wasm.wasmPaths
// default), so the bundled bytes are dead weight that would fail the deploy.
// Anything over the per-file limit cannot ship, so this step removes it after
// the build, before the deploy package is measured.
import { readdirSync, statSync, unlinkSync } from "node:fs";
import { join } from "node:path";
import process from "node:process";

/** Cloudflare's limit for one static file. */
const DEPLOY_FILE_LIMIT = 25 * 1024 * 1024;

/** Recursively unlink every file over the limit; returns the paths removed. */
export function pruneOversizedAssets(distDir = "dist") {
  const removed = [];
  const walk = (folder) => {
    for (const name of readdirSync(folder)) {
      const entry = join(folder, name);
      const st = statSync(entry);
      if (st.isDirectory()) {
        walk(entry);
        continue;
      }
      if (st.size > DEPLOY_FILE_LIMIT) {
        unlinkSync(entry);
        removed.push({ entry, bytes: st.size });
      }
    }
  };
  walk(distDir);
  return removed;
}

if (process.argv[1] && /prune-oversized-assets\.mjs$/.test(process.argv[1])) {
  const removed = pruneOversizedAssets(process.argv[2] ?? "dist");
  if (removed.length === 0) {
    console.log("prune-oversized-assets: no file over the 25 MiB deploy limit");
  } else {
    for (const { entry, bytes } of removed) {
      console.log(`prune-oversized-assets: removed ${entry} (${bytes} bytes)`);
    }
  }
}
