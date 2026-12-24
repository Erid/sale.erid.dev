import { createServerClient } from "@supabase/ssr"
import createIntlMiddleware from "next-intl/middleware"
import { type NextRequest, NextResponse } from "next/server"
import { routing } from "@/i18n/routing"

const withLocale = createIntlMiddleware(routing)

/** Runs before every page: renews the session, keeps visitors out of /admin and picks a language. */
export async function proxy(request: NextRequest) {
  // First, because the page reads the renewed session from the request that withLocale passes on.
  const session = await renewSession(request)

  const signInPath = session.isSeller ? null : signInPathFor(request)
  const response = signInPath
    ? NextResponse.redirect(new URL(signInPath, request.url))
    : withLocale(request)

  session.saveTo(response)
  return response
}

type CookiesToSet = Parameters<
  NonNullable<Parameters<typeof createServerClient>[2]["cookies"]["setAll"]>
>

/** An access token lasts an hour. This is the only place that can store the one that follows. */
async function renewSession(request: NextRequest) {
  let renewed: CookiesToSet | null = null
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (...args) => {
          renewed = args
          for (const { name, value } of args[0]) request.cookies.set(name, value)
        },
      },
    },
  )
  const { data } = await supabase.auth.getClaims()

  return {
    isSeller: Boolean(data?.claims),
    saveTo(response: NextResponse) {
      const [cookies, headers] = renewed ?? [[], {}]
      for (const { name, value, options } of cookies) response.cookies.set(name, value, options)
      // They stop shared caches from keeping a response that carries a session.
      for (const [name, value] of Object.entries(headers)) response.headers.set(name, value)
    },
  }
}

/**
 * Where to send a visitor who asks for a seller screen, or null for any other page. A layout can't
 * do this alone: Next.js doesn't run it again when a seller moves between screens.
 */
function signInPathFor({ method, nextUrl }: NextRequest): string | null {
  const [, locale, area, screen] = nextUrl.pathname.split("/")
  const isSellerScreen = area === "admin" && screen !== "login"
  return isSellerScreen && method === "GET" ? `/${locale}/admin/login` : null
}

export const config = {
  matcher: [
    // Match all pathnames except static assets, api routes and the generated share images,
    // which have no file extension and no localized version
    "/((?!api|trpc|_next|_vercel|opengraph-image|twitter-image|.*\\..*).*)",
  ],
}
