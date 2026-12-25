/** @type {import('next').NextConfig} */
export default {
  output: 'export',
  trailingSlash: true,
  // GitHub Pages serves project sites from /repo-name. The deploy workflow sets this.
  basePath: process.env.NEXT_PUBLIC_BASE_PATH || '',
  images: { unoptimized: true },
}
