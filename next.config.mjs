/** @type {import('next').NextConfig} */
const nextConfig = {
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    formats: ['image/webp', 'image/avif'],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    minimumCacheTTL: 31536000, // 1 year
  },
  compress: true,
  poweredByHeader: false,
  generateEtags: true,
  experimental: {
    optimizePackageImports: ['lucide-react', 'framer-motion'],
  },
  onDemandEntries: {
    // period (in ms) where the server will keep pages in the buffer
    maxInactiveAge: 25 * 1000,
    // number of pages that should be kept simultaneously without being disposed
    pagesBufferLength: 2,
  },
  compiler: {
    removeConsole: process.env.NODE_ENV === 'production',
  },
  webpack: (config, { isServer }) => {
    // Ignore optional dependencies that knex tries to load
    config.externals = config.externals || [];
    config.externals.push({
      'oracledb': 'commonjs oracledb',
      'pg-query-stream': 'commonjs pg-query-stream',
      'pg-native': 'commonjs pg-native',
      'sqlite3': 'commonjs sqlite3',
      'better-sqlite3': 'commonjs better-sqlite3',
      'mysql': 'commonjs mysql',
      'tedious': 'commonjs tedious',
    });

    // Fallback for modules that might not be available
    config.resolve.fallback = {
      ...config.resolve.fallback,
      'oracledb': false,
      'pg-query-stream': false,
      'pg-native': false,
      'sqlite3': false,
      'better-sqlite3': false,
      'mysql': false,
      'tedious': false,
    };

    return config;
  },
}

export default nextConfig
