import type { NextConfig } from 'next';

const staticExport = process.env.STATIC_EXPORT === '1';

const nextConfig: NextConfig = {
  ...(staticExport ? { output: 'export' as const, trailingSlash: true } : {}),
  transpilePackages: ['@crystalrush/shared'],
  images: { unoptimized: true },
};

export default nextConfig;
