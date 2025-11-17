/** @type {import('next').NextConfig} */
const nextConfig = {
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**',
      },
    ],
  },

  compress: true,
  poweredByHeader: false,
  generateEtags: false,
  output: 'export', 
  distDir: 'out',
  trailingSlash: true,
  
  // Mobile optimization
  env: {
    NEXT_TELEMETRY_DISABLED: '1',
  },
}

export default nextConfig
