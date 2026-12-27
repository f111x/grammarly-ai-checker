import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import type { NextConfig } from "next";

// The Turbopack root must be the project root (where app/ and pages/ live), never
// the process's working directory: a runner that invokes the build from another
// directory (e.g. the user's home, which holds an unrelated package-lock.json)
// otherwise leaves Next unable to find the app directory. Anchor it to the config.
const projectRoot = dirname(fileURLToPath(import.meta.url));

const nextConfig: NextConfig = {
  output: "export",
  distDir: "dist",
  // Route contracts and canonical URLs are normalized to a trailing slash by
  // the engine, so the exported file layout has to match them exactly.
  trailingSlash: true,
  turbopack: {
    root: projectRoot,
  },
  experimental: {
    cpus: 2,
  },
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
