import type {NextConfig} from 'next';

const nextConfig: NextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'placehold.co',
        port: '',
        pathname: '/**',
      },
    ],
  },
  experimental: {},
  allowedDevOrigins: [
    "https://9003-firebase-studio-1751435922144.cluster-c23mj7ubf5fxwq6nrbev4ugaxa.cloudworkstations.dev",
  ],
};

export default nextConfig;
