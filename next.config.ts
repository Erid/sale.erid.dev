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

const nextConfig: NextConfig = {
  // A build folder of their own lets the browser tests run while `pnpm dev` is open.
  ...(process.env.E2E && {
    distDir: ".next-e2e",
    typescript: { tsconfigPath: "tsconfig.e2e.json" },
  }),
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
