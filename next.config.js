/** @type {import('next').NextConfig} */
const isProd = process.env.NODE_ENV === 'production'
const isGhPages = process.env.DEPLOY_TARGET === 'github'
// Project page under user site: https://ajeetkbhardwaj.github.io/papers
const repoName = 'papers'
const basePath = isGhPages && isProd ? `/${repoName}` : ''

const nextConfig = {
  output: isGhPages ? 'export' : undefined,
  trailingSlash: isGhPages,
  basePath,
  assetPrefix: basePath,
  images: { unoptimized: isGhPages },
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
  webpack: (config, { isServer }) => {
    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        path: false,
      }
    }
    return config
  },
}

module.exports = nextConfig