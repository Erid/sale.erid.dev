import { ImageResponse } from "next/og"
import { readFile } from "node:fs/promises"
import { join } from "node:path"

export const alt = "Garage Sale"
export const size = { width: 1200, height: 630 }
export const contentType = "image/png"

export default async function OpenGraphImage() {
  const logoData = await readFile(join(process.cwd(), "public/logo.png"))
  const logoBase64 = `data:image/png;base64,${logoData.toString("base64")}`

  return new ImageResponse(
    <div
      style={{
        width: "1200px",
        height: "630px",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background:
          "linear-gradient(135deg, #fdf6ec 0%, #fff9f5 50%, #ffffff 100%)",
        fontFamily: "Georgia, 'Times New Roman', serif",
        position: "relative",
        overflow: "hidden",
      }}
    >
      {/* Decorative warm blob top-right */}
      <div
        style={{
          position: "absolute",
          top: "-120px",
          right: "-120px",
          width: "480px",
          height: "480px",
          borderRadius: "50%",
          background: "rgba(211, 95, 48, 0.07)",
        }}
      />
      {/* Decorative warm blob bottom-left */}
      <div
        style={{
          position: "absolute",
          bottom: "-80px",
          left: "-80px",
          width: "320px",
          height: "320px",
          borderRadius: "50%",
          background: "rgba(217, 160, 98, 0.12)",
        }}
      />

      {/* Content row */}
      <div
        style={{
          display: "flex",
          flexDirection: "row",
          alignItems: "center",
          gap: "72px",
          padding: "0 96px",
          position: "relative",
          zIndex: 1,
        }}
      >
        {/* Logo */}
        <img
          src={logoBase64}
          alt=""
          width={220}
          height={220}
          style={{ borderRadius: "32px" }}
        />

        {/* Text */}
        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          <div
            style={{
              fontSize: "72px",
              fontWeight: 700,
              color: "#1a1009",
              lineHeight: 1.1,
              letterSpacing: "-1px",
            }}
          >
            Garage Sale
          </div>
          <div
            style={{
              fontSize: "28px",
              color: "#7c6652",
              lineHeight: 1.4,
              fontFamily: "'Helvetica Neue', Helvetica, Arial, sans-serif",
              fontWeight: 400,
              maxWidth: "560px",
            }}
          >
            Browse and purchase garage sale items.
          </div>
        </div>
      </div>
    </div>,
    { ...size }
  )
}
