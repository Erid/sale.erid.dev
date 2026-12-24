import { type NextRequest, NextResponse } from "next/server"
import createIntlMiddleware from "next-intl/middleware"
import { createServerClient } from "@supabase/ssr"
import { routing } from "./i18n/routing"

const intlMiddleware = createIntlMiddleware(routing)

export async function proxy(request: NextRequest) {
  // Run next-intl locale routing first
  const intlResponse = intlMiddleware(request)

  // Build response (use intlResponse if it redirects, otherwise a passthrough)
  let response = intlResponse ?? NextResponse.next({ request })

  // Refresh Supabase session so it doesn't expire
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet, cacheHeaders) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          )
          response = intlResponse ?? NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          )
          Object.entries(cacheHeaders).forEach(([key, value]) =>
            response.headers.set(key, value)
          )
        },
      },
    }
  )

  // Refresh the auth token
  await supabase.auth.getClaims()

  return response
}

export const config = {
  matcher: [
    // Match all pathnames except static assets, api routes and the generated share images,
    // which have no file extension and no localized version
    "/((?!api|trpc|_next|_vercel|opengraph-image|twitter-image|.*\\..*).*)",
  ],
}
