import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Pin the workspace root: the parent directories contain other lockfiles,
  // and Turbopack otherwise walks up looking for them.
  turbopack: { root: process.cwd() },
  output: 'standalone',
  poweredByHeader: false,
  // The WordPress export used root-level permalinks with a trailing slash
  // (https://bilgiotu.com/<slug>/). Keep that convention.
  trailingSlash: true,
  images: { unoptimized: true },
};

export default nextConfig;
