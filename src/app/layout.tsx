import type { Metadata } from "next"
import "./globals.css"

export const metadata: Metadata = {
  title: "Test Tailwind 4",
  description: "Verifica che Tailwind 4 funzioni",
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="it">
      <body>{children}</body>
    </html>
  )
}