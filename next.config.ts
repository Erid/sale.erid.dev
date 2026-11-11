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

const nextConfig: NextConfig = {
  experimental: {
    useTypeScriptCli: false,
  },
  images: {
    remotePatterns: [supabaseImagePattern()].filter(
      (pattern): pattern is RemotePattern => pattern !== null,
    ),
  },
}

export default withNextIntl(nextConfig)
