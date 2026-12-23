import type { NextConfig } from "next";

// When built on GitHub Actions, GITHUB_REPOSITORY is set automatically and the
// site is served from https://<user>.github.io/<repo>/, so asset paths need
// that sub-path as basePath. A "<user>.github.io" repository is served from
// the root instead. Override anytime with NEXT_PUBLIC_BASE_PATH (use an empty
// string for a custom domain served from the root).
const repoName = process.env.GITHUB_REPOSITORY?.split("/")[1];
const basePath =
  process.env.NEXT_PUBLIC_BASE_PATH ??
  (repoName && !repoName.endsWith(".github.io") ? `/${repoName}` : "");

const nextConfig: NextConfig = {
  // Static export: `npm run build` writes a plain HTML/CSS/JS site to `out/`
  // that any free static host (GitHub Pages, Netlify, ...) can serve to anyone.
  output: "export",
  trailingSlash: true,
  images: {
    unoptimized: true,
  },
  ...(basePath ? { basePath } : {}),
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
