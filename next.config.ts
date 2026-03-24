import type { NextConfig } from "next";

const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080';

const nextConfig: NextConfig = {
  reactStrictMode: false,
  output: 'standalone',
  allowedDevOrigins: ['100.125.16.79', '100.125.16.79:3000', 'localhost', 'localhost:3000', '192.168.199.126', '192.168.199.126:3001'],
  
  async rewrites() {
    return [
      {
        source: '/auth/:path*',
        destination: `${apiUrl}/auth/:path*`,
      },
      {
        source: '/admin/auth/:path*',
        destination: `${apiUrl}/admin/auth/:path*`,
      },
      {
        source: '/sessions',
        destination: `${apiUrl}/sessions`,
      },
      {
        source: '/sessions/:path*',
        destination: `${apiUrl}/sessions/:path*`,
      },
      {
        source: '/chat/:path*',
        destination: `${apiUrl}/chat/:path*`,
      },
      {
        source: '/rag/:path*',
        destination: `${apiUrl}/rag/:path*`,
      },
      {
        source: '/ragflow/:path*',
        destination: `${apiUrl}/ragflow/:path*`,
      },
      {
        source: '/workflow/:path*',
        destination: `${apiUrl}/workflow/:path*`,
      },
      {
        source: '/deep-research/:path*',
        destination: `${apiUrl}/deep-research/:path*`,
      },
      {
        source: '/deep-tvmind/:path*',
        destination: `${apiUrl}/deep-tvmind/:path*`,
      },
      {
        source: '/health',
        destination: `${apiUrl}/health`,
      },
    ];
  },
};

export default nextConfig;
