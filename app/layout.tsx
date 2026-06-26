import { Analytics } from "@vercel/analytics/next"
import type { Metadata, Viewport } from "next"
import { Geist, Geist_Mono } from "next/font/google"
import { Providers } from "@/components/providers"
import { SiteHeader } from "@/components/site-header"
import { SiteFooter } from "@/components/site-footer"
import "./globals.css"

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin", "cyrillic"] })
const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
})

const siteUrl = "https://qala-news.vercel.app"
const siteName = "Qala News"
const siteDescription =
  "Современный новостной портал о ЖКХ, жилых комплексах, коммунальных услугах, благоустройстве и городской инфраструктуре Казахстана."

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: `${siteName} — Новости ЖКХ и городской среды Казахстана`,
    template: `%s — ${siteName}`,
  },
  description: siteDescription,
  generator: "v0.app",
  applicationName: siteName,
  keywords: [
    "ЖКХ",
    "Казахстан",
    "жилые комплексы",
    "коммунальные услуги",
    "благоустройство",
    "городская инфраструктура",
    "новости",
  ],
  openGraph: {
    type: "website",
    locale: "ru_RU",
    alternateLocale: "kk_KZ",
    url: siteUrl,
    siteName,
    title: `${siteName} — Новости ЖКХ и городской среды Казахстана`,
    description: siteDescription,
    images: [
      {
        url: "/news/city-night.png",
        width: 1200,
        height: 630,
        alt: siteName,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${siteName} — Новости ЖКХ и городской среды Казахстана`,
    description: siteDescription,
    images: ["/news/city-night.png"],
  },
  alternates: {
    canonical: siteUrl,
  },
}

export const viewport: Viewport = {
  colorScheme: "light dark",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#0a58ca" },
    { media: "(prefers-color-scheme: dark)", color: "#0f172a" },
  ],
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="ru"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} bg-background`}
    >
      <body className="font-sans antialiased">
        <Providers>
          <div className="flex min-h-dvh flex-col">
            <SiteHeader />
            <main className="flex-1">{children}</main>
            <SiteFooter />
          </div>
        </Providers>
        {process.env.NODE_ENV === "production" && <Analytics />}
      </body>
    </html>
  )
}
