import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['@crystalrush/shared'],
  images: { unoptimized: true },
};

export default nextConfig;
