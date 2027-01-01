// SST generates its global configuration types during provider installation.
// eslint-disable-next-line @typescript-eslint/triple-slash-reference
/// <reference path="./.sst/platform/config.d.ts" />

const DOMAIN = "sale.erid.dev"
const DNS_ZONE = "erid.dev"

export default $config({
  app(input) {
    return {
      name: "sale-erid-dev",
      home: "aws",
      removal: input.stage === "production" ? "retain" : "remove",
      protect: input.stage === "production",
      providers: {
        aws: { region: "us-east-2" },
        cloudflare: "6.15.0",
      },
    }
  },
  async run() {
    // SST deploys to a personal stage unless told otherwise, and that one would take the domain.
    if ($app.stage !== "production") throw new Error("Deploy with `pnpm release` (docs/deploy.md).")

    const supabaseUrl = new sst.Secret("SupabaseUrl")
    const publishableKey = new sst.Secret("SupabasePublishableKey")
    const serviceRoleKey = new sst.Secret("SupabaseServiceRoleKey")

    // An inherited wildcard CNAME can impose another host's certificate policy.
    const authority = new cloudflare.DnsRecord("DomainCertificateAuthority", {
      zoneId: cloudflare.getZoneOutput({ filter: { name: DNS_ZONE } }).zoneId,
      name: DOMAIN,
      type: "CAA",
      ttl: 60,
      data: { flags: 0, tag: "issue", value: "amazon.com" },
    })

    const site = new sst.aws.Nextjs(
      "Web",
      {
        openNextVersion: "4.3.1",
        server: { runtime: "nodejs24.x" },
        domain: { name: DOMAIN, dns: sst.cloudflare.dns({ proxy: false }) },
        // Checkout limits each visitor by this address (CART-13). It replaces a value the visitor sent.
        edge: {
          viewerRequest: {
            injection: `event.request.headers["x-visitor-address"] = { value: event.viewer.ip };`,
          },
        },
        environment: {
          NEXT_PUBLIC_SUPABASE_URL: supabaseUrl.value,
          NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: publishableKey.value,
          SUPABASE_SERVICE_ROLE_KEY: serviceRoleKey.value,
          NEXT_PUBLIC_SITE_URL: `https://${DOMAIN}`,
          // Colones for a dollar, only for comparing prices in the filter. Update it now and then.
          CRC_PER_USD: "450",
        },
      },
      { dependsOn: [authority] },
    )
    return { url: site.url }
  },
})
