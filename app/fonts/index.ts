import localFont from "next/font/local"

// Checked-in Fontsource 5.3.0 files avoid Google Fonts URL parsing failures in CI.
const plusJakartaSans = localFont({
  src: "./plus-jakarta-sans-latin-wght-normal.woff2",
  variable: "--font-plus-jakarta-sans",
  weight: "400 800",
  display: "swap",
})

const geistMono = localFont({
  src: "./geist-mono-latin-wght-normal.woff2",
  weight: "100 900",
  variable: "--font-geist-mono",
  display: "swap",
  // The font has no ₡. The default stand-in is a stretched Arial, whose ₡ towers over the digits;
  // app/globals.css names the system's own monospaced font instead.
  adjustFontFallback: false,
})

/** Classes for the root element that make the fonts available to app/globals.css. */
export const fontVariables = `${plusJakartaSans.variable} ${geistMono.variable}`
