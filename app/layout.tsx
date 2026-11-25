import type { Metadata } from "next"
import localFont from "next/font/local"
import { ThemeProvider } from "next-themes"
import "./globals.css"

// Checked-in Fontsource 5.3.0 files avoid Google Fonts URL parsing failures in CI.
const plusJakartaSans = localFont({
  src: "./fonts/plus-jakarta-sans-latin-wght-normal.woff2",
  variable: "--font-plus-jakarta-sans",
  weight: "400 700",
  display: "swap",
})

const fraunces = localFont({
  src: [
    {
      path: "./fonts/fraunces-latin-full-normal.woff2",
      weight: "300 700",
      style: "normal",
    },
    {
      path: "./fonts/fraunces-latin-full-italic.woff2",
      weight: "300 700",
      style: "italic",
    },
  ],
  variable: "--font-fraunces",
  display: "swap",
})

const geistMono = localFont({
  src: "./fonts/geist-mono-latin-wght-normal.woff2",
  weight: "100 900",
  variable: "--font-geist-mono",
  display: "swap",
})

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ?? "https://sale.erid.dev",
  ),
  title: {
    template: "%s | Garage Sale",
    default: "Garage Sale",
  },
  description: "Browse and purchase garage sale items.",
  openGraph: {
    title: "Garage Sale",
    description: "Browse and purchase garage sale items.",
    type: "website",
    siteName: "Garage Sale",
  },
  twitter: { card: "summary_large_image" },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="en"
      className={`${plusJakartaSans.variable} ${fraunces.variable} ${geistMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col bg-background text-foreground">
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          {children}
        </ThemeProvider>
      </body>
    </html>
  )
}
