// SST generates its global configuration types during provider installation.
// eslint-disable-next-line @typescript-eslint/triple-slash-reference
/// <reference path="./.sst/platform/config.d.ts" />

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
    const supabaseUrl = new sst.Secret("SupabaseUrl")
    const publishableKey = new sst.Secret("SupabasePublishableKey")
    const serviceRoleKey = new sst.Secret("SupabaseServiceRoleKey")
    const domain = process.env.APP_DOMAIN
    const siteUrl = domain ? `https://${domain}` : process.env.SITE_URL
    if ($app.stage === "production" && !siteUrl) {
      throw new Error("Set APP_DOMAIN or SITE_URL for production.")
    }

    // An inherited wildcard CNAME can impose another host's certificate policy.
    const authority = domain
      ? new cloudflare.DnsRecord("DomainCertificateAuthority", {
          zoneId: cloudflare.getZoneOutput({
            filter: { name: process.env.DNS_ZONE_NAME || "erid.dev" },
          }).zoneId,
          name: domain,
          type: "CAA",
          ttl: 60,
          data: { flags: 0, tag: "issue", value: "amazon.com" },
        })
      : undefined

    const site = new sst.aws.Nextjs(
      "Web",
      {
        openNextVersion: "4.1.16",
        server: { runtime: "nodejs24.x" },
        domain: domain
          ? { name: domain, dns: sst.cloudflare.dns({ proxy: false }) }
          : undefined,
        environment: {
          NEXT_PUBLIC_SUPABASE_URL: supabaseUrl.value,
          NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: publishableKey.value,
          SUPABASE_SERVICE_ROLE_KEY: serviceRoleKey.value,
          // After the first preview deploy, set SITE_URL to its generated address.
          NEXT_PUBLIC_SITE_URL: siteUrl || "https://example.invalid",
        },
      },
      { dependsOn: authority ? [authority] : [] }
    )
    return { url: site.url }
  },
})
