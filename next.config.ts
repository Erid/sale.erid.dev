import type { NextConfig } from "next"
import type { RemotePattern } from "next/dist/shared/lib/image-config"
import createNextIntlPlugin from "next-intl/plugin"

const withNextIntl = createNextIntlPlugin("./i18n/request.ts")

function supabaseImagePattern(): RemotePattern | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  if (!url) return null
  const { protocol, hostname, port } = new URL(url)
  return {
    protocol: protocol.replace(":", "") as "http" | "https",
    hostname,
    port,
    pathname: "/storage/v1/object/public/**",
  }
}

const storage = supabaseImagePattern()

const securityHeaders = [
  // Browsers ignore this one over plain http, so it doesn't affect local development.
  { key: "Strict-Transport-Security", value: "max-age=63072000" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // Only this directive for now: the theme script runs inline, which a full policy would block.
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
]

const nextConfig: NextConfig = {
  // A build folder of their own lets the browser tests run while `pnpm dev` is open.
  ...(process.env.E2E && {
    distDir: ".next-e2e",
    typescript: { tsconfigPath: "tsconfig.e2e.json" },
  }),
  poweredByHeader: false,
  headers: () => [{ source: "/:path*", headers: securityHeaders }],
  experimental: {
    useTypeScriptCli: false,
  },
  images: {
    // Serve local Storage images directly during development and browser tests.
    unoptimized: storage?.hostname === "127.0.0.1" || storage?.hostname === "localhost",
    remotePatterns: storage ? [storage] : [],
  },
}

export default withNextIntl(nextConfig)
