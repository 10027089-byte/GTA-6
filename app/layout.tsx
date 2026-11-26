import type { Metadata, Viewport } from "next"
import "./styles.css"

export const metadata: Metadata = {
  title: "Vice City — Neon Coast",
  description: "Explora una ciudad costera al atardecer. Conduce, camina y descubre Neon Coast.",
}

export const viewport: Viewport = {
  themeColor: "#100d21",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="es"><body>{children}</body></html>
}
