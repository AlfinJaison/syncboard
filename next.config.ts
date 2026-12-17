import type { NextConfig } from "next";

/**
 * Two ways to run:
 *  - `npm run dev` / `npm start`: normal Next.js server, sync server alongside.
 *  - STATIC_EXPORT=1: static HTML for GitHub Pages (no Next.js server at request time).
 *    Cache Components and Partial Prefetching are not supported by static export, so
 *    this app prerenders its board pages with generateStaticParams instead.
 */
const isStaticExport = process.env.STATIC_EXPORT === "1";
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || undefined;

const nextConfig: NextConfig = {
  ...(isStaticExport ? { output: "export" as const, trailingSlash: true } : {}),
  basePath,
  devIndicators: false,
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
