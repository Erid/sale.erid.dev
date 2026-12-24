import localFont from "next/font/local"

// Checked-in Fontsource 5.3.0 files avoid Google Fonts URL parsing failures in CI.
const plusJakartaSans = localFont({
  src: "./plus-jakarta-sans-latin-wght-normal.woff2",
  variable: "--font-plus-jakarta-sans",
  weight: "400 700",
  display: "swap",
})

const fraunces = localFont({
  src: [
    { path: "./fraunces-latin-full-normal.woff2", weight: "300 700", style: "normal" },
    { path: "./fraunces-latin-full-italic.woff2", weight: "300 700", style: "italic" },
  ],
  variable: "--font-fraunces",
  display: "swap",
})

const geistMono = localFont({
  src: "./geist-mono-latin-wght-normal.woff2",
  weight: "100 900",
  variable: "--font-geist-mono",
  display: "swap",
})

/** Classes for the root element that make the fonts available to app/globals.css. */
export const fontVariables = `${plusJakartaSans.variable} ${fraunces.variable} ${geistMono.variable}`
