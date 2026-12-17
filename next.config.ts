import type { NextConfig } from 'next';

// Bilgiotu static frontend. The published Bilgiotu API is the content source;
// all content fetching happens at build time (see src/lib/api.ts, which fails
// the build loudly when required content cannot be fetched).
const nextConfig: NextConfig = {
  // Pin the workspace root: the parent directories contain other lockfiles,
  // and Turbopack otherwise walks up looking for them.
  turbopack: { root: process.cwd() },
  output: 'export',
  // The WordPress export used root-level permalinks with a trailing slash
  // (https://bilgiotu.com/<slug>/). Keep that convention.
  trailingSlash: true,
  images: { unoptimized: true },
};

export default nextConfig;
