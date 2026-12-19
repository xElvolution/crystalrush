import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  output: 'export',
  trailingSlash: true,
  transpilePackages: ['@crystalrush/shared'],
  images: { unoptimized: true },
};

export default nextConfig;
