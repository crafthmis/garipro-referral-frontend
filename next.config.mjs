/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  turbopack: {},
  // Production builds drop console.log and console.debug; errors and warnings stay.
  compiler: {
    removeConsole: { exclude: ['error', 'warn'] },
  },
  // In dev, never let the browser cache: webpack rebuilds chunks at the same URL after edits.
  async headers() {
    if (process.env.NODE_ENV !== 'production') {
      return [
        {
          source: '/:path*',
          headers: [
            { key: 'Cache-Control', value: 'no-store, no-cache, must-revalidate' },
            { key: 'Pragma', value: 'no-cache' },
            { key: 'Expires', value: '0' },
          ],
        },
      ];
    }
    return [];
  },
};

export default nextConfig;
